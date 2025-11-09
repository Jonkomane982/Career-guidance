// backend/routes/authRoutes.js
const express = require('express');
const { 
  registerUser, 
  verifyUserToken,
  sendVerificationCode,
  getUserProfile, 
  updateProfile,
  requestPasswordReset,
  getUserStats,
  verifyFirebaseToken
} = require('../controllers/authController');

const router = express.Router();

// Public routes
router.post('/send-verification', sendVerificationCode);
router.post('/register', registerUser);
router.post('/password-reset', requestPasswordReset);

// Token verification route (frontend calls this after Firebase Auth login)
router.post('/verify-token', verifyFirebaseToken, verifyUserToken);

// Protected routes
router.get('/profile', verifyFirebaseToken, getUserProfile);
router.put('/profile', verifyFirebaseToken, updateProfile);
router.get('/stats', verifyFirebaseToken, getUserStats);

module.exports = router;