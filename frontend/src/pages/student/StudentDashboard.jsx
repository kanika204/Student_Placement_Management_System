import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../services/api';

export default function StudentDashboard() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await apiRequest('/api/reports/student-overview');
        setOverview(data.overview);
      } catch (err) {
        setError(err.message || 'Failed to load dashboard.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="loading-box">Loading student dashboard...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Dashboard</h1>
          <p className="page-subtitle">Overview of your placement profile, drives, and applications</p>
        </div>
        <div className="btn-group">
          <Link to="/student/drives" className="btn btn-primary">
            Browse Placement Drives
          </Link>
          <Link to="/student/profile" className="btn btn-secondary">
            Update Profile
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Profile Completion</div>
          <div className="stat-value">{overview.profileCompletion}%</div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${overview.profileCompletion}%` }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Published Drives</div>
          <div className="stat-value">{overview.publishedDrives}</div>
          <div className="stat-hint">Active campus openings</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">My Applications</div>
          <div className="stat-value">{overview.totalApplications}</div>
          <div className="stat-hint">Active submissions</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Shortlisted</div>
          <div className="stat-value">{overview.shortlistedCount}</div>
          <div className="stat-hint">Selected: {overview.selectedCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Upcoming Interviews</div>
          <div className="stat-value">{overview.upcomingInterviews}</div>
          <div className="stat-hint">Unread alerts: {overview.unreadNotifications}</div>
        </div>
      </div>

      {overview.profileCompletion < 100 && (
        <div className="alert alert-warning">
          Your profile is {overview.profileCompletion}% complete. Complete all personal, academic,
          and skill fields in <Link to="/student/profile">My Profile</Link> to become eligible for
          placement drives.
        </div>
      )}

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Quick Actions</h2>
        </div>
        <div className="btn-group">
          <Link to="/student/profile" className="btn btn-secondary">
            Manage Personal &amp; Academic Profile
          </Link>
          <Link to="/student/drives" className="btn btn-secondary">
            Check Drive Eligibility &amp; Apply
          </Link>
          <Link to="/student/applications" className="btn btn-secondary">
            Track My Applications
          </Link>
          <Link to="/student/interviews" className="btn btn-secondary">
            View Interview Schedule
          </Link>
        </div>
      </div>
    </div>
  );
}
