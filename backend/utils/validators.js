const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

const VALID_BRANCHES = ['CSE', 'IT', 'ECE', 'EE', 'ME', 'CE'];
const VALID_JOB_TYPES = ['Full-time', 'Internship'];
const VALID_DRIVE_STATUSES = ['Draft', 'Published', 'Closed'];
const VALID_APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Rejected',
  'Selected',
  'Withdrawn',
];

const ALLOWED_APPLICATION_TRANSITIONS = {
  Applied: ['Under Review', 'Shortlisted', 'Rejected', 'Withdrawn'],
  'Under Review': ['Shortlisted', 'Rejected', 'Withdrawn'],
  Shortlisted: ['Selected', 'Rejected', 'Withdrawn'],
  Selected: [],
  Rejected: [],
  Withdrawn: [],
};

function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  return EMAIL_REGEX.test(email.trim());
}

function validatePhone(phone) {
  if (typeof phone !== 'string' || !phone.trim()) {
    return { valid: false, message: 'Phone number is required.' };
  }
  const cleaned = phone.replace(/[\s-]/g, '').replace(/^\+91/, '');
  if (!PHONE_REGEX.test(cleaned)) {
    return {
      valid: false,
      message: 'Phone number must be a valid 10-digit Indian mobile number.',
    };
  }
  return { valid: true, value: cleaned };
}

function validateCgpa(cgpa) {
  if (cgpa === undefined || cgpa === null || cgpa === '') {
    return { valid: false, message: 'CGPA is required.' };
  }
  const num = Number(cgpa);
  if (Number.isNaN(num) || num < 0 || num > 10) {
    return { valid: false, message: 'CGPA must be a number between 0 and 10.' };
  }
  return { valid: true, value: Math.round(num * 100) / 100 };
}

function validateBacklogCount(backlogCount) {
  if (backlogCount === undefined || backlogCount === null || backlogCount === '') {
    return { valid: false, message: 'Backlog count is required.' };
  }
  const num = Number(backlogCount);
  if (!Number.isInteger(num) || num < 0) {
    return { valid: false, message: 'Backlog count must be a non-negative integer.' };
  }
  return { valid: true, value: num };
}

function validateNonNegativeNumber(value, fieldLabel = 'Value') {
  if (value === undefined || value === null || value === '') {
    return { valid: false, message: `${fieldLabel} is required.` };
  }
  const num = Number(value);
  if (Number.isNaN(num) || num < 0) {
    return { valid: false, message: `${fieldLabel} cannot be negative.` };
  }
  return { valid: true, value: num };
}

function isDeadlinePassed(deadline, now = new Date()) {
  if (!deadline) return true;
  const deadlineDate = new Date(deadline);
  if (Number.isNaN(deadlineDate.getTime())) return true;
  return deadlineDate.getTime() < now.getTime();
}

function validateApplicationTransition(currentStatus, nextStatus) {
  if (!VALID_APPLICATION_STATUSES.includes(nextStatus)) {
    return { valid: false, message: `Invalid application status: ${nextStatus}.` };
  }
  if (currentStatus === nextStatus) {
    return { valid: false, message: `Application is already in '${currentStatus}' status.` };
  }
  const allowed = ALLOWED_APPLICATION_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    return {
      valid: false,
      message: `Cannot transition application from '${currentStatus}' to '${nextStatus}'.`,
    };
  }
  return { valid: true };
}

function calculateStudentProfileCompletion(student) {
  if (!student) return 0;
  const requiredFields = [
    Boolean(student.fullName && String(student.fullName).trim()),
    Boolean(student.email && String(student.email).trim()),
    Boolean(student.phone && String(student.phone).trim()),
    Boolean(student.address && String(student.address).trim()),
    Boolean(student.rollNumber && String(student.rollNumber).trim()),
    Boolean(student.collegeName && String(student.collegeName).trim()),
    Boolean(student.course && String(student.course).trim()),
    Boolean(student.branch && String(student.branch).trim()),
    student.currentYear !== undefined && student.currentYear !== null && Number(student.currentYear) >= 1,
    student.cgpa !== undefined && student.cgpa !== null && Number(student.cgpa) > 0,
    student.backlogCount !== undefined && student.backlogCount !== null && Number(student.backlogCount) >= 0,
    student.graduationYear !== undefined && student.graduationYear !== null && Number(student.graduationYear) >= 2020,
    Array.isArray(student.skills) && student.skills.length > 0,
  ];
  const completedCount = requiredFields.filter(Boolean).length;
  return Math.round((completedCount / requiredFields.length) * 100);
}

module.exports = {
  VALID_BRANCHES,
  VALID_JOB_TYPES,
  VALID_DRIVE_STATUSES,
  VALID_APPLICATION_STATUSES,
  ALLOWED_APPLICATION_TRANSITIONS,
  isValidEmail,
  validatePhone,
  validateCgpa,
  validateBacklogCount,
  validateNonNegativeNumber,
  isDeadlinePassed,
  validateApplicationTransition,
  calculateStudentProfileCompletion,
};
