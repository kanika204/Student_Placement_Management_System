const express = require('express');
const {
  submitApplication,
  getMyApplications,
  getAllApplications,
  updateApplicationStatus,
  withdrawApplication,
} = require('../controllers/applicationController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);

router.post('/', requireRole('student'), submitApplication);
router.get('/my', requireRole('student'), getMyApplications);
router.get('/', requireRole('admin'), getAllApplications);
router.put('/:id/status', requireRole('company', 'admin'), updateApplicationStatus);
router.put('/:id/withdraw', requireRole('student'), withdrawApplication);

module.exports = router;
