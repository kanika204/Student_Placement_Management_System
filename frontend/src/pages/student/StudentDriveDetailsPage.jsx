import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function StudentDriveDetailsPage() {
  const { id } = useParams();
  const [drive, setDrive] = useState(null);
  const [existingApp, setExistingApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [driveData, appsData] = await Promise.all([
          apiRequest(`/api/drives/${id}`),
          apiRequest('/api/applications/my'),
        ]);
        setDrive(driveData.drive);
        const match = (appsData.applications || []).find(
          (a) => (a.driveId?._id || a.driveId) === id
        );
        setExistingApp(match || null);
      } catch (err) {
        setError(err.message || 'Failed to load drive details.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const handleApply = async () => {
    setError('');
    setSuccess('');
    setApplying(true);
    try {
      const data = await apiRequest('/api/applications', {
        method: 'POST',
        body: { driveId: id },
      });
      setExistingApp(data.application);
      setSuccess(data.message || 'Application submitted successfully.');
    } catch (err) {
      setError(err.message || 'Unable to submit application.');
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <div className="loading-box">Loading placement drive details...</div>;
  if (!drive) {
    return (
      <div>
        <div className="alert alert-error">{error || 'Placement drive not found.'}</div>
        <Link to="/student/drives" className="btn btn-secondary">
          Back to Drives
        </Link>
      </div>
    );
  }

  const eligible = drive.eligibility?.eligible;
  const reasons = drive.eligibility?.reasons || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{drive.jobTitle}</h1>
          <p className="page-subtitle">
            {drive.companyId?.companyName} — {drive.jobLocation} ({drive.jobType})
          </p>
        </div>
        <Link to="/student/drives" className="btn btn-secondary">
          Back to Drives
        </Link>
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

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Eligibility Assessment</h2>
          <StatusBadge status={drive.eligibility?.status || 'Not Eligible'} />
        </div>

        {eligible ? (
          <div className="alert alert-success" style={{ marginBottom: 0 }}>
            You meet all eligibility requirements for this placement drive.
          </div>
        ) : (
          <div className="alert alert-error" style={{ marginBottom: 0 }}>
            <strong>You are not eligible to apply for the following reason(s):</strong>
            <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
              {reasons.map((r, idx) => (
                <li key={idx}>{r}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Drive Overview &amp; Criteria</h2>
          <StatusBadge status={drive.driveStatus} />
        </div>

        <div className="detail-grid" style={{ marginBottom: 16 }}>
          <div className="detail-item">
            <div className="detail-label">Company</div>
            <div className="detail-value">{drive.companyId?.companyName}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Industry</div>
            <div className="detail-value">{drive.companyId?.industry || 'N/A'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Package / Stipend</div>
            <div className="detail-value">
              {drive.jobType === 'Internship'
                ? `₹${drive.packageOrStipend} / month`
                : `${drive.packageOrStipend} LPA`}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Application Deadline</div>
            <div className="detail-value">
              {new Date(drive.applicationDeadline).toLocaleDateString()}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Minimum CGPA</div>
            <div className="detail-value">{drive.minCgpa}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Maximum Allowed Backlogs</div>
            <div className="detail-value">{drive.maxBacklogs}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Eligible Branches</div>
            <div className="detail-value">{(drive.eligibleBranches || []).join(', ')}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">HR Contact</div>
            <div className="detail-value">{drive.companyId?.hrName || 'Placement Desk'}</div>
          </div>
        </div>

        <div className="form-group">
          <div className="form-label">Job Description</div>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>{drive.jobDescription}</p>
        </div>

        {drive.requiredSkills?.length > 0 && (
          <div className="form-group">
            <div className="form-label">Required Skills</div>
            <div className="skill-tags">
              {drive.requiredSkills.map((skill) => (
                <span key={skill} className="skill-tag">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        <div style={{ marginTop: 18 }}>
          {existingApp ? (
            <div className="alert alert-info" style={{ marginBottom: 0 }}>
              Application already submitted on{' '}
              {new Date(existingApp.applicationDate).toLocaleDateString()}. Current Status:{' '}
              <StatusBadge status={existingApp.status} />{' '}
              <Link to="/student/applications" style={{ marginLeft: 8 }}>
                View in My Applications
              </Link>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              disabled={!eligible || applying}
              onClick={handleApply}
            >
              {applying ? 'Submitting Application...' : 'Apply for This Drive'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
