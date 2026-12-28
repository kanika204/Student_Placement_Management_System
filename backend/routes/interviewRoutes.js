const express = require('express');
const {
  createInterview,
  getMyInterviews,
  getAllInterviews,
  updateInterview,
} = require('../controllers/interviewController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);

router.post('/', requireRole('company', 'admin'), createInterview);
router.get('/my', requireRole('student'), getMyInterviews);
router.get('/', requireRole('company', 'admin'), getAllInterviews);
router.put('/:id', requireRole('company', 'admin'), updateInterview);

module.exports = router;
