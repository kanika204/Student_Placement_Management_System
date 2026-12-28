import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function CompanyProfilePage() {
  const [form, setForm] = useState({
    companyName: '',
    companyEmail: '',
    hrName: '',
    contactNumber: '',
    industry: '',
    location: '',
    website: '',
    description: '',
    accountStatus: 'Active',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await apiRequest('/api/companies/profile');
        const c = data.company;
        setForm({
          companyName: c.companyName || '',
          companyEmail: c.companyEmail || '',
          hrName: c.hrName || '',
          contactNumber: c.contactNumber || '',
          industry: c.industry || '',
          location: c.location || '',
          website: c.website || '',
          description: c.description || '',
          accountStatus: c.accountStatus || 'Active',
        });
      } catch (err) {
        setError(err.message || 'Failed to load company profile.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (
      !form.companyName.trim() ||
      !form.hrName.trim() ||
      !form.contactNumber.trim() ||
      !form.industry.trim() ||
      !form.location.trim()
    ) {
      setError('Company Name, HR Name, Contact Number, Industry, and Location are required.');
      return;
    }

    setSaving(true);
    try {
      const data = await apiRequest('/api/companies/profile', {
        method: 'PUT',
        body: form,
      });
      setSuccess(data.message || 'Company profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Failed to update company profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading-box">Loading company profile...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Company Profile</h1>
          <p className="page-subtitle">
            Account Status: <StatusBadge status={form.accountStatus} />
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={handleSubmit} className="panel" noValidate>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="companyName" className="form-label">
              Company Name *
            </label>
            <input
              id="companyName"
              name="companyName"
              className="form-control"
              value={form.companyName}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="companyEmail" className="form-label">
              Company Email (Read-only)
            </label>
            <input
              id="companyEmail"
              name="companyEmail"
              className="form-control"
              value={form.companyEmail}
              disabled
            />
          </div>
          <div className="form-group">
            <label htmlFor="hrName" className="form-label">
              HR / Recruiter Name *
            </label>
            <input
              id="hrName"
              name="hrName"
              className="form-control"
              value={form.hrName}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="contactNumber" className="form-label">
              Contact Number *
            </label>
            <input
              id="contactNumber"
              name="contactNumber"
              className="form-control"
              value={form.contactNumber}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="industry" className="form-label">
              Industry *
            </label>
            <input
              id="industry"
              name="industry"
              className="form-control"
              value={form.industry}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="location" className="form-label">
              Headquarters / Location *
            </label>
            <input
              id="location"
              name="location"
              className="form-control"
              value={form.location}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group full-width">
            <label htmlFor="website" className="form-label">
              Website URL
            </label>
            <input
              id="website"
              name="website"
              className="form-control"
              value={form.website}
              onChange={handleChange}
              placeholder="https://example.com"
            />
          </div>
          <div className="form-group full-width">
            <label htmlFor="description" className="form-label">
              Company Description
            </label>
            <textarea
              id="description"
              name="description"
              className="form-control"
              value={form.description}
              onChange={handleChange}
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save Company Profile'}
        </button>
      </form>
    </div>
  );
}
