import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

const BRANCHES = ['', 'CSE', 'IT', 'ECE', 'EE', 'ME', 'CE'];

export default function AdminStudentsPage() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [branch, setBranch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadStudents = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (branch) params.set('branch', branch);
      const q = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest(`/api/students${q}`);
      setStudents(data.students || []);
    } catch (err) {
      setError(err.message || 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, [branch]);

  const handleToggleAccess = async (student) => {
    const currentlyActive = student.userId?.isActive !== false;
    setError('');
    setSuccess('');
    try {
      const data = await apiRequest(`/api/students/${student._id}/status`, {
        method: 'PUT',
        body: { isActive: !currentlyActive },
      });
      setStudents((prev) => prev.map((s) => (s._id === student._id ? data.student : s)));
      setSuccess(data.message);
    } catch (err) {
      setError(err.message || 'Failed to update student access.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Records Management</h1>
          <p className="page-subtitle">
            View student academic profiles, completion status, and manage account access
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="panel">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadStudents();
          }}
          className="filter-bar"
        >
          <input
            type="text"
            className="form-control"
            placeholder="Search name, roll no, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-control"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            aria-label="Filter by branch"
          >
            {BRANCHES.map((b) => (
              <option key={b || 'all'} value={b}>
                {b || 'All Branches'}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-secondary">
            Filter
          </button>
        </form>

        {loading ? (
          <div className="loading-box">Loading students...</div>
        ) : students.length === 0 ? (
          <div className="empty-state">No student records found.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Roll No &amp; Name</th>
                  <th>Branch</th>
                  <th>CGPA / Backlogs</th>
                  <th>Completion</th>
                  <th>Account</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st) => {
                  const isActive = st.userId?.isActive !== false;
                  return (
                    <tr key={st._id}>
                      <td>
                        <strong>{st.fullName}</strong>
                        <div className="form-hint">
                          {st.rollNumber} | {st.email}
                        </div>
                      </td>
                      <td>
                        {st.course} ({st.branch})
                      </td>
                      <td>
                        CGPA: <strong>{st.cgpa}</strong> | Backlogs: {st.backlogCount}
                      </td>
                      <td>{st.profileCompletion}%</td>
                      <td>
                        <StatusBadge status={isActive ? 'Active' : 'Inactive'} />
                      </td>
                      <td>
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setSelectedStudent(st)}
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${isActive ? 'btn-danger' : 'btn-success'}`}
                            onClick={() => handleToggleAccess(st)}
                          >
                            {isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedStudent && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: 600 }}>
            <h3 className="modal-title">
              {selectedStudent.fullName} ({selectedStudent.rollNumber})
            </h3>
            <div className="detail-grid" style={{ marginBottom: 14 }}>
              <div className="detail-item">
                <div className="detail-label">Email</div>
                <div className="detail-value">{selectedStudent.email}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Phone</div>
                <div className="detail-value">{selectedStudent.phone || 'Not Provided'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Branch &amp; Year</div>
                <div className="detail-value">
                  {selectedStudent.branch} — Year {selectedStudent.currentYear}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">CGPA / Backlogs</div>
                <div className="detail-value">
                  {selectedStudent.cgpa} / {selectedStudent.backlogCount}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">College</div>
                <div className="detail-value">{selectedStudent.collegeName || 'N/A'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Graduation Year</div>
                <div className="detail-value">{selectedStudent.graduationYear}</div>
              </div>
            </div>
            <div className="form-group">
              <div className="form-label">Address</div>
              <div className="form-hint">{selectedStudent.address || 'Not Provided'}</div>
            </div>
            <div className="form-group">
              <div className="form-label">Skills</div>
              <div className="skill-tags">
                {(selectedStudent.skills || []).length > 0 ? (
                  selectedStudent.skills.map((sk) => (
                    <span key={sk} className="skill-tag">
                      {sk}
                    </span>
                  ))
                ) : (
                  <span className="form-hint">No skills listed</span>
                )}
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSelectedStudent(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
