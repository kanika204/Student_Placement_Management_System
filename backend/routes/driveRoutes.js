const express = require('express');
const {
  getDrives,
  getDriveById,
  createDrive,
  updateDrive,
  updateDriveStatus,
  deleteDrive,
  checkDriveEligibility,
} = require('../controllers/driveController');
const { getDriveApplications } = require('../controllers/applicationController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);

router.get('/', getDrives);
router.post('/', requireRole('company', 'admin'), createDrive);
router.get('/:id', getDriveById);
router.put('/:id', requireRole('company', 'admin'), updateDrive);
router.put('/:id/status', requireRole('company', 'admin'), updateDriveStatus);
router.delete('/:id', requireRole('company', 'admin'), deleteDrive);
router.get('/:id/eligibility', requireRole('student'), checkDriveEligibility);
router.get('/:id/applications', requireRole('company', 'admin'), getDriveApplications);

module.exports = router;
