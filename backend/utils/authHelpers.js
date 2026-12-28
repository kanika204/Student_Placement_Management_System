const bcrypt = require('bcryptjs');
const { isValidEmail } = require('./validators');

function validateLoginCredentials({ email, password } = {}) {
  const errors = [];
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!normalizedEmail) {
    errors.push('Email is required.');
  } else if (!isValidEmail(normalizedEmail)) {
    errors.push('Please enter a valid email address.');
  }

  if (typeof password !== 'string' || !password.trim()) {
    errors.push('Password is required.');
  }

  return {
    valid: errors.length === 0,
    errors,
    normalizedEmail,
  };
}

async function hashPassword(plainPassword) {
  if (typeof plainPassword !== 'string' || plainPassword.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }
  return bcrypt.hash(plainPassword, 10);
}

async function verifyPassword(plainPassword, passwordHash) {
  if (typeof plainPassword !== 'string' || typeof passwordHash !== 'string' || !passwordHash) {
    return false;
  }
  return bcrypt.compare(plainPassword, passwordHash);
}

module.exports = {
  validateLoginCredentials,
  hashPassword,
  verifyPassword,
};
