const Student = require('../models/Student');
const Company = require('../models/Company');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const Notification = require('../models/Notification');
const { calculateStudentProfileCompletion } = require('../utils/validators');

async function getSummaryReport(req, res, next) {
  try {
    const [
      totalStudents,
      totalCompanies,
      activeCompanies,
      totalDrives,
      publishedDrives,
      closedDrives,
      draftDrives,
      totalApplicationsIncludingWithdrawn,
      activeApplications,
      selectedCount,
      rejectedCount,
      shortlistedCount,
      withdrawnCount,
      distinctSelectedStudents,
      totalInterviews,
    ] = await Promise.all([
      Student.countDocuments(),
      Company.countDocuments(),
      Company.countDocuments({ accountStatus: 'Active' }),
      PlacementDrive.countDocuments(),
      PlacementDrive.countDocuments({ driveStatus: 'Published' }),
      PlacementDrive.countDocuments({ driveStatus: 'Closed' }),
      PlacementDrive.countDocuments({ driveStatus: 'Draft' }),
      Application.countDocuments(),
      Application.countDocuments({ status: { $ne: 'Withdrawn' } }),
      Application.countDocuments({ status: 'Selected' }),
      Application.countDocuments({ status: 'Rejected' }),
      Application.countDocuments({ status: 'Shortlisted' }),
      Application.countDocuments({ status: 'Withdrawn' }),
      Application.distinct('studentId', { status: 'Selected' }),
      Interview.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      summary: {
        totalStudents,
        totalCompanies,
        activeCompanies,
        totalDrives,
        publishedDrives,
        closedDrives,
        draftDrives,
        totalApplications: activeApplications,
        totalApplicationsIncludingWithdrawn,
        selectedCount,
        rejectedCount,
        shortlistedCount,
        withdrawnCount,
        totalSelectedStudents: distinctSelectedStudents.length,
        totalInterviews,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getPlacementsReport(req, res, next) {
  try {
    const drives = await PlacementDrive.find()
      .populate('companyId', 'companyName industry')
      .sort({ createdAt: -1 });

    const driveStats = await Application.aggregate([
      {
        $group: {
          _id: '$driveId',
          totalApplications: {
            $sum: { $cond: [{ $ne: ['$status', 'Withdrawn'] }, 1, 0] },
          },
          shortlisted: {
            $sum: { $cond: [{ $eq: ['$status', 'Shortlisted'] }, 1, 0] },
          },
          selected: {
            $sum: { $cond: [{ $eq: ['$status', 'Selected'] }, 1, 0] },
          },
          rejected: {
            $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] },
          },
          withdrawn: {
            $sum: { $cond: [{ $eq: ['$status', 'Withdrawn'] }, 1, 0] },
          },
        },
      },
    ]);

    const statsMap = new Map(driveStats.map((s) => [s._id.toString(), s]));

    const driveWise = drives.map((d) => {
      const stat = statsMap.get(d._id.toString()) || {
        totalApplications: 0,
        shortlisted: 0,
        selected: 0,
        rejected: 0,
        withdrawn: 0,
      };
      return {
        driveId: d._id.toString(),
        jobTitle: d.jobTitle,
        companyName: d.companyId ? d.companyId.companyName : 'Unknown',
        jobType: d.jobType,
        packageOrStipend: d.packageOrStipend,
        driveStatus: d.driveStatus,
        applicationDeadline: d.applicationDeadline,
        totalApplications: stat.totalApplications,
        shortlisted: stat.shortlisted,
        selected: stat.selected,
        rejected: stat.rejected,
        withdrawn: stat.withdrawn,
      };
    });

    const selectedApplications = await Application.find({ status: 'Selected' })
      .populate('studentId', 'fullName rollNumber branch cgpa email')
      .populate('companyId', 'companyName')
      .populate('driveId', 'jobTitle jobType packageOrStipend')
      .sort({ updatedAt: -1 });

    const selectedStudents = selectedApplications.map((app) => ({
      applicationId: app._id.toString(),
      studentName: app.studentId ? app.studentId.fullName : '',
      rollNumber: app.studentId ? app.studentId.rollNumber : '',
      branch: app.studentId ? app.studentId.branch : '',
      cgpa: app.studentId ? app.studentId.cgpa : null,
      companyName: app.companyId ? app.companyId.companyName : '',
      jobTitle: app.driveId ? app.driveId.jobTitle : '',
      jobType: app.driveId ? app.driveId.jobType : '',
      packageOrStipend: app.driveId ? app.driveId.packageOrStipend : 0,
    }));

    return res.status(200).json({
      success: true,
      driveWise,
      selectedStudents,
    });
  } catch (err) {
    return next(err);
  }
}

async function getCompanyWiseReport(req, res, next) {
  try {
    const companies = await Company.find().sort({ companyName: 1 });
    const driveCounts = await PlacementDrive.aggregate([
      {
        $group: {
          _id: '$companyId',
          totalDrives: { $sum: 1 },
          publishedDrives: {
            $sum: { $cond: [{ $eq: ['$driveStatus', 'Published'] }, 1, 0] },
          },
        },
      },
    ]);

    const appCounts = await Application.aggregate([
      {
        $group: {
          _id: '$companyId',
          totalApplications: {
            $sum: { $cond: [{ $ne: ['$status', 'Withdrawn'] }, 1, 0] },
          },
          shortlisted: {
            $sum: { $cond: [{ $eq: ['$status', 'Shortlisted'] }, 1, 0] },
          },
          selected: {
            $sum: { $cond: [{ $eq: ['$status', 'Selected'] }, 1, 0] },
          },
          rejected: {
            $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] },
          },
        },
      },
    ]);

    const driveMap = new Map(driveCounts.map((d) => [d._id.toString(), d]));
    const appMap = new Map(appCounts.map((a) => [a._id.toString(), a]));

    const companyWise = companies.map((c) => {
      const d = driveMap.get(c._id.toString()) || { totalDrives: 0, publishedDrives: 0 };
      const a = appMap.get(c._id.toString()) || {
        totalApplications: 0,
        shortlisted: 0,
        selected: 0,
        rejected: 0,
      };
      return {
        companyId: c._id.toString(),
        companyName: c.companyName,
        industry: c.industry,
        accountStatus: c.accountStatus,
        totalDrives: d.totalDrives,
        publishedDrives: d.publishedDrives,
        totalApplications: a.totalApplications,
        shortlisted: a.shortlisted,
        selected: a.selected,
        rejected: a.rejected,
      };
    });

    return res.status(200).json({
      success: true,
      companyWise,
    });
  } catch (err) {
    return next(err);
  }
}

async function getStudentDashboard(req, res, next) {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    const [publishedDrives, myApplications, myInterviews, unreadNotifications] = await Promise.all([
      PlacementDrive.countDocuments({ driveStatus: 'Published' }),
      Application.find({ studentId: student._id }),
      Interview.countDocuments({ studentId: student._id, interviewStatus: 'Scheduled' }),
      Notification.countDocuments({ userId: req.user._id, isRead: false }),
    ]);

    const activeApps = myApplications.filter((a) => a.status !== 'Withdrawn');
    const shortlistedCount = activeApps.filter((a) => a.status === 'Shortlisted').length;
    const selectedCount = activeApps.filter((a) => a.status === 'Selected').length;

    return res.status(200).json({
      success: true,
      overview: {
        profileCompletion: calculateStudentProfileCompletion(student),
        publishedDrives,
        totalApplications: activeApps.length,
        shortlistedCount,
        selectedCount,
        upcomingInterviews: myInterviews,
        unreadNotifications,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getCompanyDashboard(req, res, next) {
  try {
    const company = await Company.findOne({ userId: req.user._id });
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company profile not found.' });
    }

    const [
      totalDrives,
      publishedDrives,
      totalApplications,
      shortlistedCount,
      selectedCount,
      scheduledInterviews,
    ] = await Promise.all([
      PlacementDrive.countDocuments({ companyId: company._id }),
      PlacementDrive.countDocuments({ companyId: company._id, driveStatus: 'Published' }),
      Application.countDocuments({ companyId: company._id, status: { $ne: 'Withdrawn' } }),
      Application.countDocuments({ companyId: company._id, status: 'Shortlisted' }),
      Application.countDocuments({ companyId: company._id, status: 'Selected' }),
      Interview.countDocuments({ companyId: company._id, interviewStatus: 'Scheduled' }),
    ]);

    return res.status(200).json({
      success: true,
      overview: {
        companyName: company.companyName,
        accountStatus: company.accountStatus,
        totalDrives,
        publishedDrives,
        totalApplications,
        shortlistedCount,
        selectedCount,
        scheduledInterviews,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getSummaryReport,
  getPlacementsReport,
  getCompanyWiseReport,
  getStudentDashboard,
  getCompanyDashboard,
};
