import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function AdminCompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCompanies = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      const q = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest(`/api/companies${q}`);
      setCompanies(data.companies || []);
    } catch (err) {
      setError(err.message || 'Failed to load companies.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies();
  }, [statusFilter]);

  const handleToggleStatus = async (company) => {
    const nextStatus = company.accountStatus === 'Active' ? 'Inactive' : 'Active';
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/api/companies/${company._id}/status`, {
        method: 'PUT',
        body: { accountStatus: nextStatus },
      });
      setCompanies((prev) => prev.map((c) => (c._id === company._id ? data.company : c)));
      setSuccess(data.message);
    } catch (err) {
      setError(err.message || 'Failed to update company status.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Company Management</h1>
          <p className="page-subtitle">Review registered recruiters and manage account status</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="panel">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadCompanies();
          }}
          className="filter-bar"
        >
          <input
            type="text"
            className="form-control"
            placeholder="Search company or industry..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by account status"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <button type="submit" className="btn btn-secondary">
            Filter
          </button>
        </form>

        {loading ? (
          <div className="loading-box">Loading companies...</div>
        ) : companies.length === 0 ? (
          <div className="empty-state">No companies found.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>HR Contact</th>
                  <th>Industry &amp; Location</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <strong>{c.companyName}</strong>
                      <div className="form-hint">{c.companyEmail}</div>
                    </td>
                    <td>
                      <div>{c.hrName}</div>
                      <div className="form-hint">{c.contactNumber}</div>
                    </td>
                    <td>
                      <div>{c.industry}</div>
                      <div className="form-hint">{c.location}</div>
                    </td>
                    <td>
                      <StatusBadge status={c.accountStatus} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          c.accountStatus === 'Active' ? 'btn-danger' : 'btn-success'
                        }`}
                        onClick={() => handleToggleStatus(c)}
                      >
                        {c.accountStatus === 'Active' ? 'Deactivate' : 'Activate'}
                      </button>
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
