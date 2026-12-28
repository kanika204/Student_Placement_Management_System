import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';

const WITHDRAWABLE = ['Applied', 'Under Review', 'Shortlisted'];

export default function StudentApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadApplications = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/applications/my');
      setApplications(data.applications || []);
    } catch (err) {
      setError(err.message || 'Failed to load applications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const handleConfirmWithdraw = async () => {
    if (!withdrawTarget) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/api/applications/${withdrawTarget._id}/withdraw`, {
        method: 'PUT',
      });
      setApplications((prev) =>
        prev.map((a) => (a._id === withdrawTarget._id ? { ...a, status: 'Withdrawn' } : a))
      );
      setSuccess(data.message || 'Application withdrawn.');
      setWithdrawTarget(null);
    } catch (err) {
      setError(err.message || 'Failed to withdraw application.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Applications</h1>
          <p className="page-subtitle">Track the status of your placement drive submissions</p>
        </div>
        <Link to="/student/drives" className="btn btn-primary">
          Browse Drives
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="panel">
        {loading ? (
          <div className="loading-box">Loading applications...</div>
        ) : applications.length === 0 ? (
          <div className="empty-state">
            You have not applied to any placement drives yet.{' '}
            <Link to="/student/drives">Explore available drives</Link>.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Company</th>
                  <th>Type</th>
                  <th>Applied On</th>
                  <th>Status</th>
                  <th>Remarks</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app._id}>
                    <td>
                      <strong>{app.driveId?.jobTitle || 'Drive'}</strong>
                    </td>
                    <td>{app.companyId?.companyName || 'Company'}</td>
                    <td>{app.driveId?.jobType}</td>
                    <td>{new Date(app.applicationDate).toLocaleDateString()}</td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                    <td>{app.remarks || '—'}</td>
                    <td>
                      <div className="btn-group">
                        {app.driveId?._id && (
                          <Link
                            to={`/student/drives/${app.driveId._id}`}
                            className="btn btn-secondary btn-sm"
                          >
                            Drive
                          </Link>
                        )}
                        {WITHDRAWABLE.includes(app.status) && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setWithdrawTarget(app)}
                          >
                            Withdraw
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        title="Withdraw Application"
        message={`Are you sure you want to withdraw your application for ${withdrawTarget?.driveId?.jobTitle}? This action cannot be undone.`}
        confirmLabel="Withdraw Application"
        onConfirm={handleConfirmWithdraw}
        onCancel={() => setWithdrawTarget(null)}
        busy={busy}
      />
    </div>
  );
}
