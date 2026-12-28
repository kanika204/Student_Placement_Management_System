const mongoose = require('mongoose');
const Application = require('../models/Application');
const PlacementDrive = require('../models/PlacementDrive');
const Student = require('../models/Student');
const Company = require('../models/Company');
const { checkStudentEligibility } = require('../utils/eligibility');
const { validateApplicationTransition } = require('../utils/validators');
const { notifyUser } = require('../utils/notificationHelper');

async function submitApplication(req, res, next) {
  try {
    const { driveId } = req.body || {};
    if (!driveId || !mongoose.Types.ObjectId.isValid(driveId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid placement driveId is required.',
      });
    }

    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    const drive = await PlacementDrive.findById(driveId).populate('companyId', 'companyName');
    if (!drive) {
      return res.status(404).json({ success: false, message: 'Placement drive not found.' });
    }

    const existing = await Application.findOne({
      studentId: student._id,
      driveId: drive._id,
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already applied to this placement drive.',
      });
    }

    const eligibility = checkStudentEligibility(student, drive);
    if (!eligibility.eligible) {
      return res.status(400).json({
        success: false,
        message: eligibility.reasons[0],
        reasons: eligibility.reasons,
      });
    }

    let application;
    try {
      application = await Application.create({
        studentId: student._id,
        driveId: drive._id,
        companyId: drive.companyId._id || drive.companyId,
        applicationDate: new Date(),
        status: 'Applied',
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'Duplicate application detected. You have already applied to this drive.',
        });
      }
      throw err;
    }

    const populated = await Application.findById(application._id)
      .populate('driveId', 'jobTitle jobLocation jobType packageOrStipend applicationDeadline driveStatus')
      .populate('companyId', 'companyName industry location userId');

    await notifyUser({
      userId: req.user._id,
      title: 'Application Submitted',
      message: `Your application for ${drive.jobTitle} at ${drive.companyId.companyName} has been submitted.`,
      type: 'application',
      relatedId: application._id,
    });

    if (populated.companyId && populated.companyId.userId) {
      await notifyUser({
        userId: populated.companyId.userId,
        title: 'New Applicant Received',
        message: `${student.fullName} (${student.rollNumber}) applied for ${drive.jobTitle}.`,
        type: 'application',
        relatedId: application._id,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully.',
      application: populated.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function getMyApplications(req, res, next) {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    const applications = await Application.find({ studentId: student._id })
      .populate(
        'driveId',
        'jobTitle jobLocation jobType packageOrStipend applicationDeadline driveStatus'
      )
      .populate('companyId', 'companyName industry location')
      .sort({ applicationDate: -1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications: applications.map((a) => a.toJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

async function getAllApplications(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }
    if (req.query.driveId && mongoose.Types.ObjectId.isValid(req.query.driveId)) {
      filter.driveId = req.query.driveId;
    }
    if (req.query.companyId && mongoose.Types.ObjectId.isValid(req.query.companyId)) {
      filter.companyId = req.query.companyId;
    }

    const applications = await Application.find(filter)
      .populate('studentId', 'fullName rollNumber email branch cgpa backlogCount phone')
      .populate('driveId', 'jobTitle jobType packageOrStipend driveStatus applicationDeadline')
      .populate('companyId', 'companyName industry')
      .sort({ applicationDate: -1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications: applications.map((a) => a.toJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

async function getDriveApplications(req, res, next) {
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
          message: 'Access denied. You can only view applicants for your own drives.',
        });
      }
    }

    const filter = { driveId: drive._id };
    if (req.query.activeOnly === 'true') {
      filter.status = { $ne: 'Withdrawn' };
    }

    const applications = await Application.find(filter)
      .populate(
        'studentId',
        'fullName rollNumber email phone course branch currentYear cgpa backlogCount graduationYear skills'
      )
      .populate('driveId', 'jobTitle jobType packageOrStipend driveStatus')
      .sort({ applicationDate: -1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications: applications.map((a) => a.toJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateApplicationStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid application ID.' });
    }

    const { status, remarks } = req.body || {};
    if (!status) {
      return res.status(400).json({ success: false, message: 'Target status is required.' });
    }
    if (status === 'Withdrawn') {
      return res.status(400).json({
        success: false,
        message: 'Only students can withdraw their own application.',
      });
    }

    const application = await Application.findById(id)
      .populate('studentId', 'userId fullName')
      .populate('driveId', 'jobTitle');
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    if (req.user.role === 'company') {
      const company = await Company.findOne({ userId: req.user._id });
      if (!company || application.companyId.toString() !== company._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You cannot modify applications for another company’s drive.',
        });
      }
    }

    const transition = validateApplicationTransition(application.status, status);
    if (!transition.valid) {
      return res.status(400).json({
        success: false,
        message: transition.message,
      });
    }

    application.status = status;
    if (typeof remarks === 'string') {
      application.remarks = remarks.trim();
    }
    await application.save();

    if (application.studentId && application.studentId.userId) {
      const isFinalResult = status === 'Selected' || status === 'Rejected';
      await notifyUser({
        userId: application.studentId.userId,
        title: isFinalResult ? 'Final Selection Result Published' : 'Application Status Updated',
        message: `Your application for ${application.driveId.jobTitle} has been updated to '${status}'.`,
        type: isFinalResult ? 'result' : 'application',
        relatedId: application._id,
      });
    }

    const updated = await Application.findById(application._id)
      .populate(
        'studentId',
        'fullName rollNumber email phone course branch currentYear cgpa backlogCount graduationYear skills'
      )
      .populate('driveId', 'jobTitle jobType packageOrStipend driveStatus')
      .populate('companyId', 'companyName');

    return res.status(200).json({
      success: true,
      message: `Application status updated to ${status}.`,
      application: updated.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function withdrawApplication(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid application ID.' });
    }

    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    const application = await Application.findById(id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    if (application.studentId.toString() !== student._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only withdraw your own applications.',
      });
    }

    const transition = validateApplicationTransition(application.status, 'Withdrawn');
    if (!transition.valid) {
      return res.status(400).json({
        success: false,
        message: transition.message,
      });
    }

    application.status = 'Withdrawn';
    await application.save();

    return res.status(200).json({
      success: true,
      message: 'Application withdrawn successfully.',
      application: application.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  submitApplication,
  getMyApplications,
  getAllApplications,
  getDriveApplications,
  updateApplicationStatus,
  withdrawApplication,
};
