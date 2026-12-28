import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../services/api';

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await apiRequest('/api/reports/summary');
        setSummary(data.summary);
      } catch (err) {
        setError(err.message || 'Failed to load admin summary.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="loading-box">Loading placement cell dashboard...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Placement Officer Dashboard</h1>
          <p className="page-subtitle">
            Live college-wide placement statistics from MongoDB
          </p>
        </div>
        <div className="btn-group">
          <Link to="/admin/drives/new" className="btn btn-primary">
            + Create Placement Drive
          </Link>
          <Link to="/admin/reports" className="btn btn-secondary">
            View Placement Reports
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{summary.totalStudents}</div>
          <div className="stat-hint">Registered student profiles</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Companies</div>
          <div className="stat-value">{summary.totalCompanies}</div>
          <div className="stat-hint">Active: {summary.activeCompanies}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Placement Drives</div>
          <div className="stat-value">{summary.totalDrives}</div>
          <div className="stat-hint">
            Published: {summary.publishedDrives} | Draft: {summary.draftDrives} | Closed:{' '}
            {summary.closedDrives}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Applications</div>
          <div className="stat-value">{summary.totalApplications}</div>
          <div className="stat-hint">
            Shortlisted: {summary.shortlistedCount} | Rejected: {summary.rejectedCount}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Selected Students</div>
          <div className="stat-value">{summary.totalSelectedStudents}</div>
          <div className="stat-hint">Total offers: {summary.selectedCount}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Placement Administration</h2>
        </div>
        <div className="btn-group">
          <Link to="/admin/students" className="btn btn-secondary">
            Manage Students
          </Link>
          <Link to="/admin/companies" className="btn btn-secondary">
            Manage Companies
          </Link>
          <Link to="/admin/drives" className="btn btn-secondary">
            Manage Placement Drives
          </Link>
          <Link to="/admin/applications" className="btn btn-secondary">
            Monitor Applications
          </Link>
          <Link to="/admin/interviews" className="btn btn-secondary">
            Monitor Interviews
          </Link>
          <Link to="/admin/reports" className="btn btn-secondary">
            Placement Reports
          </Link>
        </div>
      </div>
    </div>
  );
}
