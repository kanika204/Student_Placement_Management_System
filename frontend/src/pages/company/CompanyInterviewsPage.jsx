import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

const INTERVIEW_STATUSES = ['Scheduled', 'Completed', 'Passed', 'Failed', 'Cancelled'];

export default function CompanyInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadInterviews = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/interviews');
      setInterviews(data.interviews || []);
    } catch (err) {
      setError(err.message || 'Failed to load interviews.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInterviews();
  }, []);

  const handleQuickStatus = async (interviewId, interviewStatus) => {
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/api/interviews/${interviewId}`, {
        method: 'PUT',
        body: { interviewStatus },
      });
      setInterviews((prev) => prev.map((i) => (i._id === interviewId ? data.interview : i)));
      setSuccess(data.message);
    } catch (err) {
      setError(err.message || 'Failed to update interview.');
    }
  };

  const handleApplicationDecision = async (applicationId, status) => {
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/api/applications/${applicationId}/status`, {
        method: 'PUT',
        body: { status },
      });
      setSuccess(data.message);
      await loadInterviews();
    } catch (err) {
      setError(err.message || 'Failed to update final selection status.');
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/api/interviews/${editing._id}`, {
        method: 'PUT',
        body: {
          interviewRound: editing.interviewRound,
          interviewDate: editing.interviewDate,
          interviewTime: editing.interviewTime,
          interviewMode: editing.interviewMode,
          locationOrLink: editing.locationOrLink,
          interviewStatus: editing.interviewStatus,
          remarks: editing.remarks,
        },
      });
      setInterviews((prev) => prev.map((i) => (i._id === editing._id ? data.interview : i)));
      setSuccess(data.message || 'Interview updated.');
      setEditing(null);
    } catch (err) {
      setError(err.message || 'Failed to update interview.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Interview Management</h1>
          <p className="page-subtitle">
            Edit interview schedules, record interview results, and finalize candidate selections
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="panel">
        {loading ? (
          <div className="loading-box">Loading interviews...</div>
        ) : interviews.length === 0 ? (
          <div className="empty-state">
            No interviews scheduled yet. Shortlist applicants first in the Applicants page to
            schedule interviews.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Drive &amp; Round</th>
                  <th>Date &amp; Mode</th>
                  <th>Interview Status</th>
                  <th>Application Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {interviews.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.studentId?.fullName}</strong>
                      <div className="form-hint">
                        {item.studentId?.rollNumber} | {item.studentId?.branch} (CGPA:{' '}
                        {item.studentId?.cgpa})
                      </div>
                    </td>
                    <td>
                      <div>{item.driveId?.jobTitle}</div>
                      <div className="form-hint">{item.interviewRound}</div>
                    </td>
                    <td>
                      <div>
                        {new Date(item.interviewDate).toLocaleDateString()} at {item.interviewTime}
                      </div>
                      <div className="form-hint">
                        {item.interviewMode}: {item.locationOrLink}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={item.interviewStatus} />
                    </td>
                    <td>
                      <StatusBadge status={item.applicationId?.status || 'Shortlisted'} />
                    </td>
                    <td>
                      <div className="btn-group">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            setEditing({
                              ...item,
                              interviewDate: new Date(item.interviewDate)
                                .toISOString()
                                .split('T')[0],
                            })
                          }
                        >
                          Edit
                        </button>
                        {item.interviewStatus === 'Scheduled' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => handleQuickStatus(item._id, 'Passed')}
                            >
                              Mark Passed
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleQuickStatus(item._id, 'Failed')}
                            >
                              Mark Failed
                            </button>
                          </>
                        )}
                        {item.applicationId?.status === 'Shortlisted' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                handleApplicationDecision(item.applicationId._id, 'Selected')
                              }
                            >
                              Final Select
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() =>
                                handleApplicationDecision(item.applicationId._id, 'Rejected')
                              }
                            >
                              Final Reject
                            </button>
                          </>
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

      {editing && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3 className="modal-title">Edit Interview — {editing.studentId?.fullName}</h3>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label htmlFor="editRound" className="form-label">
                  Round *
                </label>
                <input
                  id="editRound"
                  className="form-control"
                  value={editing.interviewRound}
                  onChange={(e) => setEditing((p) => ({ ...p, interviewRound: e.target.value }))}
                  required
                />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="editDate" className="form-label">
                    Date *
                  </label>
                  <input
                    id="editDate"
                    type="date"
                    className="form-control"
                    value={editing.interviewDate}
                    onChange={(e) => setEditing((p) => ({ ...p, interviewDate: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="editTime" className="form-label">
                    Time *
                  </label>
                  <input
                    id="editTime"
                    className="form-control"
                    value={editing.interviewTime}
                    onChange={(e) => setEditing((p) => ({ ...p, interviewTime: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="editMode" className="form-label">
                    Mode
                  </label>
                  <select
                    id="editMode"
                    className="form-control"
                    value={editing.interviewMode}
                    onChange={(e) => setEditing((p) => ({ ...p, interviewMode: e.target.value }))}
                  >
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="editStatus" className="form-label">
                    Interview Status
                  </label>
                  <select
                    id="editStatus"
                    className="form-control"
                    value={editing.interviewStatus}
                    onChange={(e) =>
                      setEditing((p) => ({ ...p, interviewStatus: e.target.value }))
                    }
                  >
                    {INTERVIEW_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="editLocation" className="form-label">
                  Location / Meeting Details *
                </label>
                <input
                  id="editLocation"
                  className="form-control"
                  value={editing.locationOrLink}
                  onChange={(e) => setEditing((p) => ({ ...p, locationOrLink: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="editRemarks" className="form-label">
                  Remarks
                </label>
                <input
                  id="editRemarks"
                  className="form-control"
                  value={editing.remarks || ''}
                  onChange={(e) => setEditing((p) => ({ ...p, remarks: e.target.value }))}
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
