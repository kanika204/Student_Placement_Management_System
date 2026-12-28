import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function CompanyDrivesPage() {
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadDrives = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/drives');
      setDrives(data.drives || []);
    } catch (err) {
      setError(err.message || 'Failed to load drives.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrives();
  }, []);

  const handleStatusChange = async (driveId, driveStatus) => {
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/api/drives/${driveId}/status`, {
        method: 'PUT',
        body: { driveStatus },
      });
      setDrives((prev) => prev.map((d) => (d._id === driveId ? data.drive : d)));
      setSuccess(data.message);
    } catch (err) {
      setError(err.message || 'Failed to update drive status.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/api/drives/${deleteTarget._id}`, { method: 'DELETE' });
      setDrives((prev) => prev.filter((d) => d._id !== deleteTarget._id));
      setSuccess(data.message || 'Drive deleted.');
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || 'Failed to delete drive.');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Placement Drives</h1>
          <p className="page-subtitle">Create, publish, edit, and manage your recruitment drives</p>
        </div>
        <Link to="/company/drives/new" className="btn btn-primary">
          + Create Drive
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="panel">
        {loading ? (
          <div className="loading-box">Loading your placement drives...</div>
        ) : drives.length === 0 ? (
          <div className="empty-state">
            No placement drives created yet.{' '}
            <Link to="/company/drives/new">Create your first drive</Link>.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Type &amp; Location</th>
                  <th>Eligibility</th>
                  <th>Deadline</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {drives.map((drive) => (
                  <tr key={drive._id}>
                    <td>
                      <strong>{drive.jobTitle}</strong>
                      <div className="form-hint">
                        {drive.jobType === 'Internship'
                          ? `₹${drive.packageOrStipend}/mo`
                          : `${drive.packageOrStipend} LPA`}
                      </div>
                    </td>
                    <td>
                      <div>{drive.jobType}</div>
                      <div className="form-hint">{drive.jobLocation}</div>
                    </td>
                    <td>
                      <div>Min CGPA: {drive.minCgpa}</div>
                      <div className="form-hint">
                        {(drive.eligibleBranches || []).join(', ')} | Max Backlogs:{' '}
                        {drive.maxBacklogs}
                      </div>
                    </td>
                    <td>{new Date(drive.applicationDeadline).toLocaleDateString()}</td>
                    <td>
                      <StatusBadge status={drive.driveStatus} />
                    </td>
                    <td>
                      <div className="btn-group">
                        <Link
                          to={`/company/drives/${drive._id}/edit`}
                          className="btn btn-secondary btn-sm"
                        >
                          Edit
                        </Link>
                        <Link
                          to={`/company/applicants?driveId=${drive._id}`}
                          className="btn btn-secondary btn-sm"
                        >
                          Applicants
                        </Link>
                        {drive.driveStatus !== 'Published' && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => handleStatusChange(drive._id, 'Published')}
                          >
                            Publish
                          </button>
                        )}
                        {drive.driveStatus === 'Published' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleStatusChange(drive._id, 'Closed')}
                          >
                            Close
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteTarget(drive)}
                        >
                          Delete
                        </button>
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
        open={Boolean(deleteTarget)}
        title="Delete Placement Drive"
        message={`Are you sure you want to delete "${deleteTarget?.jobTitle}"? Drives that already have applications cannot be deleted.`}
        confirmLabel="Delete Drive"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        busy={busy}
      />
    </div>
  );
}
