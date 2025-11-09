// backend/routes/companyRoutes.js
const express = require('express');
const { db } = require('../config/firebase');
const { requireCompany } = require('../middleware/auth');
const { 
  postJob, 
  getJobs, 
  getQualifiedApplicants,
  updateJob,
  closeJob,
  getJobApplicationStats,
  getCompanyDashboard,
  updateCompanyProfile
} = require('../controllers/companyController');

const router = express.Router();

// Apply company middleware to all routes
router.use(requireCompany);

// Job management
router.post('/jobs', postJob);
router.get('/jobs', getJobs);
router.patch('/jobs/:jobId', updateJob);
router.patch('/jobs/:jobId/close', closeJob);

// Applicant management
router.get('/jobs/:jobId/applicants', getQualifiedApplicants);

// Statistics and dashboard
router.get('/stats/applications', getJobApplicationStats);
router.get('/dashboard', getCompanyDashboard);

// Profile management
router.put('/profile', updateCompanyProfile);

// Get company profile
router.get('/profile', async (req, res) => {
  try {
    const { uid } = req.user;

    const [userDoc, companyDoc] = await Promise.all([
      db.collection('users').doc(uid).get(),
      db.collection('companies').doc(uid).get()
    ]);

    if (!userDoc.exists) {
      return res.status(404).json({ error: 'Company not found' });
    }

    const profileData = {
      ...userDoc.data(),
      ...(companyDoc.exists ? companyDoc.data() : {})
    };

    res.json({
      success: true,
      data: { profile: profileData },
      message: 'Company profile retrieved successfully'
    });
  } catch (error) {
    console.error('Get company profile error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;