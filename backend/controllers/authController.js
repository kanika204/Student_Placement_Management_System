const User = require('../models/User');
const { validateLoginCredentials, verifyPassword } = require('../utils/authHelpers');

async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const validation = validateLoginCredentials({ email, password });

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const user = await User.findOne({ email: validation.normalizedEmail });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const passwordMatches = await verifyPassword(password, user.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is currently deactivated. Please contact the administrator.',
      });
    }

    req.session.regenerate((regenErr) => {
      if (regenErr) {
        return next(regenErr);
      }
      req.session.userId = user._id.toString();
      req.session.role = user.role;

      req.session.save((saveErr) => {
        if (saveErr) {
          return next(saveErr);
        }
        return res.status(200).json({
          success: true,
          message: 'Login successful.',
          user: {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            role: user.role,
            isActive: user.isActive,
          },
        });
      });
    });
  } catch (err) {
    return next(err);
  }
}

function logout(req, res, next) {
  if (!req.session) {
    res.clearCookie('spms.sid');
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  }

  req.session.destroy((err) => {
    if (err) {
      return next(err);
    }
    res.clearCookie('spms.sid');
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  });
}

async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: {
      id: req.user._id.toString(),
      email: req.user.email,
      name: req.user.name,
      role: req.user.role,
      isActive: req.user.isActive,
    },
  });
}

module.exports = {
  login,
  logout,
  getMe,
};
