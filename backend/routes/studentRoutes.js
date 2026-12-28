const express = require('express');
const {
  getMyProfile,
  updateMyProfile,
  getAllStudents,
  getStudentById,
  updateStudentById,
  toggleStudentAccess,
} = require('../controllers/studentController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);

router.get('/profile', requireRole('student'), getMyProfile);
router.put('/profile', requireRole('student'), updateMyProfile);

router.get('/', requireRole('admin'), getAllStudents);
router.get('/:id', requireRole('admin', 'student', 'company'), getStudentById);
router.put('/:id', requireRole('admin', 'student', 'company'), updateStudentById);
router.put('/:id/status', requireRole('admin'), toggleStudentAccess);

module.exports = router;
