const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { checkStudentEligibility } = require('../../utils/eligibility');

function makeCompleteStudent(overrides = {}) {
  return {
    fullName: 'Aarav Sharma',
    email: 'aarav@college.edu',
    phone: '9876543210',
    address: '12 College Road, Pune',
    rollNumber: 'BT23CSE001',
    collegeName: 'National Institute of Technology',
    course: 'B.Tech',
    branch: 'CSE',
    currentYear: 4,
    cgpa: 8.2,
    backlogCount: 0,
    graduationYear: 2027,
    skills: ['JavaScript', 'Node.js', 'React'],
    ...overrides,
  };
}

function makePublishedDrive(overrides = {}) {
  return {
    jobTitle: 'Software Engineer',
    eligibleBranches: ['CSE', 'IT'],
    minCgpa: 7.0,
    maxBacklogs: 0,
    applicationDeadline: new Date('2027-06-30T23:59:59Z'),
    driveStatus: 'Published',
    ...overrides,
  };
}

describe('Eligibility Engine - Unit Tests', () => {
  const fixedNow = new Date('2026-12-15T10:00:00Z');

  it('marks a qualified student as Eligible', () => {
    const result = checkStudentEligibility(makeCompleteStudent(), makePublishedDrive(), fixedNow);
    assert.equal(result.eligible, true);
    assert.equal(result.status, 'Eligible');
    assert.deepEqual(result.reasons, []);
  });

  it('supports ALL eligible branches', () => {
    const result = checkStudentEligibility(
      makeCompleteStudent({ branch: 'ME' }),
      makePublishedDrive({ eligibleBranches: ['ALL'] }),
      fixedNow
    );
    assert.equal(result.eligible, true);
  });

  it('rejects student whose CGPA is below minimum with clear reason', () => {
    const result = checkStudentEligibility(
      makeCompleteStudent({ cgpa: 6.5 }),
      makePublishedDrive({ minCgpa: 7.0 }),
      fixedNow
    );
    assert.equal(result.eligible, false);
    assert.equal(result.status, 'Not Eligible');
    assert.ok(result.reasons.some((r) => r.includes('Minimum required CGPA is 7') && r.includes('6.5')));
  });

  it('rejects student from ineligible branch', () => {
    const result = checkStudentEligibility(
      makeCompleteStudent({ branch: 'ME' }),
      makePublishedDrive({ eligibleBranches: ['CSE', 'IT'] }),
      fixedNow
    );
    assert.equal(result.eligible, false);
    assert.ok(result.reasons.some((r) => r.includes('ME') && r.includes('CSE, IT')));
  });

  it('rejects student exceeding maximum allowed backlogs', () => {
    const result = checkStudentEligibility(
      makeCompleteStudent({ backlogCount: 2 }),
      makePublishedDrive({ maxBacklogs: 1 }),
      fixedNow
    );
    assert.equal(result.eligible, false);
    assert.ok(result.reasons.some((r) => r.includes('Maximum allowed backlogs is 1')));
  });

  it('rejects student with incomplete profile', () => {
    const result = checkStudentEligibility(
      makeCompleteStudent({ phone: '', skills: [] }),
      makePublishedDrive(),
      fixedNow
    );
    assert.equal(result.eligible, false);
    assert.ok(result.reasons.some((r) => r.includes('incomplete')));
  });

  it('rejects expired deadline and closed/draft drives', () => {
    const expiredResult = checkStudentEligibility(
      makeCompleteStudent(),
      makePublishedDrive({ applicationDeadline: new Date('2026-12-01T00:00:00Z') }),
      fixedNow
    );
    assert.equal(expiredResult.eligible, false);
    assert.ok(expiredResult.reasons.some((r) => r.includes('deadline has passed')));

    const closedResult = checkStudentEligibility(
      makeCompleteStudent(),
      makePublishedDrive({ driveStatus: 'Closed' }),
      fixedNow
    );
    assert.equal(closedResult.eligible, false);
    assert.ok(closedResult.reasons.some((r) => r.includes('closed')));
  });
});
