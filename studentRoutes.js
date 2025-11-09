const express = require('express');
const { db } = require('../config/firebase');
const { requireStudent, checkApplicationLimit, checkStudentAdmissionStatus } = require('../middleware/auth');
const { 
  applyForCourse, 
  getApplications, 
  uploadTranscript, 
  getJobs,
  acceptAdmission,
  getDashboardData
} = require('../controllers/studentController');

const router = express.Router();

// Apply student middleware to all routes
router.use(requireStudent);

// Student applications
router.post('/applications', 
  checkStudentAdmissionStatus,
  checkApplicationLimit,
  applyForCourse
);

router.get('/applications', getApplications);

// Student transcript
router.post('/transcript', uploadTranscript);

// Jobs
router.get('/jobs', getJobs);

// Admission management
router.post('/admissions/accept', acceptAdmission);

// Dashboard data
router.get('/dashboard', getDashboardData);

// Student profile management
router.post('/create-profile', async (req, res) => {
  try {
    const studentData = req.body;
    await db.collection('students').doc(studentData.uid).set(studentData);
    res.json({ success: true, message: 'Student profile created' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/profile/:id', async (req, res) => {
  try {
    const doc = await db.collection('students').doc(req.params.id).get();
    res.json({ exists: doc.exists, data: doc.exists ? doc.data() : null });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/profile/:id', async (req, res) => {
  try {
    await db.collection('students').doc(req.params.id).update({
      ...req.body,
      updatedAt: new Date().toISOString()
    });
    res.json({ success: true, message: 'Student profile updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;