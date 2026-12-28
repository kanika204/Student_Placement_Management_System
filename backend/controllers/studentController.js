const mongoose = require('mongoose');
const Student = require('../models/Student');
const User = require('../models/User');
const Company = require('../models/Company');
const Application = require('../models/Application');
const {
  VALID_BRANCHES,
  validatePhone,
  validateCgpa,
  validateBacklogCount,
  calculateStudentProfileCompletion,
} = require('../utils/validators');

function parseSkillsInput(skills) {
  if (Array.isArray(skills)) {
    return skills.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof skills === 'string') {
    return skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function validateStudentProfilePayload(body) {
  const errors = [];
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  const address = typeof body.address === 'string' ? body.address.trim() : '';
  const collegeName = typeof body.collegeName === 'string' ? body.collegeName.trim() : '';
  const course = typeof body.course === 'string' ? body.course.trim() : '';
  const branch = typeof body.branch === 'string' ? body.branch.trim().toUpperCase() : '';

  if (!fullName) errors.push('Full name is required.');
  if (!address) errors.push('Address is required.');
  if (!collegeName) errors.push('College name is required.');
  if (!course) errors.push('Course is required.');

  if (!branch) {
    errors.push('Branch is required.');
  } else if (!VALID_BRANCHES.includes(branch)) {
    errors.push(`Branch must be one of: ${VALID_BRANCHES.join(', ')}.`);
  }

  const phoneCheck = validatePhone(body.phone);
  if (!phoneCheck.valid) errors.push(phoneCheck.message);

  const cgpaCheck = validateCgpa(body.cgpa);
  if (!cgpaCheck.valid) errors.push(cgpaCheck.message);

  const backlogCheck = validateBacklogCount(body.backlogCount);
  if (!backlogCheck.valid) errors.push(backlogCheck.message);

  const currentYear = Number(body.currentYear);
  if (!Number.isInteger(currentYear) || currentYear < 1 || currentYear > 5) {
    errors.push('Current year must be an integer between 1 and 5.');
  }

  const graduationYear = Number(body.graduationYear);
  if (!Number.isInteger(graduationYear) || graduationYear < 2020 || graduationYear > 2035) {
    errors.push('Graduation year must be a valid year between 2020 and 2035.');
  }

  const skills = parseSkillsInput(body.skills);
  if (skills.length === 0) {
    errors.push('Please enter at least one skill.');
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      fullName,
      phone: phoneCheck.valid ? phoneCheck.value : '',
      address,
      collegeName,
      course,
      branch,
      currentYear,
      cgpa: cgpaCheck.valid ? cgpaCheck.value : 0,
      backlogCount: backlogCheck.valid ? backlogCheck.value : 0,
      graduationYear,
      skills,
    },
  };
}

async function getMyProfile(req, res, next) {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found.',
      });
    }
    const profileObj = student.toJSON();
    profileObj.profileCompletion = calculateStudentProfileCompletion(profileObj);

    return res.status(200).json({
      success: true,
      student: profileObj,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateMyProfile(req, res, next) {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found.',
      });
    }

    const validation = validateStudentProfilePayload(req.body || {});
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    Object.assign(student, validation.data);
    await student.save();

    if (req.user.name !== validation.data.fullName) {
      await User.findByIdAndUpdate(req.user._id, { name: validation.data.fullName });
    }

    return res.status(200).json({
      success: true,
      message: 'Student profile updated successfully.',
      student: student.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function getAllStudents(req, res, next) {
  try {
    const filter = {};
    if (req.query.branch) {
      filter.branch = String(req.query.branch).toUpperCase().trim();
    }
    if (req.query.search) {
      const q = String(req.query.search).trim();
      filter.$or = [
        { fullName: { $regex: q, $options: 'i' } },
        { rollNumber: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ];
    }

    const students = await Student.find(filter)
      .populate('userId', 'isActive role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: students.length,
      students: students.map((s) => s.toJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

async function getStudentById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid student ID.' });
    }

    const student = await Student.findById(id).populate('userId', 'isActive role');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const ownerUserId = student.userId && student.userId._id ? student.userId._id : student.userId;
    if (req.user.role === 'student' && ownerUserId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You cannot view another student’s profile.',
      });
    }

    if (req.user.role === 'company') {
      const company = await Company.findOne({ userId: req.user._id });
      const hasApplied = company
        ? await Application.exists({ studentId: student._id, companyId: company._id })
        : false;
      if (!hasApplied) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only view profiles of students who applied to your drives.',
        });
      }
    }

    return res.status(200).json({
      success: true,
      student: student.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateStudentById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid student ID.' });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    if (req.user.role === 'student' && student.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You cannot modify another student’s profile.',
      });
    }

    if (req.user.role === 'company') {
      return res.status(403).json({
        success: false,
        message: 'Companies are not allowed to modify student academic records.',
      });
    }

    const validation = validateStudentProfilePayload(req.body || {});
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    Object.assign(student, validation.data);
    await student.save();

    return res.status(200).json({
      success: true,
      message: 'Student record updated successfully.',
      student: student.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function toggleStudentAccess(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid student ID.' });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const { isActive } = req.body || {};
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isActive boolean value is required.' });
    }

    await User.findByIdAndUpdate(student.userId, { isActive });
    const updated = await Student.findById(id).populate('userId', 'isActive role');

    return res.status(200).json({
      success: true,
      message: `Student account ${isActive ? 'activated' : 'deactivated'} successfully.`,
      student: updated.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMyProfile,
  updateMyProfile,
  getAllStudents,
  getStudentById,
  updateStudentById,
  toggleStudentAccess,
};
