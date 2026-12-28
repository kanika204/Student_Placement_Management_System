const { isDeadlinePassed } = require('./validators');

function getMissingStudentProfileFields(student) {
  if (!student) return ['student profile'];
  const missing = [];

  if (!student.fullName || !String(student.fullName).trim()) missing.push('fullName');
  if (!student.email || !String(student.email).trim()) missing.push('email');
  if (!student.phone || !String(student.phone).trim()) missing.push('phone');
  if (!student.address || !String(student.address).trim()) missing.push('address');
  if (!student.rollNumber || !String(student.rollNumber).trim()) missing.push('rollNumber');
  if (!student.collegeName || !String(student.collegeName).trim()) missing.push('collegeName');
  if (!student.course || !String(student.course).trim()) missing.push('course');
  if (!student.branch || !String(student.branch).trim()) missing.push('branch');
  if (student.currentYear === undefined || student.currentYear === null || Number(student.currentYear) < 1) {
    missing.push('currentYear');
  }
  if (student.cgpa === undefined || student.cgpa === null || Number(student.cgpa) <= 0) {
    missing.push('cgpa');
  }
  if (
    student.backlogCount === undefined ||
    student.backlogCount === null ||
    Number(student.backlogCount) < 0
  ) {
    missing.push('backlogCount');
  }
  if (
    student.graduationYear === undefined ||
    student.graduationYear === null ||
    Number(student.graduationYear) < 2020
  ) {
    missing.push('graduationYear');
  }
  if (!Array.isArray(student.skills) || student.skills.length === 0) {
    missing.push('skills');
  }

  return missing;
}

/**
 * Pure, independently testable eligibility checking function.
 * Evaluates a student against a placement drive's criteria and status.
 */
function checkStudentEligibility(student, drive, now = new Date()) {
  const reasons = [];

  if (!drive) {
    return {
      eligible: false,
      status: 'Not Eligible',
      reasons: ['Placement drive not found.'],
    };
  }

  if (drive.driveStatus !== 'Published') {
    if (drive.driveStatus === 'Closed') {
      reasons.push('This placement drive is closed.');
    } else {
      reasons.push('This placement drive is not published yet.');
    }
  }

  if (isDeadlinePassed(drive.applicationDeadline, now)) {
    reasons.push('The application deadline has passed.');
  }

  const missingFields = getMissingStudentProfileFields(student);
  if (missingFields.length > 0) {
    reasons.push(
      `Your student profile is incomplete. Please complete: ${missingFields.join(', ')}.`
    );
  }

  const studentCgpa = student && student.cgpa !== undefined ? Number(student.cgpa) : 0;
  const minCgpa = Number(drive.minCgpa);
  if (Number.isNaN(studentCgpa) || studentCgpa < minCgpa) {
    reasons.push(
      `Minimum required CGPA is ${minCgpa}. Your current CGPA is ${studentCgpa}.`
    );
  }

  const eligibleBranches = Array.isArray(drive.eligibleBranches)
    ? drive.eligibleBranches.map((b) => String(b).trim().toUpperCase())
    : [];
  const studentBranch =
    student && student.branch ? String(student.branch).trim().toUpperCase() : '';

  if (!eligibleBranches.includes('ALL')) {
    if (!studentBranch || !eligibleBranches.includes(studentBranch)) {
      reasons.push(
        `Your branch (${studentBranch || 'Not Set'}) is not among the eligible branches (${eligibleBranches.join(', ')}).`
      );
    }
  }

  const studentBacklogs =
    student && student.backlogCount !== undefined ? Number(student.backlogCount) : 0;
  const maxBacklogs = Number(drive.maxBacklogs);
  if (Number.isNaN(studentBacklogs) || studentBacklogs > maxBacklogs) {
    reasons.push(
      `Maximum allowed backlogs is ${maxBacklogs}. Your current backlog count is ${studentBacklogs}.`
    );
  }

  const eligible = reasons.length === 0;
  return {
    eligible,
    status: eligible ? 'Eligible' : 'Not Eligible',
    reasons,
  };
}

module.exports = {
  getMissingStudentProfileFields,
  checkStudentEligibility,
};
