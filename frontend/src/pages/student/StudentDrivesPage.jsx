import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function StudentDrivesPage() {
  const [drives, setDrives] = useState([]);
  const [search, setSearch] = useState('');
  const [jobType, setJobType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDrives = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (jobType) params.set('jobType', jobType);
      const query = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest(`/api/drives${query}`);
      setDrives(data.drives || []);
    } catch (err) {
      setError(err.message || 'Failed to load placement drives.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrives();
  }, [jobType]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadDrives();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Available Placement Drives</h1>
          <p className="page-subtitle">
            Published campus placement opportunities with automatic eligibility status
          </p>
        </div>
      </div>

      <div className="panel">
        <form onSubmit={handleSearchSubmit} className="filter-bar">
          <input
            type="text"
            className="form-control"
            placeholder="Search job title or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-control"
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            aria-label="Filter by job type"
          >
            <option value="">All Job Types</option>
            <option value="Full-time">Full-time</option>
            <option value="Internship">Internship</option>
          </select>
          <button type="submit" className="btn btn-secondary">
            Search
          </button>
        </form>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="loading-box">Loading placement drives...</div>
        ) : drives.length === 0 ? (
          <div className="empty-state">No published placement drives match your criteria.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Role &amp; Company</th>
                  <th>Type &amp; Location</th>
                  <th>Criteria</th>
                  <th>Package / Stipend</th>
                  <th>Deadline</th>
                  <th>Eligibility</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {drives.map((drive) => (
                  <tr key={drive._id}>
                    <td>
                      <strong>{drive.jobTitle}</strong>
                      <div className="form-hint">{drive.companyId?.companyName}</div>
                    </td>
                    <td>
                      <div>{drive.jobType}</div>
                      <div className="form-hint">{drive.jobLocation}</div>
                    </td>
                    <td>
                      <div>Min CGPA: {drive.minCgpa}</div>
                      <div className="form-hint">
                        Branches: {(drive.eligibleBranches || []).join(', ')} | Max Backlogs:{' '}
                        {drive.maxBacklogs}
                      </div>
                    </td>
                    <td>
                      {drive.jobType === 'Internship'
                        ? `₹${drive.packageOrStipend}/mo`
                        : `${drive.packageOrStipend} LPA`}
                    </td>
                    <td>{new Date(drive.applicationDeadline).toLocaleDateString()}</td>
                    <td>
                      <StatusBadge status={drive.eligibility?.status || 'Not Eligible'} />
                      {drive.eligibility && !drive.eligibility.eligible && (
                        <div className="form-hint" style={{ maxWidth: 220, marginTop: 4 }}>
                          {drive.eligibility.reasons[0]}
                        </div>
                      )}
                    </td>
                    <td>
                      <Link to={`/student/drives/${drive._id}`} className="btn btn-primary btn-sm">
                        View Details
                      </Link>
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
