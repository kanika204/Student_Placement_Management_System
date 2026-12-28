const express = require('express');
const {
  getMyCompanyProfile,
  updateMyCompanyProfile,
  getAllCompanies,
  updateCompanyStatus,
} = require('../controllers/companyController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);

router.get('/profile', requireRole('company'), getMyCompanyProfile);
router.put('/profile', requireRole('company'), updateMyCompanyProfile);

router.get('/', requireRole('admin'), getAllCompanies);
router.put('/:id/status', requireRole('admin'), updateCompanyStatus);

module.exports = router;
