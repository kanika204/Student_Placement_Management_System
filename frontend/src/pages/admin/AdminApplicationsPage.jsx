import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

const STATUS_OPTIONS = ['', 'Applied', 'Under Review', 'Shortlisted', 'Selected', 'Rejected', 'Withdrawn'];

export default function AdminApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const q = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
        const data = await apiRequest(`/api/applications${q}`);
        setApplications(data.applications || []);
      } catch (err) {
        setError(err.message || 'Failed to load applications.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [statusFilter]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Application Monitoring</h1>
          <p className="page-subtitle">Track all student placement applications across companies</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        <div className="filter-bar">
          <label htmlFor="adminAppStatus" className="form-label">
            Status Filter:
          </label>
          <select
            id="adminAppStatus"
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st || 'all'} value={st}>
                {st || 'All Statuses'}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="loading-box">Loading applications...</div>
        ) : applications.length === 0 ? (
          <div className="empty-state">No applications match this filter.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Branch &amp; CGPA</th>
                  <th>Company</th>
                  <th>Drive</th>
                  <th>Applied On</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app._id}>
                    <td>
                      <strong>{app.studentId?.fullName}</strong>
                      <div className="form-hint">{app.studentId?.rollNumber}</div>
                    </td>
                    <td>
                      {app.studentId?.branch} (CGPA: {app.studentId?.cgpa})
                    </td>
                    <td>{app.companyId?.companyName}</td>
                    <td>{app.driveId?.jobTitle}</td>
                    <td>{new Date(app.applicationDate).toLocaleDateString()}</td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
