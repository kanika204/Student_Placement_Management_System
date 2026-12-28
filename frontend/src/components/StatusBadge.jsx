import React from 'react';

const VARIANT_MAP = {
  Published: 'badge-success',
  Active: 'badge-success',
  Eligible: 'badge-success',
  Selected: 'badge-success',
  Passed: 'badge-success',
  Shortlisted: 'badge-info',
  'Under Review': 'badge-info',
  Applied: 'badge-info',
  Scheduled: 'badge-info',
  Completed: 'badge-neutral',
  Draft: 'badge-warning',
  Closed: 'badge-neutral',
  Withdrawn: 'badge-neutral',
  Inactive: 'badge-danger',
  'Not Eligible': 'badge-danger',
  Rejected: 'badge-danger',
  Failed: 'badge-danger',
  Cancelled: 'badge-danger',
};

export default function StatusBadge({ status }) {
  const variant = VARIANT_MAP[status] || 'badge-neutral';
  return <span className={`badge ${variant}`}>{status || 'Unknown'}</span>;
}
