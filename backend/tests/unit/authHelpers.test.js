const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  validateLoginCredentials,
  hashPassword,
  verifyPassword,
} = require('../../utils/authHelpers');

describe('Auth Helpers - Unit Tests', () => {
  it('accepts valid login credentials and normalizes email', () => {
    const result = validateLoginCredentials({
      email: '  Student1@College.EDU ',
      password: 'Password@123',
    });
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
    assert.equal(result.normalizedEmail, 'student1@college.edu');
  });

  it('rejects empty email and password', () => {
    const result = validateLoginCredentials({ email: '', password: '' });
    assert.equal(result.valid, false);
    assert.ok(result.errors.includes('Email is required.'));
    assert.ok(result.errors.includes('Password is required.'));
  });

  it('rejects invalid email format', () => {
    const result = validateLoginCredentials({
      email: 'not-an-email',
      password: 'Password@123',
    });
    assert.equal(result.valid, false);
    assert.ok(result.errors.includes('Please enter a valid email address.'));
  });

  it('hashes and verifies passwords with bcryptjs', async () => {
    const hash = await hashPassword('Secret@123');
    assert.notEqual(hash, 'Secret@123');
    assert.equal(await verifyPassword('Secret@123', hash), true);
    assert.equal(await verifyPassword('WrongPassword', hash), false);
  });
});
