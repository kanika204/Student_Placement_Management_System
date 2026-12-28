import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function StudentInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await apiRequest('/api/interviews/my');
        setInterviews(data.interviews || []);
      } catch (err) {
        setError(err.message || 'Failed to load interviews.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Interview Schedule</h1>
          <p className="page-subtitle">
            View scheduled interview rounds, timings, mode, and results
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        {loading ? (
          <div className="loading-box">Loading interview schedule...</div>
        ) : interviews.length === 0 ? (
          <div className="empty-state">
            No interviews have been scheduled for your applications yet.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Company &amp; Role</th>
                  <th>Round</th>
                  <th>Date &amp; Time</th>
                  <th>Mode</th>
                  <th>Location / Meeting Details</th>
                  <th>Status</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {interviews.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.driveId?.jobTitle}</strong>
                      <div className="form-hint">{item.companyId?.companyName}</div>
                    </td>
                    <td>{item.interviewRound}</td>
                    <td>
                      <div>{new Date(item.interviewDate).toLocaleDateString()}</div>
                      <div className="form-hint">{item.interviewTime}</div>
                    </td>
                    <td>{item.interviewMode}</td>
                    <td>{item.locationOrLink}</td>
                    <td>
                      <StatusBadge status={item.interviewStatus} />
                    </td>
                    <td>{item.remarks || '—'}</td>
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
