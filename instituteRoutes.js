// backend/routes/instituteRoutes.js
const express = require('express');
const { db } = require('../config/firebase');
const { requireInstitute } = require('../middleware/auth');
const { 
  addCourse, 
  getCourses, 
  updateCourse, 
  deleteCourse, 
  getApplications, 
  updateApplicationStatus,
  getApplicationStats,
  getInstituteDashboard,
  updateInstituteProfile
} = require('../controllers/instituteController');

const router = express.Router();

// Apply institute middleware to all routes
router.use(requireInstitute);

// Course management
router.post('/courses', addCourse);
router.get('/courses', getCourses);
router.patch('/courses/:id', updateCourse);
router.delete('/courses/:id', deleteCourse);

// Application management
router.get('/applications', getApplications);
router.patch('/applications/:applicationId', updateApplicationStatus);

// Statistics and dashboard
router.get('/stats/applications', getApplicationStats);
router.get('/dashboard', getInstituteDashboard);

// Profile management
router.put('/profile', updateInstituteProfile);

// Get institute profile
router.get('/profile', async (req, res) => {
  try {
    const { uid } = req.user;

    const [userDoc, institutionDoc] = await Promise.all([
      db.collection('users').doc(uid).get(),
      db.collection('institutions').doc(uid).get()
    ]);

    if (!userDoc.exists) {
      return res.status(404).json({ error: 'Institute not found' });
    }

    const profileData = {
      ...userDoc.data(),
      ...(institutionDoc.exists ? institutionDoc.data() : {})
    };

    res.json({
      success: true,
      data: { profile: profileData },
      message: 'Institute profile retrieved successfully'
    });
  } catch (error) {
    console.error('Get institute profile error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;