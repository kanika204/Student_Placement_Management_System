const mongoose = require('mongoose');
const Interview = require('../models/Interview');
const Application = require('../models/Application');
const Student = require('../models/Student');
const Company = require('../models/Company');
const { notifyUser } = require('../utils/notificationHelper');

const VALID_INTERVIEW_MODES = ['Online', 'Offline'];
const VALID_INTERVIEW_STATUSES = ['Scheduled', 'Completed', 'Passed', 'Failed', 'Cancelled'];

function validateInterviewPayload(body, { isCreate = true } = {}) {
  const errors = [];

  if (isCreate && (!body.applicationId || !mongoose.Types.ObjectId.isValid(body.applicationId))) {
    errors.push('A valid applicationId is required.');
  }

  const interviewRound =
    typeof body.interviewRound === 'string' ? body.interviewRound.trim() : '';
  const interviewTime =
    typeof body.interviewTime === 'string' ? body.interviewTime.trim() : '';
  const interviewMode =
    typeof body.interviewMode === 'string' ? body.interviewMode.trim() : '';
  const locationOrLink =
    typeof body.locationOrLink === 'string' ? body.locationOrLink.trim() : '';

  if (!interviewRound) errors.push('Interview round is required.');
  if (!interviewTime) errors.push('Interview time is required.');
  if (!VALID_INTERVIEW_MODES.includes(interviewMode)) {
    errors.push(`Interview mode must be one of: ${VALID_INTERVIEW_MODES.join(', ')}.`);
  }
  if (!locationOrLink) errors.push('Interview location or meeting details are required.');

  let interviewDate = null;
  if (!body.interviewDate) {
    errors.push('Interview date is required.');
  } else {
    const parsed = new Date(body.interviewDate);
    if (Number.isNaN(parsed.getTime())) {
      errors.push('Interview date must be valid.');
    } else {
      interviewDate = parsed;
    }
  }

  let interviewStatus = body.interviewStatus || 'Scheduled';
  if (!VALID_INTERVIEW_STATUSES.includes(interviewStatus)) {
    errors.push(`Interview status must be one of: ${VALID_INTERVIEW_STATUSES.join(', ')}.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      interviewRound,
      interviewDate,
      interviewTime,
      interviewMode,
      locationOrLink,
      interviewStatus,
      remarks: typeof body.remarks === 'string' ? body.remarks.trim() : '',
    },
  };
}

async function createInterview(req, res, next) {
  try {
    const validation = validateInterviewPayload(req.body || {}, { isCreate: true });
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const application = await Application.findById(req.body.applicationId)
      .populate('studentId', 'userId fullName')
      .populate('driveId', 'jobTitle')
      .populate('companyId', 'companyName');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    if (req.user.role === 'company') {
      const company = await Company.findOne({ userId: req.user._id });
      const appCompanyId =
        application.companyId && application.companyId._id
          ? application.companyId._id
          : application.companyId;
      if (!company || appCompanyId.toString() !== company._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You cannot schedule interviews for another company’s drive.',
        });
      }
    }

    if (application.status !== 'Shortlisted') {
      return res.status(400).json({
        success: false,
        message: 'Interviews can only be scheduled for shortlisted applicants.',
      });
    }

    const interview = await Interview.create({
      applicationId: application._id,
      studentId: application.studentId._id || application.studentId,
      driveId: application.driveId._id || application.driveId,
      companyId: application.companyId._id || application.companyId,
      ...validation.data,
    });

    if (application.studentId && application.studentId.userId) {
      await notifyUser({
        userId: application.studentId.userId,
        title: 'Interview Scheduled',
        message: `${application.companyId.companyName} scheduled ${validation.data.interviewRound} for ${application.driveId.jobTitle} on ${new Date(validation.data.interviewDate).toLocaleDateString()} at ${validation.data.interviewTime} (${validation.data.interviewMode}).`,
        type: 'interview',
        relatedId: interview._id,
      });
    }

    const populated = await Interview.findById(interview._id)
      .populate('studentId', 'fullName rollNumber email branch cgpa')
      .populate('driveId', 'jobTitle jobType')
      .populate('companyId', 'companyName')
      .populate('applicationId', 'status');

    return res.status(201).json({
      success: true,
      message: 'Interview scheduled successfully.',
      interview: populated.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function getMyInterviews(req, res, next) {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    const interviews = await Interview.find({ studentId: student._id })
      .populate('driveId', 'jobTitle jobType jobLocation')
      .populate('companyId', 'companyName location')
      .populate('applicationId', 'status')
      .sort({ interviewDate: 1 });

    return res.status(200).json({
      success: true,
      count: interviews.length,
      interviews: interviews.map((i) => i.toJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

async function getAllInterviews(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === 'company') {
      const company = await Company.findOne({ userId: req.user._id });
      if (!company) {
        return res.status(404).json({ success: false, message: 'Company profile not found.' });
      }
      filter.companyId = company._id;
    } else if (req.user.role === 'admin') {
      if (req.query.companyId && mongoose.Types.ObjectId.isValid(req.query.companyId)) {
        filter.companyId = req.query.companyId;
      }
      if (req.query.driveId && mongoose.Types.ObjectId.isValid(req.query.driveId)) {
        filter.driveId = req.query.driveId;
      }
    }

    if (req.query.interviewStatus && VALID_INTERVIEW_STATUSES.includes(req.query.interviewStatus)) {
      filter.interviewStatus = req.query.interviewStatus;
    }

    const interviews = await Interview.find(filter)
      .populate('studentId', 'fullName rollNumber email branch cgpa')
      .populate('driveId', 'jobTitle jobType')
      .populate('companyId', 'companyName')
      .populate('applicationId', 'status')
      .sort({ interviewDate: 1 });

    return res.status(200).json({
      success: true,
      count: interviews.length,
      interviews: interviews.map((i) => i.toJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateInterview(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid interview ID.' });
    }

    const interview = await Interview.findById(id)
      .populate('studentId', 'userId fullName')
      .populate('driveId', 'jobTitle')
      .populate('companyId', 'companyName');

    if (!interview) {
      return res.status(404).json({ success: false, message: 'Interview record not found.' });
    }

    if (req.user.role === 'company') {
      const company = await Company.findOne({ userId: req.user._id });
      const intCompanyId =
        interview.companyId && interview.companyId._id
          ? interview.companyId._id
          : interview.companyId;
      if (!company || intCompanyId.toString() !== company._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You cannot modify interviews belonging to another company.',
        });
      }
    }

    const validation = validateInterviewPayload(
      {
        interviewRound: req.body.interviewRound ?? interview.interviewRound,
        interviewDate: req.body.interviewDate ?? interview.interviewDate,
        interviewTime: req.body.interviewTime ?? interview.interviewTime,
        interviewMode: req.body.interviewMode ?? interview.interviewMode,
        locationOrLink: req.body.locationOrLink ?? interview.locationOrLink,
        interviewStatus: req.body.interviewStatus ?? interview.interviewStatus,
        remarks: req.body.remarks ?? interview.remarks,
      },
      { isCreate: false }
    );

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const previousStatus = interview.interviewStatus;
    Object.assign(interview, validation.data);
    await interview.save();

    if (interview.studentId && interview.studentId.userId) {
      const statusChanged = previousStatus !== validation.data.interviewStatus;
      await notifyUser({
        userId: interview.studentId.userId,
        title: statusChanged ? 'Interview Result Updated' : 'Interview Details Updated',
        message: `${interview.companyId.companyName} (${interview.driveId.jobTitle}) updated ${interview.interviewRound}: status is ${interview.interviewStatus}.`,
        type: statusChanged ? 'result' : 'interview',
        relatedId: interview._id,
      });
    }

    const populated = await Interview.findById(interview._id)
      .populate('studentId', 'fullName rollNumber email branch cgpa')
      .populate('driveId', 'jobTitle jobType')
      .populate('companyId', 'companyName')
      .populate('applicationId', 'status');

    return res.status(200).json({
      success: true,
      message: 'Interview updated successfully.',
      interview: populated.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createInterview,
  getMyInterviews,
  getAllInterviews,
  updateInterview,
};
