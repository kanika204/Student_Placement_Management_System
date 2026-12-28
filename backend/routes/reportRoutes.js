const express = require('express');
const {
  getSummaryReport,
  getPlacementsReport,
  getCompanyWiseReport,
  getStudentDashboard,
  getCompanyDashboard,
} = require('../controllers/reportController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);

router.get('/summary', requireRole('admin'), getSummaryReport);
router.get('/placements', requireRole('admin'), getPlacementsReport);
router.get('/company-wise', requireRole('admin'), getCompanyWiseReport);
router.get('/student-overview', requireRole('student'), getStudentDashboard);
router.get('/company-overview', requireRole('company'), getCompanyDashboard);

module.exports = router;
