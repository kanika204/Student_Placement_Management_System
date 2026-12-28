const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  validatePhone,
  validateCgpa,
  validateBacklogCount,
  isDeadlinePassed,
  validateApplicationTransition,
  calculateStudentProfileCompletion,
} = require('../../utils/validators');

describe('Validators & Business Rules - Unit Tests', () => {
  it('validates CGPA within 0 to 10 range', () => {
    assert.equal(validateCgpa(8.5).valid, true);
    assert.equal(validateCgpa(0).valid, true);
    assert.equal(validateCgpa(10).valid, true);
    assert.equal(validateCgpa(-0.5).valid, false);
    assert.equal(validateCgpa(10.1).valid, false);
    assert.equal(validateCgpa('abc').valid, false);
  });

  it('validates non-negative integer backlog count', () => {
    assert.equal(validateBacklogCount(0).valid, true);
    assert.equal(validateBacklogCount(2).valid, true);
    assert.equal(validateBacklogCount(-1).valid, false);
    assert.equal(validateBacklogCount(1.5).valid, false);
  });

  it('validates 10-digit phone numbers', () => {
    assert.equal(validatePhone('9876543210').valid, true);
    assert.equal(validatePhone('+91 98765-43210').valid, true);
    assert.equal(validatePhone('12345').valid, false);
    assert.equal(validatePhone('').valid, false);
  });

  it('checks deadline expiration accurately', () => {
    const now = new Date('2026-12-15T12:00:00Z');
    assert.equal(isDeadlinePassed('2026-12-10T12:00:00Z', now), true);
    assert.equal(isDeadlinePassed('2026-12-20T12:00:00Z', now), false);
  });

  it('enforces valid application status transitions', () => {
    assert.equal(validateApplicationTransition('Applied', 'Shortlisted').valid, true);
    assert.equal(validateApplicationTransition('Shortlisted', 'Selected').valid, true);
    assert.equal(validateApplicationTransition('Applied', 'Selected').valid, false);
    assert.equal(validateApplicationTransition('Selected', 'Rejected').valid, false);
    assert.equal(validateApplicationTransition('Rejected', 'Shortlisted').valid, false);
    assert.equal(validateApplicationTransition('Withdrawn', 'Applied').valid, false);
  });

  it('calculates student profile completion percentage accurately', () => {
    const fullStudent = {
      fullName: 'A',
      email: 'a@b.com',
      phone: '9876543210',
      address: 'Addr',
      rollNumber: 'R1',
      collegeName: 'Col',
      course: 'B.Tech',
      branch: 'CSE',
      currentYear: 4,
      cgpa: 8.0,
      backlogCount: 0,
      graduationYear: 2027,
      skills: ['JS'],
    };
    assert.equal(calculateStudentProfileCompletion(fullStudent), 100);

    const partialStudent = { ...fullStudent, phone: '', address: '', skills: [] };
    assert.ok(calculateStudentProfileCompletion(partialStudent) < 100);
  });
});
