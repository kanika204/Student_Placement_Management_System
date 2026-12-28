import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function CompanyDashboard() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await apiRequest('/api/reports/company-overview');
        setOverview(data.overview);
      } catch (err) {
        setError(err.message || 'Failed to load company dashboard.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="loading-box">Loading company dashboard...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{overview.companyName} — Dashboard</h1>
          <p className="page-subtitle">
            Account Status: <StatusBadge status={overview.accountStatus} />
          </p>
        </div>
        <div className="btn-group">
          <Link to="/company/drives/new" className="btn btn-primary">
            Create Placement Drive
          </Link>
          <Link to="/company/applicants" className="btn btn-secondary">
            Review Applicants
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Drives</div>
          <div className="stat-value">{overview.totalDrives}</div>
          <div className="stat-hint">Published: {overview.publishedDrives}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Applications</div>
          <div className="stat-value">{overview.totalApplications}</div>
          <div className="stat-hint">Across all drives</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Shortlisted Candidates</div>
          <div className="stat-value">{overview.shortlistedCount}</div>
          <div className="stat-hint">Ready for interviews</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Scheduled Interviews</div>
          <div className="stat-value">{overview.scheduledInterviews}</div>
          <div className="stat-hint">Selected: {overview.selectedCount}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Recruitment Workflow</h2>
        </div>
        <div className="btn-group">
          <Link to="/company/profile" className="btn btn-secondary">
            Update Company Profile
          </Link>
          <Link to="/company/drives" className="btn btn-secondary">
            Manage My Drives
          </Link>
          <Link to="/company/applicants" className="btn btn-secondary">
            Shortlist &amp; Decide Applicants
          </Link>
          <Link to="/company/interviews" className="btn btn-secondary">
            Schedule &amp; Update Interviews
          </Link>
        </div>
      </div>
    </div>
  );
}
