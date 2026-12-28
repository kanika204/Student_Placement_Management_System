import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function AdminInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await apiRequest('/api/interviews');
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
          <h1 className="page-title">Interview Schedules &amp; Results</h1>
          <p className="page-subtitle">College-wide monitoring of candidate interview rounds</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        {loading ? (
          <div className="loading-box">Loading interview records...</div>
        ) : interviews.length === 0 ? (
          <div className="empty-state">No interview records found.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Company &amp; Drive</th>
                  <th>Round</th>
                  <th>Schedule</th>
                  <th>Mode</th>
                  <th>Interview Status</th>
                  <th>Selection Status</th>
                </tr>
              </thead>
              <tbody>
                {interviews.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.studentId?.fullName}</strong>
                      <div className="form-hint">
                        {item.studentId?.rollNumber} | {item.studentId?.branch}
                      </div>
                    </td>
                    <td>
                      <div>{item.companyId?.companyName}</div>
                      <div className="form-hint">{item.driveId?.jobTitle}</div>
                    </td>
                    <td>{item.interviewRound}</td>
                    <td>
                      <div>{new Date(item.interviewDate).toLocaleDateString()}</div>
                      <div className="form-hint">{item.interviewTime}</div>
                    </td>
                    <td>{item.interviewMode}</td>
                    <td>
                      <StatusBadge status={item.interviewStatus} />
                    </td>
                    <td>
                      <StatusBadge status={item.applicationId?.status || 'Shortlisted'} />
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
