import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function AdminReportsPage() {
  const [summary, setSummary] = useState(null);
  const [companyWise, setCompanyWise] = useState([]);
  const [driveWise, setDriveWise] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadReports() {
      try {
        const [summaryData, companyData, placementData] = await Promise.all([
          apiRequest('/api/reports/summary'),
          apiRequest('/api/reports/company-wise'),
          apiRequest('/api/reports/placements'),
        ]);
        setSummary(summaryData.summary);
        setCompanyWise(companyData.companyWise || []);
        setDriveWise(placementData.driveWise || []);
        setSelectedStudents(placementData.selectedStudents || []);
      } catch (err) {
        setError(err.message || 'Failed to generate placement reports.');
      } finally {
        setLoading(false);
      }
    }
    loadReports();
  }, []);

  if (loading) return <div className="loading-box">Generating placement reports...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Placement Reports</h1>
          <p className="page-subtitle">
            Summary, company-wise recruitment, drive-wise counts, and placed students
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{summary.totalStudents}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Applications</div>
          <div className="stat-value">{summary.totalApplications}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Students Selected</div>
          <div className="stat-value">{summary.selectedCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Students Rejected</div>
          <div className="stat-value">{summary.rejectedCount}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Company-Wise Recruitment Summary</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Industry</th>
                <th>Status</th>
                <th>Drives</th>
                <th>Applications</th>
                <th>Shortlisted</th>
                <th>Selected</th>
                <th>Rejected</th>
              </tr>
            </thead>
            <tbody>
              {companyWise.map((row) => (
                <tr key={row.companyId}>
                  <td>
                    <strong>{row.companyName}</strong>
                  </td>
                  <td>{row.industry}</td>
                  <td>
                    <StatusBadge status={row.accountStatus} />
                  </td>
                  <td>{row.totalDrives}</td>
                  <td>{row.totalApplications}</td>
                  <td>{row.shortlisted}</td>
                  <td>{row.selected}</td>
                  <td>{row.rejected}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Placement Drive-Wise Application Count</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Drive Title</th>
                <th>Company</th>
                <th>Status</th>
                <th>Applications</th>
                <th>Shortlisted</th>
                <th>Selected</th>
                <th>Rejected</th>
              </tr>
            </thead>
            <tbody>
              {driveWise.map((row) => (
                <tr key={row.driveId}>
                  <td>
                    <strong>{row.jobTitle}</strong>
                  </td>
                  <td>{row.companyName}</td>
                  <td>
                    <StatusBadge status={row.driveStatus} />
                  </td>
                  <td>{row.totalApplications}</td>
                  <td>{row.shortlisted}</td>
                  <td>{row.selected}</td>
                  <td>{row.rejected}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Selected Students List</h2>
        </div>
        {selectedStudents.length === 0 ? (
          <div className="empty-state">No students marked as Selected yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll Number</th>
                  <th>Branch</th>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Package / Stipend</th>
                </tr>
              </thead>
              <tbody>
                {selectedStudents.map((s) => (
                  <tr key={s.applicationId}>
                    <td>
                      <strong>{s.studentName}</strong>
                    </td>
                    <td>{s.rollNumber}</td>
                    <td>{s.branch}</td>
                    <td>{s.companyName}</td>
                    <td>{s.jobTitle}</td>
                    <td>
                      {s.jobType === 'Internship'
                        ? `₹${s.packageOrStipend}/mo`
                        : `${s.packageOrStipend} LPA`}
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
