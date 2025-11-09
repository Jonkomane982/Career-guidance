// backend/middleware/auth.js
const { auth, db } = require('../config/firebase');
const { body, validationResult, param } = require('express-validator');

// REAL FIREBASE TOKEN VERIFICATION ONLY
const verifyFirebaseToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    console.log('🔐 Verifying Firebase token...');

    // Verify real Firebase token
    const decodedToken = await auth.verifyIdToken(token);
    console.log('✅ Token verified for UID:', decodedToken.uid);

    // Check if user exists in either admins or users collection
    let userData = null;
    let collection = 'users';

    // First check admins collection
    const adminDoc = await db.collection('admins').doc(decodedToken.uid).get();
    if (adminDoc.exists) {
      userData = adminDoc.data();
      collection = 'admins';
      console.log('✅ User is admin');
    } else {
      // Check users collection
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();
      if (!userDoc.exists) {
        return res.status(404).json({ error: 'User not found in database' });
      }
      userData = userDoc.data();
      console.log('✅ User found in users collection');
    }

    req.user = {
      uid: decodedToken.uid,
      collection: collection,
      ...userData
    };

    console.log('✅ User authenticated:', userData.email, userData.role);
    next();
  } catch (error) {
    console.error('❌ Token verification failed:', error.message);
    
    if (error.code === 'auth/id-token-expired') {
      return res.status(401).json({ error: 'Token expired' });
    }
    if (error.code === 'auth/id-token-revoked') {
      return res.status(401).json({ error: 'Token revoked' });
    }
    
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Role requirement middleware
const requireRole = (role) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userRole = req.user.role;
    const userCollection = req.user.collection;
    
    // Allow multiple roles as array or single role as string
    const allowedRoles = Array.isArray(role) ? role : [role];
    
    // Special case: users from admins collection are always considered admins
    if (userCollection === 'admins' && allowedRoles.includes('admin')) {
      return next();
    }
    
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ 
        error: 'Insufficient permissions',
        message: `Required role: ${allowedRoles.join(' or ')}, Your role: ${userRole}`
      });
    }
    
    next();
  };
};

// Enhanced admin check
const requireAdmin = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userCollection = req.user.collection;
    const userRole = req.user.role;

    // Check if user is admin in EITHER collection
    let isAdmin = false;
    
    if (userCollection === 'admins') {
      // User is from admins collection - they're always admin
      isAdmin = true;
      console.log(`✅ Admin access granted from admins collection: ${req.user.email}`);
    } else if (userCollection === 'users' && userRole === 'admin') {
      // User is from users collection and has admin role
      isAdmin = true;
      console.log(`✅ Admin access granted from users collection: ${req.user.email}`);
    }

    if (!isAdmin) {
      console.log(`❌ Admin access denied: ${req.user.email} from ${userCollection} collection`);
      return res.status(403).json({ 
        error: 'Admin access required',
        message: 'You need administrator privileges to access this resource'
      });
    }

    console.log(`🔐 Admin middleware passed for: ${req.user.email} (${userCollection})`);
    next();
  } catch (error) {
    console.error('Admin middleware error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Check if user is active (not suspended)
const requireActiveUser = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userCollection = req.user.collection;
    const userId = req.user.uid;

    let userData;
    if (userCollection === 'admins') {
      const adminDoc = await db.collection('admins').doc(userId).get();
      if (!adminDoc.exists) {
        return res.status(404).json({ error: 'Admin user not found' });
      }
      userData = adminDoc.data();
      
      // Admins are always considered active unless suspended
      if (userData.status === 'suspended') {
        return res.status(403).json({ 
          error: 'Admin account suspended',
          message: 'Your admin account has been suspended.'
        });
      }
    } else {
      const userDoc = await db.collection('users').doc(userId).get();
      if (!userDoc.exists) {
        return res.status(404).json({ error: 'User not found' });
      }
      userData = userDoc.data();
      
      if (userData.status === 'suspended') {
        return res.status(403).json({ 
          error: 'Account suspended',
          message: 'Your account has been suspended. Please contact administrator.'
        });
      }

      // Check if institute/company is approved
      if ((userData.role === 'institute' || userData.role === 'company') && 
          userData.status !== 'approved') {
        return res.status(403).json({ 
          error: 'Account pending approval',
          message: 'Your account is pending admin approval. You cannot perform this action.'
        });
      }
    }

    next();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Check resource ownership
const requireResourceOwnership = (resourceType) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const resourceId = req.params.id || req.params.courseId || req.params.jobId || req.params.applicationId;
      
      if (!resourceId) {
        return res.status(400).json({ error: 'Resource ID is required' });
      }

      const resourceDoc = await db.collection(resourceType).doc(resourceId).get();
      
      if (!resourceDoc.exists) {
        return res.status(404).json({ error: `${resourceType} not found` });
      }

      const resource = resourceDoc.data();
      const userCollection = req.user.collection;
      
      // Admins can access any resource
      if (userCollection === 'admins') {
        return next();
      }

      // Check ownership based on resource type for regular users
      let isOwner = false;
      switch (resourceType) {
        case 'courses':
        case 'applications':
          isOwner = resource.instituteId === req.user.uid;
          break;
        case 'jobs':
          isOwner = resource.companyId === req.user.uid;
          break;
        case 'users':
          isOwner = resource.uid === req.user.uid || resource.id === req.user.uid;
          break;
        default:
          isOwner = resource.userId === req.user.uid || resource.instituteId === req.user.uid || resource.companyId === req.user.uid;
      }

      if (!isOwner) {
        return res.status(403).json({ 
          error: 'Access denied',
          message: 'You do not have permission to access this resource'
        });
      }

      next();
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };
};

// Validation middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map(err => ({
        field: err.param,
        message: err.msg,
        value: err.value
      }))
    });
  }
  next();
};

// Common validation rules
const validateRegistration = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  
  body('role')
    .isIn(['student', 'institute', 'company'])
    .withMessage('Role must be student, institute, or company'),
  
  body('name')
    .if(body('role').equals('student'))
    .notEmpty()
    .withMessage('Name is required for students')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  
  body('institutionName')
    .if(body('role').equals('institute'))
    .notEmpty()
    .withMessage('Institution name is required for institutes')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Institution name must be between 2 and 100 characters'),
  
  body('companyName')
    .if(body('role').equals('company'))
    .notEmpty()
    .withMessage('Company name is required for companies')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Company name must be between 2 and 100 characters'),
  
  handleValidationErrors
];

const validateCourse = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Course name must be between 2 and 100 characters'),
  
  body('description')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Description must be between 10 and 500 characters'),
  
  body('duration')
    .isInt({ min: 1, max: 60 })
    .withMessage('Duration must be between 1 and 60 months'),
  
  body('faculty')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Faculty must be between 2 and 50 characters'),
  
  body('seats')
    .isInt({ min: 1, max: 1000 })
    .withMessage('Seats must be between 1 and 1000'),
  
  handleValidationErrors
];

const validateJob = [
  body('title')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Job title must be between 2 and 100 characters'),
  
  body('description')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters'),
  
  body('deadline')
    .isISO8601()
    .withMessage('Deadline must be a valid date')
    .custom((value) => {
      if (new Date(value) <= new Date()) {
        throw new Error('Deadline must be in the future');
      }
      return true;
    }),
  
  handleValidationErrors
];

const validateId = [
  param('id')
    .isLength({ min: 1 })
    .withMessage('ID parameter is required'),
  
  handleValidationErrors
];

// Business logic middleware
const checkStudentAdmissionStatus = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'student') {
      return next();
    }

    const admittedApplications = await db.collection('applications')
      .where('studentId', '==', req.user.uid)
      .where('status', '==', 'admitted')
      .get();

    if (!admittedApplications.empty) {
      return res.status(400).json({ 
        error: 'Already admitted',
        message: 'You have already been admitted to an institution.'
      });
    }

    next();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const checkApplicationLimit = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'student') {
      return next();
    }

    const { courseId } = req.body;
    
    if (!courseId) {
      return next();
    }

    const courseDoc = await db.collection('courses').doc(courseId).get();
    
    if (!courseDoc.exists) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const course = courseDoc.data();
    const instituteId = course.instituteId;

    const existingApplications = await db.collection('applications')
      .where('studentId', '==', req.user.uid)
      .where('instituteId', '==', instituteId)
      .get();

    if (existingApplications.size >= 2) {
      return res.status(400).json({ 
        error: 'Application limit reached',
        message: 'You can only apply to a maximum of 2 courses per institution.'
      });
    }

    next();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Combined middleware for common use cases
const requireInstitute = [
  verifyFirebaseToken,
  requireRole('institute'),
  requireActiveUser
];

const requireCompany = [
  verifyFirebaseToken,
  requireRole('company'),
  requireActiveUser
];

const requireStudent = [
  verifyFirebaseToken,
  requireRole('student'),
  requireActiveUser
];

// Admin middleware uses the enhanced requireAdmin
const adminMiddleware = [
  verifyFirebaseToken,
  requireAdmin,
  requireActiveUser
];

module.exports = {
  // Core authentication
  verifyFirebaseToken,
  requireRole,
  requireAdmin,
  
  // Enhanced security
  requireActiveUser,
  requireResourceOwnership,
  
  // Validation
  validateRegistration,
  validateCourse,
  validateJob,
  validateId,
  handleValidationErrors,
  
  // Business logic
  checkStudentAdmissionStatus,
  checkApplicationLimit,
  
  // Combined middleware
  requireAdmin: adminMiddleware,
  requireInstitute,
  requireCompany,
  requireStudent
};