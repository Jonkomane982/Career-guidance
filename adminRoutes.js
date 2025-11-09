// backend/routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const { verifyFirebaseToken, requireAdmin } = require('../middleware/auth');
const { 
  getUsers, 
  getPendingApprovals,
  approveUser, 
  disapproveUser,
  suspendUser, 
  deleteUser,
  getInstitutionsAndCompanies,
  getSystemStats,
  warnUser,
  getUserWarnings
} = require('../controllers/adminController');

// Apply admin middleware to all routes
router.use(verifyFirebaseToken);
router.use(requireAdmin);

// User management
router.get('/users', getUsers);
router.get('/pending-approvals', getPendingApprovals);
router.patch('/users/:userId/approve', approveUser);
router.patch('/users/:userId/disapprove', disapproveUser);
router.patch('/users/:userId/suspend', suspendUser);
router.delete('/users/:userId', deleteUser);

// Warning system
router.post('/users/:userId/warn', warnUser);
router.get('/users/:userId/warnings', getUserWarnings);

// View institutions and companies
router.get('/institutions-companies', getInstitutionsAndCompanies);

// System stats
router.get('/stats', getSystemStats);

module.exports = router;