import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const BRANCH_OPTIONS = ['ALL', 'CSE', 'IT', 'ECE', 'EE', 'ME', 'CE'];

export default function CompanyDriveFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [companies, setCompanies] = useState([]);
  const [form, setForm] = useState({
    companyId: '',
    jobTitle: '',
    jobDescription: '',
    jobLocation: '',
    jobType: 'Full-time',
    eligibleBranches: ['CSE', 'IT'],
    minCgpa: 7.0,
    maxBacklogs: 0,
    requiredSkills: '',
    packageOrStipend: 8,
    applicationDeadline: '',
    driveStatus: 'Draft',
  });

  const [loading, setLoading] = useState(isEdit || isAdmin);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function init() {
      try {
        if (isAdmin) {
          const compData = await apiRequest('/api/companies');
          setCompanies(compData.companies || []);
          if (!isEdit && compData.companies?.length > 0) {
            setForm((prev) => ({ ...prev, companyId: compData.companies[0]._id }));
          }
        }
        if (isEdit) {
          const data = await apiRequest(`/api/drives/${id}`);
          const d = data.drive;
          setForm({
            companyId: d.companyId?._id || d.companyId || '',
            jobTitle: d.jobTitle || '',
            jobDescription: d.jobDescription || '',
            jobLocation: d.jobLocation || '',
            jobType: d.jobType || 'Full-time',
            eligibleBranches: d.eligibleBranches || [],
            minCgpa: d.minCgpa ?? 0,
            maxBacklogs: d.maxBacklogs ?? 0,
            requiredSkills: Array.isArray(d.requiredSkills) ? d.requiredSkills.join(', ') : '',
            packageOrStipend: d.packageOrStipend ?? 0,
            applicationDeadline: d.applicationDeadline
              ? new Date(d.applicationDeadline).toISOString().split('T')[0]
              : '',
            driveStatus: d.driveStatus || 'Draft',
          });
        }
      } catch (err) {
        setError(err.message || 'Failed to load drive form.');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [id, isEdit, isAdmin]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const toggleBranch = (branch) => {
    setForm((prev) => {
      if (branch === 'ALL') {
        return {
          ...prev,
          eligibleBranches: prev.eligibleBranches.includes('ALL') ? [] : ['ALL'],
        };
      }
      const withoutAll = prev.eligibleBranches.filter((b) => b !== 'ALL');
      if (withoutAll.includes(branch)) {
        return { ...prev, eligibleBranches: withoutAll.filter((b) => b !== branch) };
      }
      return { ...prev, eligibleBranches: [...withoutAll, branch] };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.jobTitle.trim() || !form.jobDescription.trim() || !form.jobLocation.trim()) {
      setError('Job Title, Description, and Location are required.');
      return;
    }
    if (form.eligibleBranches.length === 0) {
      setError('Please select at least one eligible branch.');
      return;
    }
    if (!form.applicationDeadline) {
      setError('Application deadline is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        minCgpa: Number(form.minCgpa),
        maxBacklogs: Number(form.maxBacklogs),
        packageOrStipend: Number(form.packageOrStipend),
      };

      if (isEdit) {
        await apiRequest(`/api/drives/${id}`, { method: 'PUT', body: payload });
      } else {
        await apiRequest('/api/drives', { method: 'POST', body: payload });
      }

      navigate(isAdmin ? '/admin/drives' : '/company/drives');
    } catch (err) {
      setError(err.message || 'Failed to save placement drive.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading-box">Loading drive form...</div>;

  const backPath = isAdmin ? '/admin/drives' : '/company/drives';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isEdit ? 'Edit Placement Drive' : 'Create Placement Drive'}
          </h1>
          <p className="page-subtitle">Define job details, eligibility criteria, and deadline</p>
        </div>
        <Link to={backPath} className="btn btn-secondary">
          Back to Drives
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="panel" noValidate>
        <div className="form-grid">
          {isAdmin && !isEdit && (
            <div className="form-group full-width">
              <label htmlFor="companyId" className="form-label">
                Company *
              </label>
              <select
                id="companyId"
                name="companyId"
                className="form-control"
                value={form.companyId}
                onChange={handleChange}
                required
              >
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.companyName} ({c.accountStatus})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="jobTitle" className="form-label">
              Job Title *
            </label>
            <input
              id="jobTitle"
              name="jobTitle"
              className="form-control"
              value={form.jobTitle}
              onChange={handleChange}
              placeholder="e.g. Software Development Engineer"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="jobType" className="form-label">
              Job Type *
            </label>
            <select
              id="jobType"
              name="jobType"
              className="form-control"
              value={form.jobType}
              onChange={handleChange}
            >
              <option value="Full-time">Full-time</option>
              <option value="Internship">Internship</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="jobLocation" className="form-label">
              Job Location *
            </label>
            <input
              id="jobLocation"
              name="jobLocation"
              className="form-control"
              value={form.jobLocation}
              onChange={handleChange}
              placeholder="e.g. Bengaluru / Pune"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="packageOrStipend" className="form-label">
              Package (LPA) / Monthly Stipend (₹) *
            </label>
            <input
              id="packageOrStipend"
              name="packageOrStipend"
              type="number"
              step="0.1"
              min="0"
              className="form-control"
              value={form.packageOrStipend}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="minCgpa" className="form-label">
              Minimum CGPA (0 – 10) *
            </label>
            <input
              id="minCgpa"
              name="minCgpa"
              type="number"
              step="0.1"
              min="0"
              max="10"
              className="form-control"
              value={form.minCgpa}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="maxBacklogs" className="form-label">
              Maximum Allowed Backlogs *
            </label>
            <input
              id="maxBacklogs"
              name="maxBacklogs"
              type="number"
              min="0"
              className="form-control"
              value={form.maxBacklogs}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="applicationDeadline" className="form-label">
              Application Deadline *
            </label>
            <input
              id="applicationDeadline"
              name="applicationDeadline"
              type="date"
              className="form-control"
              value={form.applicationDeadline}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="driveStatus" className="form-label">
              Drive Status
            </label>
            <select
              id="driveStatus"
              name="driveStatus"
              className="form-control"
              value={form.driveStatus}
              onChange={handleChange}
            >
              <option value="Draft">Draft</option>
              <option value="Published">Published</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          <div className="form-group full-width">
            <span className="form-label">Eligible Branches *</span>
            <div className="checkbox-row">
              {BRANCH_OPTIONS.map((branch) => (
                <label key={branch} className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={form.eligibleBranches.includes(branch)}
                    onChange={() => toggleBranch(branch)}
                  />
                  {branch}
                </label>
              ))}
            </div>
          </div>

          <div className="form-group full-width">
            <label htmlFor="requiredSkills" className="form-label">
              Required Skills (comma-separated)
            </label>
            <input
              id="requiredSkills"
              name="requiredSkills"
              className="form-control"
              value={form.requiredSkills}
              onChange={handleChange}
              placeholder="e.g. JavaScript, React, Node.js, DBMS"
            />
          </div>

          <div className="form-group full-width">
            <label htmlFor="jobDescription" className="form-label">
              Job Description *
            </label>
            <textarea
              id="jobDescription"
              name="jobDescription"
              className="form-control"
              value={form.jobDescription}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="btn-group">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Update Placement Drive' : 'Create Placement Drive'}
          </button>
          <Link to={backPath} className="btn btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
