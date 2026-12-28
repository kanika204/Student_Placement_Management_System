import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function AdminDrivesPage() {
  const [drives, setDrives] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadDrives = async () => {
    setLoading(true);
    setError('');
    try {
      const q = statusFilter ? `?status=${statusFilter}` : '';
      const data = await apiRequest(`/api/drives${q}`);
      setDrives(data.drives || []);
    } catch (err) {
      setError(err.message || 'Failed to load placement drives.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrives();
  }, [statusFilter]);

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
      setSuccess(data.message);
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
          <h1 className="page-title">Placement Drive Management</h1>
          <p className="page-subtitle">Create, publish, close, and monitor all campus drives</p>
        </div>
        <Link to="/admin/drives/new" className="btn btn-primary">
          + Create Drive
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="panel">
        <div className="filter-bar">
          <label htmlFor="adminDriveFilter" className="form-label">
            Status Filter:
          </label>
          <select
            id="adminDriveFilter"
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Drives</option>
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
            <option value="Closed">Closed</option>
          </select>
        </div>

        {loading ? (
          <div className="loading-box">Loading drives...</div>
        ) : drives.length === 0 ? (
          <div className="empty-state">No placement drives found.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job Title &amp; Company</th>
                  <th>Type</th>
                  <th>Criteria</th>
                  <th>Deadline</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {drives.map((d) => (
                  <tr key={d._id}>
                    <td>
                      <strong>{d.jobTitle}</strong>
                      <div className="form-hint">{d.companyId?.companyName}</div>
                    </td>
                    <td>
                      <div>{d.jobType}</div>
                      <div className="form-hint">{d.jobLocation}</div>
                    </td>
                    <td>
                      <div>Min CGPA: {d.minCgpa}</div>
                      <div className="form-hint">
                        {(d.eligibleBranches || []).join(', ')} | Max Backlogs: {d.maxBacklogs}
                      </div>
                    </td>
                    <td>{new Date(d.applicationDeadline).toLocaleDateString()}</td>
                    <td>
                      <StatusBadge status={d.driveStatus} />
                    </td>
                    <td>
                      <div className="btn-group">
                        <Link
                          to={`/admin/drives/${d._id}/edit`}
                          className="btn btn-secondary btn-sm"
                        >
                          Edit
                        </Link>
                        {d.driveStatus !== 'Published' && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => handleStatusChange(d._id, 'Published')}
                          >
                            Publish
                          </button>
                        )}
                        {d.driveStatus === 'Published' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleStatusChange(d._id, 'Closed')}
                          >
                            Close
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteTarget(d)}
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
        message={`Delete "${deleteTarget?.jobTitle}"? Drives with existing applications cannot be deleted.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        busy={busy}
      />
    </div>
  );
}
