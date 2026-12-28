const mongoose = require('mongoose');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const Company = require('../models/Company');
const Student = require('../models/Student');
const {
  VALID_BRANCHES,
  VALID_JOB_TYPES,
  VALID_DRIVE_STATUSES,
  validateCgpa,
  validateBacklogCount,
  validateNonNegativeNumber,
} = require('../utils/validators');
const { checkStudentEligibility } = require('../utils/eligibility');
const { notifyAllActiveStudents } = require('../utils/notificationHelper');

function parseStringArray(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function validateDrivePayload(body, { isCreate = true } = {}) {
  const errors = [];

  const jobTitle = typeof body.jobTitle === 'string' ? body.jobTitle.trim() : '';
  const jobDescription =
    typeof body.jobDescription === 'string' ? body.jobDescription.trim() : '';
  const jobLocation = typeof body.jobLocation === 'string' ? body.jobLocation.trim() : '';
  const jobType = typeof body.jobType === 'string' ? body.jobType.trim() : '';

  if (!jobTitle) errors.push('Job title is required.');
  if (!jobDescription) errors.push('Job description is required.');
  if (!jobLocation) errors.push('Job location is required.');
  if (!VALID_JOB_TYPES.includes(jobType)) {
    errors.push(`Job type must be one of: ${VALID_JOB_TYPES.join(', ')}.`);
  }

  const eligibleBranches = parseStringArray(body.eligibleBranches).map((b) => b.toUpperCase());
  const allowedBranches = [...VALID_BRANCHES, 'ALL'];
  if (eligibleBranches.length === 0) {
    errors.push('At least one eligible branch is required.');
  } else {
    const invalid = eligibleBranches.filter((b) => !allowedBranches.includes(b));
    if (invalid.length > 0) {
      errors.push(`Invalid branch value(s): ${invalid.join(', ')}.`);
    }
  }

  const cgpaCheck = validateCgpa(body.minCgpa);
  if (!cgpaCheck.valid) errors.push(`Minimum CGPA invalid: ${cgpaCheck.message}`);

  const backlogCheck = validateBacklogCount(body.maxBacklogs);
  if (!backlogCheck.valid) errors.push(`Max backlogs invalid: ${backlogCheck.message}`);

  const packageCheck = validateNonNegativeNumber(body.packageOrStipend, 'Package / Stipend');
  if (!packageCheck.valid) errors.push(packageCheck.message);

  let applicationDeadline = null;
  if (!body.applicationDeadline) {
    errors.push('Application deadline is required.');
  } else {
    const parsedDate = new Date(body.applicationDeadline);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.push('Application deadline must be a valid date.');
    } else {
      applicationDeadline = parsedDate;
    }
  }

  const requiredSkills = parseStringArray(body.requiredSkills);

  let driveStatus = body.driveStatus;
  if (isCreate && !driveStatus) {
    driveStatus = 'Draft';
  }
  if (driveStatus && !VALID_DRIVE_STATUSES.includes(driveStatus)) {
    errors.push(`Drive status must be one of: ${VALID_DRIVE_STATUSES.join(', ')}.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      jobTitle,
      jobDescription,
      jobLocation,
      jobType,
      eligibleBranches,
      minCgpa: cgpaCheck.valid ? cgpaCheck.value : 0,
      maxBacklogs: backlogCheck.valid ? backlogCheck.value : 0,
      requiredSkills,
      packageOrStipend: packageCheck.valid ? packageCheck.value : 0,
      applicationDeadline,
      ...(driveStatus ? { driveStatus } : {}),
    },
  };
}

async function getDrives(req, res, next) {
  try {
    const filter = {};

    if (req.user.role === 'student') {
      filter.driveStatus = 'Published';
    } else if (req.user.role === 'company') {
      const company = await Company.findOne({ userId: req.user._id });
      if (!company) {
        return res.status(404).json({ success: false, message: 'Company profile not found.' });
      }
      filter.companyId = company._id;
    } else if (req.user.role === 'admin') {
      if (req.query.status && VALID_DRIVE_STATUSES.includes(req.query.status)) {
        filter.driveStatus = req.query.status;
      }
      if (req.query.companyId && mongoose.Types.ObjectId.isValid(req.query.companyId)) {
        filter.companyId = req.query.companyId;
      }
    }

    if (req.query.jobType && VALID_JOB_TYPES.includes(req.query.jobType)) {
      filter.jobType = req.query.jobType;
    }
    if (req.query.search) {
      const q = String(req.query.search).trim();
      filter.$or = [
        { jobTitle: { $regex: q, $options: 'i' } },
        { jobLocation: { $regex: q, $options: 'i' } },
      ];
    }

    const drives = await PlacementDrive.find(filter)
      .populate('companyId', 'companyName industry location website hrName accountStatus')
      .sort({ createdAt: -1 });

    let student = null;
    if (req.user.role === 'student') {
      student = await Student.findOne({ userId: req.user._id });
    }

    const formattedDrives = drives.map((driveDoc) => {
      const driveObj = driveDoc.toJSON();
      if (req.user.role === 'student') {
        driveObj.eligibility = checkStudentEligibility(student, driveObj);
      }
      return driveObj;
    });

    return res.status(200).json({
      success: true,
      count: formattedDrives.length,
      drives: formattedDrives,
    });
  } catch (err) {
    return next(err);
  }
}

async function getDriveById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid placement drive ID.' });
    }

    const drive = await PlacementDrive.findById(id).populate(
      'companyId',
      'companyName industry location website hrName description accountStatus'
    );
    if (!drive) {
      return res.status(404).json({ success: false, message: 'Placement drive not found.' });
    }

    if (req.user.role === 'student' && drive.driveStatus === 'Draft') {
      return res.status(403).json({
        success: false,
        message: 'Draft placement drives are not visible to students.',
      });
    }

    if (req.user.role === 'company') {
      const company = await Company.findOne({ userId: req.user._id });
      const driveCompanyId = drive.companyId && drive.companyId._id ? drive.companyId._id : drive.companyId;
      if (!company || driveCompanyId.toString() !== company._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only view your own placement drives.',
        });
      }
    }

    const driveObj = drive.toJSON();
    if (req.user.role === 'student') {
      const student = await Student.findOne({ userId: req.user._id });
      driveObj.eligibility = checkStudentEligibility(student, driveObj);
    }

    return res.status(200).json({
      success: true,
      drive: driveObj,
    });
  } catch (err) {
    return next(err);
  }
}

async function createDrive(req, res, next) {
  try {
    let company = null;

    if (req.user.role === 'company') {
      company = await Company.findOne({ userId: req.user._id });
      if (!company) {
        return res.status(404).json({ success: false, message: 'Company profile not found.' });
      }
      if (company.accountStatus !== 'Active') {
        return res.status(403).json({
          success: false,
          message: 'Inactive company accounts cannot create placement drives.',
        });
      }
    } else if (req.user.role === 'admin') {
      const { companyId } = req.body || {};
      if (!companyId || !mongoose.Types.ObjectId.isValid(companyId)) {
        return res.status(400).json({
          success: false,
          message: 'A valid companyId is required when creating a drive as admin.',
        });
      }
      company = await Company.findById(companyId);
      if (!company) {
        return res.status(404).json({ success: false, message: 'Selected company not found.' });
      }
    }

    const validation = validateDrivePayload(req.body || {}, { isCreate: true });
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const drive = await PlacementDrive.create({
      ...validation.data,
      companyId: company._id,
      createdBy: req.user._id,
    });

    if (drive.driveStatus === 'Published') {
      await notifyAllActiveStudents({
        title: 'New Placement Drive Published',
        message: `${company.companyName} published a new ${drive.jobType} drive for ${drive.jobTitle}. Deadline: ${new Date(drive.applicationDeadline).toLocaleDateString()}.`,
        type: 'drive',
        relatedId: drive._id,
      });
    }

    const populated = await PlacementDrive.findById(drive._id).populate(
      'companyId',
      'companyName industry location website hrName'
    );

    return res.status(201).json({
      success: true,
      message: 'Placement drive created successfully.',
      drive: populated.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateDrive(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid placement drive ID.' });
    }

    const drive = await PlacementDrive.findById(id);
    if (!drive) {
      return res.status(404).json({ success: false, message: 'Placement drive not found.' });
    }

    if (req.user.role === 'company') {
      const company = await Company.findOne({ userId: req.user._id });
      if (!company || drive.companyId.toString() !== company._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You cannot modify another company’s placement drive.',
        });
      }
    }

    const validation = validateDrivePayload(req.body || {}, { isCreate: false });
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    Object.assign(drive, validation.data);
    await drive.save();

    const populated = await PlacementDrive.findById(drive._id).populate(
      'companyId',
      'companyName industry location website hrName'
    );

    return res.status(200).json({
      success: true,
      message: 'Placement drive updated successfully.',
      drive: populated.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateDriveStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid placement drive ID.' });
    }

    const { driveStatus } = req.body || {};
    if (!VALID_DRIVE_STATUSES.includes(driveStatus)) {
      return res.status(400).json({
        success: false,
        message: `Drive status must be one of: ${VALID_DRIVE_STATUSES.join(', ')}.`,
      });
    }

    const drive = await PlacementDrive.findById(id);
    if (!drive) {
      return res.status(404).json({ success: false, message: 'Placement drive not found.' });
    }

    if (req.user.role === 'company') {
      const company = await Company.findOne({ userId: req.user._id });
      if (!company || drive.companyId.toString() !== company._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You cannot change status of another company’s drive.',
        });
      }
    }

    const previousStatus = drive.driveStatus;
    drive.driveStatus = driveStatus;
    await drive.save();

    const populated = await PlacementDrive.findById(drive._id).populate(
      'companyId',
      'companyName industry location website hrName'
    );

    if (previousStatus !== 'Published' && driveStatus === 'Published') {
      await notifyAllActiveStudents({
        title: 'New Placement Drive Published',
        message: `${populated.companyId.companyName} published a new ${drive.jobType} drive for ${drive.jobTitle}. Deadline: ${new Date(drive.applicationDeadline).toLocaleDateString()}.`,
        type: 'drive',
        relatedId: drive._id,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Placement drive status updated to ${driveStatus}.`,
      drive: populated.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteDrive(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid placement drive ID.' });
    }

    const drive = await PlacementDrive.findById(id);
    if (!drive) {
      return res.status(404).json({ success: false, message: 'Placement drive not found.' });
    }

    if (req.user.role === 'company') {
      const company = await Company.findOne({ userId: req.user._id });
      if (!company || drive.companyId.toString() !== company._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You cannot delete another company’s placement drive.',
        });
      }
    }

    const existingApplications = await Application.countDocuments({ driveId: id });
    if (existingApplications > 0) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete a placement drive that already has applications. Close the drive instead.',
      });
    }

    await PlacementDrive.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Placement drive deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function checkDriveEligibility(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid placement drive ID.' });
    }

    const drive = await PlacementDrive.findById(id).populate('companyId', 'companyName');
    if (!drive) {
      return res.status(404).json({ success: false, message: 'Placement drive not found.' });
    }

    if (drive.driveStatus === 'Draft') {
      return res.status(403).json({
        success: false,
        message: 'Draft placement drives are not available to students.',
      });
    }

    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    const result = checkStudentEligibility(student, drive);

    return res.status(200).json({
      success: true,
      driveId: drive._id.toString(),
      jobTitle: drive.jobTitle,
      ...result,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDrives,
  getDriveById,
  createDrive,
  updateDrive,
  updateDriveStatus,
  deleteDrive,
  checkDriveEligibility,
};
