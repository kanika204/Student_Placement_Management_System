import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';

const BRANCH_OPTIONS = ['CSE', 'IT', 'ECE', 'EE', 'ME', 'CE'];

export default function StudentProfilePage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    rollNumber: '',
    collegeName: '',
    course: 'B.Tech',
    branch: 'CSE',
    currentYear: 4,
    cgpa: 0,
    backlogCount: 0,
    graduationYear: 2027,
    skills: '',
  });
  const [completion, setCompletion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await apiRequest('/api/students/profile');
        const s = data.student;
        setForm({
          fullName: s.fullName || '',
          email: s.email || '',
          phone: s.phone || '',
          address: s.address || '',
          rollNumber: s.rollNumber || '',
          collegeName: s.collegeName || '',
          course: s.course || 'B.Tech',
          branch: s.branch || 'CSE',
          currentYear: s.currentYear ?? 4,
          cgpa: s.cgpa ?? 0,
          backlogCount: s.backlogCount ?? 0,
          graduationYear: s.graduationYear ?? 2027,
          skills: Array.isArray(s.skills) ? s.skills.join(', ') : '',
        });
        setCompletion(s.profileCompletion || 0);
      } catch (err) {
        setError(err.message || 'Failed to load profile.');
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cgpaNum = Number(form.cgpa);
    const backlogsNum = Number(form.backlogCount);

    if (!form.fullName.trim() || !form.phone.trim() || !form.address.trim()) {
      setError('Full Name, Phone Number, and Address are required.');
      return;
    }
    if (Number.isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 10) {
      setError('CGPA must be between 0 and 10.');
      return;
    }
    if (!Number.isInteger(backlogsNum) || backlogsNum < 0) {
      setError('Backlog count must be a non-negative integer.');
      return;
    }
    if (!form.skills.trim()) {
      setError('Please enter at least one skill (comma-separated).');
      return;
    }

    setSaving(true);
    try {
      const data = await apiRequest('/api/students/profile', {
        method: 'PUT',
        body: {
          ...form,
          currentYear: Number(form.currentYear),
          cgpa: cgpaNum,
          backlogCount: backlogsNum,
          graduationYear: Number(form.graduationYear),
        },
      });
      setCompletion(data.student.profileCompletion || 0);
      setSuccess(data.message || 'Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading-box">Loading student profile...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Student Profile</h1>
          <p className="page-subtitle">
            Maintain accurate personal and academic details for placement eligibility checks
          </p>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Profile Completion: {completion}%</h2>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${completion}%` }} />
        </div>
        <span className="form-hint">
          100% completion is required before applying to placement drives.
        </span>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="panel" noValidate>
        <div className="panel-header">
          <h2 className="panel-title">Personal Details</h2>
        </div>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="fullName" className="form-label">
              Full Name *
            </label>
            <input
              id="fullName"
              name="fullName"
              className="form-control"
              value={form.fullName}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="email" className="form-label">
              Email Address (Read-only)
            </label>
            <input id="email" name="email" className="form-control" value={form.email} disabled />
          </div>
          <div className="form-group">
            <label htmlFor="phone" className="form-label">
              Phone Number *
            </label>
            <input
              id="phone"
              name="phone"
              className="form-control"
              value={form.phone}
              onChange={handleChange}
              placeholder="10-digit mobile number"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="address" className="form-label">
              Address *
            </label>
            <input
              id="address"
              name="address"
              className="form-control"
              value={form.address}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="panel-header" style={{ marginTop: 12 }}>
          <h2 className="panel-title">Academic Details</h2>
        </div>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="rollNumber" className="form-label">
              University Roll Number (Read-only)
            </label>
            <input
              id="rollNumber"
              name="rollNumber"
              className="form-control"
              value={form.rollNumber}
              disabled
            />
          </div>
          <div className="form-group">
            <label htmlFor="collegeName" className="form-label">
              College Name *
            </label>
            <input
              id="collegeName"
              name="collegeName"
              className="form-control"
              value={form.collegeName}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="course" className="form-label">
              Course *
            </label>
            <input
              id="course"
              name="course"
              className="form-control"
              value={form.course}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="branch" className="form-label">
              Branch *
            </label>
            <select
              id="branch"
              name="branch"
              className="form-control"
              value={form.branch}
              onChange={handleChange}
            >
              {BRANCH_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="currentYear" className="form-label">
              Current Year *
            </label>
            <input
              id="currentYear"
              name="currentYear"
              type="number"
              min="1"
              max="5"
              className="form-control"
              value={form.currentYear}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="cgpa" className="form-label">
              CGPA (0 – 10) *
            </label>
            <input
              id="cgpa"
              name="cgpa"
              type="number"
              step="0.01"
              min="0"
              max="10"
              className="form-control"
              value={form.cgpa}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="backlogCount" className="form-label">
              Active Backlog Count *
            </label>
            <input
              id="backlogCount"
              name="backlogCount"
              type="number"
              min="0"
              className="form-control"
              value={form.backlogCount}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="graduationYear" className="form-label">
              Graduation Year *
            </label>
            <input
              id="graduationYear"
              name="graduationYear"
              type="number"
              min="2020"
              max="2035"
              className="form-control"
              value={form.graduationYear}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="panel-header" style={{ marginTop: 12 }}>
          <h2 className="panel-title">Skills &amp; Competencies</h2>
        </div>
        <div className="form-group">
          <label htmlFor="skills" className="form-label">
            Technical Skills (comma-separated) *
          </label>
          <input
            id="skills"
            name="skills"
            className="form-control"
            value={form.skills}
            onChange={handleChange}
            placeholder="e.g. JavaScript, React, Node.js, SQL"
            required
          />
        </div>

        <div className="btn-group">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
