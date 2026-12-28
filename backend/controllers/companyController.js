const mongoose = require('mongoose');
const Company = require('../models/Company');
const User = require('../models/User');
const { validatePhone } = require('../utils/validators');

function validateCompanyProfilePayload(body) {
  const errors = [];
  const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : '';
  const hrName = typeof body.hrName === 'string' ? body.hrName.trim() : '';
  const industry = typeof body.industry === 'string' ? body.industry.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const website = typeof body.website === 'string' ? body.website.trim() : '';
  const location = typeof body.location === 'string' ? body.location.trim() : '';

  if (!companyName) errors.push('Company name is required.');
  if (!hrName) errors.push('HR / Recruiter name is required.');
  if (!industry) errors.push('Industry is required.');
  if (!location) errors.push('Location is required.');

  const phoneCheck = validatePhone(body.contactNumber);
  if (!phoneCheck.valid) errors.push(phoneCheck.message);

  if (website && !/^https?:\/\/.+/i.test(website)) {
    errors.push('Website URL must start with http:// or https://.');
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      companyName,
      hrName,
      contactNumber: phoneCheck.valid ? phoneCheck.value : '',
      industry,
      description,
      website,
      location,
    },
  };
}

async function getMyCompanyProfile(req, res, next) {
  try {
    const company = await Company.findOne({ userId: req.user._id });
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company profile not found.',
      });
    }
    return res.status(200).json({
      success: true,
      company: company.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateMyCompanyProfile(req, res, next) {
  try {
    const company = await Company.findOne({ userId: req.user._id });
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company profile not found.',
      });
    }

    const validation = validateCompanyProfilePayload(req.body || {});
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    Object.assign(company, validation.data);
    await company.save();

    if (req.user.name !== validation.data.companyName) {
      await User.findByIdAndUpdate(req.user._id, { name: validation.data.companyName });
    }

    return res.status(200).json({
      success: true,
      message: 'Company profile updated successfully.',
      company: company.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function getAllCompanies(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) {
      filter.accountStatus = req.query.status;
    }
    if (req.query.search) {
      const q = String(req.query.search).trim();
      filter.$or = [
        { companyName: { $regex: q, $options: 'i' } },
        { industry: { $regex: q, $options: 'i' } },
        { companyEmail: { $regex: q, $options: 'i' } },
      ];
    }

    const companies = await Company.find(filter)
      .populate('userId', 'isActive role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: companies.length,
      companies: companies.map((c) => c.toJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateCompanyStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid company ID.' });
    }

    const { accountStatus } = req.body || {};
    if (!['Active', 'Inactive'].includes(accountStatus)) {
      return res.status(400).json({
        success: false,
        message: "Account status must be 'Active' or 'Inactive'.",
      });
    }

    const company = await Company.findById(id);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found.' });
    }

    company.accountStatus = accountStatus;
    await company.save();

    await User.findByIdAndUpdate(company.userId, {
      isActive: accountStatus === 'Active',
    });

    const updated = await Company.findById(id).populate('userId', 'isActive role');

    return res.status(200).json({
      success: true,
      message: `Company account status updated to ${accountStatus}.`,
      company: updated.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMyCompanyProfile,
  updateMyCompanyProfile,
  getAllCompanies,
  updateCompanyStatus,
};
