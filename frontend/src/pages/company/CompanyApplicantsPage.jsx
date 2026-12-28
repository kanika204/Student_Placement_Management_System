import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

const ALLOWED_NEXT = {
  Applied: ['Under Review', 'Shortlisted', 'Rejected'],
  'Under Review': ['Shortlisted', 'Rejected'],
  Shortlisted: ['Selected', 'Rejected'],
  Selected: [],
  Rejected: [],
  Withdrawn: [],
};

export default function CompanyApplicantsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [drives, setDrives] = useState([]);
  const [selectedDriveId, setSelectedDriveId] = useState(searchParams.get('driveId') || '');
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Inline interview modal state
  const [interviewApp, setInterviewApp] = useState(null);
  const [interviewForm, setInterviewForm] = useState({
    interviewRound: 'Technical Round 1',
    interviewDate: '',
    interviewTime: '11:00 AM',
    interviewMode: 'Online',
    locationOrLink: '',
    remarks: '',
  });
  const [scheduling, setScheduling] = useState(false);

  useEffect(() => {
    async function loadDrives() {
      try {
        const data = await apiRequest('/api/drives');
        const list = data.drives || [];
        setDrives(list);
        if (!selectedDriveId && list.length > 0) {
          setSelectedDriveId(list[0]._id);
        }
      } catch (err) {
        setError(err.message || 'Failed to load company drives.');
      } finally {
        setLoading(false);
      }
    }
    loadDrives();
  }, []);

  useEffect(() => {
    if (!selectedDriveId) {
      setApplications([]);
      return;
    }
    async function loadApplicants() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest(`/api/drives/${selectedDriveId}/applications`);
        setApplications(data.applications || []);
      } catch (err) {
        setError(err.message || 'Failed to load applicants.');
      } finally {
        setLoading(false);
      }
    }
    loadApplicants();
  }, [selectedDriveId]);

  const handleDriveChange = (e) => {
    const val = e.target.value;
    setSelectedDriveId(val);
    setSearchParams(val ? { driveId: val } : {});
  };

  const handleStatusUpdate = async (applicationId, nextStatus) => {
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/api/applications/${applicationId}/status`, {
        method: 'PUT',
        body: { status: nextStatus },
      });
      setApplications((prev) =>
        prev.map((a) => (a._id === applicationId ? data.application : a))
      );
      setSuccess(data.message);
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    }
  };

  const openScheduleModal = (app) => {
    const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    setInterviewApp(app);
    setInterviewForm({
      interviewRound: 'Technical Round 1',
      interviewDate: tomorrow,
      interviewTime: '11:00 AM',
      interviewMode: 'Online',
      locationOrLink: 'https://meet.example.com/interview-room',
      remarks: '',
    });
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    if (!interviewApp) return;
    setScheduling(true);
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest('/api/interviews', {
        method: 'POST',
        body: {
          applicationId: interviewApp._id,
          ...interviewForm,
        },
      });
      setSuccess(data.message || 'Interview scheduled successfully.');
      setInterviewApp(null);
    } catch (err) {
      setError(err.message || 'Failed to schedule interview.');
    } finally {
      setScheduling(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Drive Applicants</h1>
          <p className="page-subtitle">
            Review student applications, shortlist candidates, schedule interviews, and publish
            results
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="panel">
        <div className="filter-bar">
          <label htmlFor="driveSelect" className="form-label">
            Select Placement Drive:
          </label>
          <select
            id="driveSelect"
            className="form-control"
            value={selectedDriveId}
            onChange={handleDriveChange}
          >
            {drives.length === 0 && <option value="">No drives available</option>}
            {drives.map((d) => (
              <option key={d._id} value={d._id}>
                {d.jobTitle} ({d.driveStatus})
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="loading-box">Loading applicants...</div>
        ) : applications.length === 0 ? (
          <div className="empty-state">No applications submitted for the selected drive yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Academic Details</th>
                  <th>Skills</th>
                  <th>Applied On</th>
                  <th>Status</th>
                  <th>Recruitment Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => {
                  const s = app.studentId || {};
                  const nextStates = ALLOWED_NEXT[app.status] || [];
                  return (
                    <tr key={app._id}>
                      <td>
                        <strong>{s.fullName}</strong>
                        <div className="form-hint">
                          {s.rollNumber} | {s.email}
                        </div>
                        <div className="form-hint">{s.phone}</div>
                      </td>
                      <td>
                        <div>
                          {s.course} — {s.branch} (Year {s.currentYear})
                        </div>
                        <div className="form-hint">
                          CGPA: <strong>{s.cgpa}</strong> | Backlogs: {s.backlogCount}
                        </div>
                      </td>
                      <td>
                        <div className="skill-tags">
                          {(s.skills || []).slice(0, 4).map((skill) => (
                            <span key={skill} className="skill-tag">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>{new Date(app.applicationDate).toLocaleDateString()}</td>
                      <td>
                        <StatusBadge status={app.status} />
                      </td>
                      <td>
                        <div className="btn-group">
                          {nextStates.map((st) => (
                            <button
                              key={st}
                              type="button"
                              className={`btn btn-sm ${
                                st === 'Shortlisted' || st === 'Selected'
                                  ? 'btn-success'
                                  : st === 'Rejected'
                                    ? 'btn-danger'
                                    : 'btn-secondary'
                              }`}
                              onClick={() => handleStatusUpdate(app._id, st)}
                            >
                              {st === 'Selected' ? 'Select' : st === 'Rejected' ? 'Reject' : st}
                            </button>
                          ))}
                          {app.status === 'Shortlisted' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => openScheduleModal(app)}
                            >
                              Schedule Interview
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {interviewApp && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3 className="modal-title">
              Schedule Interview — {interviewApp.studentId?.fullName}
            </h3>
            <form onSubmit={handleScheduleSubmit}>
              <div className="form-group">
                <label htmlFor="interviewRound" className="form-label">
                  Interview Round *
                </label>
                <input
                  id="interviewRound"
                  className="form-control"
                  value={interviewForm.interviewRound}
                  onChange={(e) =>
                    setInterviewForm((p) => ({ ...p, interviewRound: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="interviewDate" className="form-label">
                    Date *
                  </label>
                  <input
                    id="interviewDate"
                    type="date"
                    className="form-control"
                    value={interviewForm.interviewDate}
                    onChange={(e) =>
                      setInterviewForm((p) => ({ ...p, interviewDate: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="interviewTime" className="form-label">
                    Time *
                  </label>
                  <input
                    id="interviewTime"
                    className="form-control"
                    value={interviewForm.interviewTime}
                    onChange={(e) =>
                      setInterviewForm((p) => ({ ...p, interviewTime: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="interviewMode" className="form-label">
                  Mode *
                </label>
                <select
                  id="interviewMode"
                  className="form-control"
                  value={interviewForm.interviewMode}
                  onChange={(e) =>
                    setInterviewForm((p) => ({ ...p, interviewMode: e.target.value }))
                  }
                >
                  <option value="Online">Online</option>
                  <option value="Offline">Offline</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="locationOrLink" className="form-label">
                  Location or Meeting Details *
                </label>
                <input
                  id="locationOrLink"
                  className="form-control"
                  value={interviewForm.locationOrLink}
                  onChange={(e) =>
                    setInterviewForm((p) => ({ ...p, locationOrLink: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="remarks" className="form-label">
                  Remarks
                </label>
                <input
                  id="remarks"
                  className="form-control"
                  value={interviewForm.remarks}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, remarks: e.target.value }))}
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setInterviewApp(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={scheduling}>
                  {scheduling ? 'Scheduling...' : 'Confirm Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
