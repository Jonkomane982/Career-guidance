// backend/server.js
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { db, auth } = require('./config/firebase');

const app = express();
const PORT = process.env.PORT || 5000;

// **ADMIN PASSWORD CONSTANT**
const ADMIN_PASSWORD = "xlxu erob upbn gcti";

// **Environment variable validation**
const requiredEnvVars = [
  'FIREBASE_PROJECT_ID',
  'FIREBASE_PRIVATE_KEY', 
  'FIREBASE_CLIENT_EMAIL'
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`❌ Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

// **COMPLETE CORS FIX - SIMPLIFIED**
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  process.env.CLIENT_URL
].filter(Boolean);

// Apply CORS middleware with ALL origins allowed in development
app.use(cors({
  origin: function (origin, callback) {
    // In development, allow all origins
    if (process.env.NODE_ENV === 'development') {
      return callback(null, true);
    }
    
    // In production, check against allowed origins
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.log('CORS blocked for origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Manual CORS headers as additional protection
app.use((req, res, next) => {
  const origin = req.headers.origin;
  
  // Set CORS headers
  res.header('Access-Control-Allow-Origin', origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  res.header('Access-Control-Allow-Credentials', 'true');
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  next();
});

// Import routes
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const instituteRoutes = require('./routes/instituteRoutes');
const studentRoutes = require('./routes/studentRoutes');
const companyRoutes = require('./routes/companyRoutes');
const publicRoutes = require('./routes/publicRoutes');
const rulesRoutes = require('./routes/rulesRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/institute', instituteRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin/rules', rulesRoutes);
app.use('/api', notificationRoutes);

// **🔐 CUSTOM TOKEN ENDPOINT FOR TESTING**
app.post('/api/create-custom-token', async (req, res) => {
  try {
    const { email } = req.body;
    
    console.log('🔐 Creating custom token for:', email);
    
    if (!email) {
      return res.status(400).json({ 
        success: false,
        error: 'Email is required to create custom token' 
      });
    }

    // Get user by email from Firebase Auth
    const userRecord = await auth.getUserByEmail(email);
    console.log('✅ User found in Firebase Auth:', userRecord.uid);
    
    // Create custom token
    const customToken = await auth.createCustomToken(userRecord.uid);
    console.log('✅ Custom token created successfully');
    
    res.json({
      success: true,
      message: 'Custom token created successfully',
      data: {
        customToken: customToken,
        uid: userRecord.uid,
        email: userRecord.email,
        tokenType: 'custom',
        expiresIn: '1 hour',
        instructions: {
          frontendUsage: 'Use signInWithCustomToken(auth, customToken) in your React app',
          testing: 'You can use this token to test authenticated endpoints',
          security: 'This is for testing only - remove in production'
        }
      }
    });
  } catch (error) {
    console.error('❌ Custom token creation failed:', error);
    
    if (error.code === 'auth/user-not-found') {
      return res.status(404).json({
        success: false,
        error: 'User not found in Firebase Authentication',
        details: 'Make sure the user exists in Firebase Auth, not just Firestore'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to create custom token',
      details: error.message
    });
  }
});

// **🔐 TEST AUTHENTICATED ENDPOINT (for token testing)**
app.get('/api/test-auth', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'No token provided',
        instructions: 'Include Authorization: Bearer <token> header'
      });
    }

    // Verify the token
    const decodedToken = await auth.verifyIdToken(token);
    
    // Get user data
    const userRecord = await auth.getUser(decodedToken.uid);
    
    res.json({
      success: true,
      message: '✅ Authentication test successful!',
      data: {
        user: {
          uid: userRecord.uid,
          email: userRecord.email,
          emailVerified: userRecord.emailVerified,
          role: 'Token is valid - user authenticated'
        },
        tokenInfo: {
          type: 'Firebase ID Token',
          issuedAt: new Date(decodedToken.iat * 1000),
          expiresAt: new Date(decodedToken.exp * 1000),
          authTime: new Date(decodedToken.auth_time * 1000)
        }
      }
    });
  } catch (error) {
    console.error('❌ Token verification failed:', error);
    
    if (error.code === 'auth/id-token-expired') {
      return res.status(401).json({
        success: false,
        error: 'Token expired',
        details: 'The provided token has expired'
      });
    }
    if (error.code === 'auth/id-token-revoked') {
      return res.status(401).json({
        success: false,
        error: 'Token revoked',
        details: 'The provided token has been revoked'
      });
    }
    
    res.status(401).json({
      success: false,
      error: 'Invalid token',
      details: error.message
    });
  }
});

// **ADMIN CREATION ENDPOINTS - REAL FIREBASE AUTH ONLY**

// Create first admin in admins collection - REAL FIREBASE AUTH
app.post('/api/create-first-admin', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // **PASSWORD VALIDATION**
    if (password !== ADMIN_PASSWORD) {
      return res.status(401).json({
        success: false,
        error: 'Invalid admin password. Please use the correct admin password.'
      });
    }

    // Validation
    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        error: 'Email, password, and name are required'
      });
    }

    // Check if any admin already exists in admins collection
    const existingAdmins = await db.collection('admins').get();

    if (!existingAdmins.empty) {
      return res.status(409).json({
        success: false,
        error: 'Admin user already exists in the system'
      });
    }

    // Check if email already exists in users collection
    const existingUser = await db.collection('users')
      .where('email', '==', email.toLowerCase().trim())
      .limit(1)
      .get();

    if (!existingUser.empty) {
      return res.status(409).json({
        success: false,
        error: 'User with this email already exists in users collection'
      });
    }

    // Create admin in Firebase Auth with REAL PASSWORD
    const userRecord = await auth.createUser({
      email: email.toLowerCase().trim(),
      password: password, // Real password set in Firebase Auth
      displayName: name,
      emailVerified: true,
      disabled: false
    });

    // Create admin ONLY in admins collection
    const adminData = {
      uid: userRecord.uid,
      email: email.toLowerCase().trim(),
      name: name.trim(),
      role: 'admin',
      status: 'approved',
      isEmailVerified: true,
      emailNotifications: true,
      smsNotifications: false,
      permissions: ['all'],
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null
    };

    // Create in admins collection ONLY
    await db.collection('admins').doc(userRecord.uid).set(adminData);

    console.log('✅ FIRST ADMIN CREATED WITH REAL FIREBASE AUTH:');
    console.log('   📧 Email:', adminData.email);
    console.log('   🔐 Password: Set in Firebase Auth');
    console.log('   👑 Role: admin');
    console.log('   🆔 UID:', userRecord.uid);
    console.log('   📁 Collection: admins ✅');

    res.status(201).json({
      success: true,
      message: 'First admin user created successfully with real Firebase authentication',
      data: {
        admin: {
          id: userRecord.uid,
          email: adminData.email,
          name: adminData.name,
          role: adminData.role,
          status: adminData.status,
          collection: 'admins',
          permissions: adminData.permissions
        },
        loginInstructions: 'You can now login with these credentials using Firebase Auth'
      }
    });

  } catch (error) {
    console.error('❌ Error creating admin user:', error);
    
    // Clean up Firebase Auth user if creation failed
    if (req.body.email) {
      try {
        const user = await auth.getUserByEmail(req.body.email);
        await auth.deleteUser(user.uid);
      } catch (cleanupError) {
        console.error('Cleanup error:', cleanupError);
      }
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to create admin user',
      details: error.message
    });
  }
});

// Create additional admin - REAL FIREBASE AUTH
app.post('/api/create-admin', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // **PASSWORD VALIDATION**
    if (password !== ADMIN_PASSWORD) {
      return res.status(401).json({
        success: false,
        error: 'Invalid admin password. Please use the correct admin password.'
      });
    }

    // Validation
    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        error: 'Email, password, and name are required'
      });
    }

    // Check if admin already exists in admins collection
    const existingAdmin = await db.collection('admins')
      .where('email', '==', email.toLowerCase().trim())
      .limit(1)
      .get();

    if (!existingAdmin.empty) {
      return res.status(409).json({
        success: false,
        error: 'Admin user already exists in admins collection'
      });
    }

    // Check if email exists in users collection
    const existingUser = await db.collection('users')
      .where('email', '==', email.toLowerCase().trim())
      .limit(1)
      .get();

    if (!existingUser.empty) {
      return res.status(409).json({
        success: false,
        error: 'User with this email already exists in users collection'
      });
    }

    // Create admin in Firebase Auth with REAL PASSWORD
    const userRecord = await auth.createUser({
      email: email.toLowerCase().trim(),
      password: password, // Real password set in Firebase Auth
      displayName: name,
      emailVerified: true,
      disabled: false
    });

    // Create admin ONLY in admins collection
    const adminData = {
      uid: userRecord.uid,
      email: email.toLowerCase().trim(),
      name: name.trim(),
      role: 'admin',
      status: 'approved',
      isEmailVerified: true,
      emailNotifications: true,
      smsNotifications: false,
      permissions: ['all'],
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLoginAt: null
    };

    // Create in admins collection ONLY
    await db.collection('admins').doc(userRecord.uid).set(adminData);

    console.log('✅ ADDITIONAL ADMIN CREATED WITH REAL FIREBASE AUTH:');
    console.log('   📧 Email:', adminData.email);
    console.log('   🔐 Password: Set in Firebase Auth');
    console.log('   👑 Role: admin');
    console.log('   🆔 UID:', userRecord.uid);
    console.log('   📁 Collection: admins ✅');

    res.status(201).json({
      success: true,
      message: 'Additional admin user created successfully with real Firebase authentication',
      data: {
        admin: {
          id: userRecord.uid,
          email: adminData.email,
          name: adminData.name,
          role: adminData.role,
          status: adminData.status,
          collection: 'admins',
          permissions: adminData.permissions
        },
        loginInstructions: 'You can now login with these credentials using Firebase Auth'
      }
    });

  } catch (error) {
    console.error('❌ Error creating additional admin user:', error);
    
    // Clean up Firebase Auth user if creation failed
    if (req.body.email) {
      try {
        const user = await auth.getUserByEmail(req.body.email);
        await auth.deleteUser(user.uid);
      } catch (cleanupError) {
        console.error('Cleanup error:', cleanupError);
      }
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to create admin user',
      details: error.message
    });
  }
});

// **ADMIN MANAGEMENT ENDPOINTS**

// Quick admin check endpoint
app.get('/api/check-admin-exists', async (req, res) => {
  try {
    const adminsSnapshot = await db.collection('admins').get();

    const admins = adminsSnapshot.docs.map(doc => ({
      id: doc.id,
      email: doc.data().email,
      name: doc.data().name,
      status: doc.data().status,
      collection: 'admins',
      createdAt: doc.data().createdAt
    }));

    res.json({
      success: true,
      data: {
        adminCount: admins.length,
        admins: admins,
        exists: admins.length > 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to check admin users',
      details: error.message
    });
  }
});

// Get all admins (for super admin)
app.get('/api/admins', async (req, res) => {
  try {
    const adminsSnapshot = await db.collection('admins').get();

    const admins = adminsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt,
      updatedAt: doc.data().updatedAt?.toDate?.() || doc.data().updatedAt
    }));

    res.json({
      success: true,
      data: { admins },
      message: 'Admins retrieved successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve admins',
      details: error.message
    });
  }
});

// **PLATFORM RULES ENDPOINTS**

// Get platform rules (public endpoint)
app.get('/api/rules', async (req, res) => {
  try {
    const rulesDoc = await db.collection('platform_rules').doc('current').get();
    
    if (!rulesDoc.exists) {
      return res.json({
        success: true,
        data: { rules: [] },
        message: 'No platform rules set yet'
      });
    }

    res.json({
      success: true,
      data: { rules: rulesDoc.data() },
      message: 'Platform rules retrieved successfully'
    });
  } catch (error) {
    console.error('Get rules error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get platform rules'
    });
  }
});

// **SYSTEM HEALTH AND MONITORING ENDPOINTS**

// System health check
app.get('/api/health/system', async (req, res) => {
  try {
    const healthChecks = {
      database: 'unknown',
      auth: 'unknown',
      email: 'unknown',
      timestamp: new Date().toISOString()
    };

    // Check database connection
    try {
      const testRef = db.collection('health_checks').doc('system');
      await testRef.set({ timestamp: new Date() });
      await testRef.get();
      healthChecks.database = 'healthy';
    } catch (error) {
      healthChecks.database = 'unhealthy';
      healthChecks.databaseError = error.message;
    }

    // Check auth service
    try {
      await auth.listUsers(1);
      healthChecks.auth = 'healthy';
    } catch (error) {
      healthChecks.auth = 'unhealthy';
      healthChecks.authError = error.message;
    }

    // Check email service (basic check)
    healthChecks.email = process.env.EMAIL_USER && process.env.EMAIL_PASS ? 'configured' : 'not configured';

    const overallStatus = healthChecks.database === 'healthy' && healthChecks.auth === 'healthy' ? 'healthy' : 'degraded';

    res.json({
      success: true,
      data: {
        status: overallStatus,
        checks: healthChecks,
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development'
      },
      message: 'System health check completed'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      details: error.message
    });
  }
});

// **API DOCUMENTATION ENDPOINT**
app.get('/api/docs', (req, res) => {
  res.json({
    name: 'Career Guidance Platform API',
    version: '2.0.0',
    description: 'Complete API for Career Guidance and Employment Integration Platform with Real Firebase Authentication',
    adminPassword: 'Required for admin creation: "xlxu erob upbn gcti"',
    
    security: {
      authentication: 'Real Firebase Token Based',
      emailVerification: '5-digit Code Required',
      adminProtection: 'Strict Admin Collection Only',
      approvalSystem: 'Institution/Company Approval Required'
    },

    authentication: {
      'IMPORTANT': 'Use Firebase Auth SDK in frontend, then call /api/auth/verify-token with the token',
      'POST /api/auth/send-verification': 'Send 5-digit email verification code',
      'POST /api/auth/register': 'Register new user (with verification code)',
      'POST /api/auth/verify-token': 'Verify Firebase token and get user data',
      'GET /api/auth/profile': 'Get user profile (requires token)',
      'PUT /api/auth/profile': 'Update user profile (requires token)',
      'POST /api/auth/password-reset': 'Request password reset',
      'POST /api/create-custom-token': 'Create custom token for testing (NEW)',
      'GET /api/test-auth': 'Test authentication with token (NEW)'
    },

    adminEndpoints: {
      'POST /api/create-first-admin': 'Create first admin user in admins collection (Password Protected)',
      'POST /api/create-admin': 'Create additional admin users in admins collection (Password Protected)',
      'GET /api/check-admin-exists': 'Check if admin users exist in admins collection',
      'GET /api/admins': 'Get all admin users',
      'GET /api/health/system': 'System health monitoring'
    },

    approvalSystem: {
      'GET /api/admin/pending-approvals': 'Get pending institution/company approvals',
      'PATCH /api/admin/users/:userId/approve': 'Approve institution/company',
      'PATCH /api/admin/users/:userId/disapprove': 'Disapprove institution/company',
      'GET /api/admin/institutions-companies': 'View all institutions and companies'
    },

    institutionManagement: {
      'POST /api/institute/courses': 'Add course (approved institutions only)',
      'GET /api/institute/courses': 'Get institute courses',
      'PATCH /api/institute/courses/:id': 'Update course',
      'DELETE /api/institute/courses/:id': 'Delete course',
      'GET /api/institute/applications': 'Get course applications',
      'PATCH /api/institute/applications/:applicationId': 'Update application status',
      'GET /api/institute/dashboard': 'Get institute dashboard'
    },

    companyManagement: {
      'POST /api/company/jobs': 'Post job (approved companies only)',
      'GET /api/company/jobs': 'Get company jobs',
      'GET /api/company/jobs/:jobId/applicants': 'Get qualified applicants',
      'PATCH /api/company/jobs/:jobId': 'Update job',
      'GET /api/company/dashboard': 'Get company dashboard'
    },

    studentFeatures: {
      'POST /api/student/applications': 'Apply for course (with qualification check)',
      'GET /api/student/applications': 'Get student applications',
      'POST /api/student/transcript': 'Upload transcript',
      'GET /api/student/jobs': 'Get available jobs',
      'POST /api/student/admissions/accept': 'Accept admission offer'
    },

    publicAccess: {
      'GET /api/public/courses': 'Get courses from approved institutions only',
      'GET /api/public/institutions': 'Get approved institutions only',
      'GET /api/public/jobs': 'Get jobs from approved companies only',
      'GET /api/public/stats': 'Get platform statistics'
    },

    rulesManagement: {
      'POST /api/admin/rules/rules': 'Set platform rules (Admin only)',
      'GET /api/rules': 'Get platform rules (Public)',
      'POST /api/admin/rules/users/:userId/warn': 'Warn user for violations',
      'DELETE /api/admin/rules/users/:userId': 'Delete user immediately'
    },

    keyFeatures: {
      qualificationCheck: 'Students must meet course grade requirements to apply',
      applicationLimits: 'Max 2 applications per institution per student',
      emailVerification: '5-digit code verification during registration',
      adminApproval: 'Institutions/companies require admin approval',
      jobMatching: 'Intelligent job matching based on qualifications',
      realTimeAuth: 'Real Firebase Authentication with real tokens only'
    },

    frontendIntegration: {
      step1: 'Use Firebase Auth SDK to login users',
      step2: 'Get Firebase token from user.getIdToken()',
      step3: 'Call /api/auth/verify-token with the token',
      step4: 'Use returned user data and token for all API calls'
    }
  });
});

// **TEST ROUTES**
app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'Career Guidance Platform API is working!',
    timestamp: new Date().toISOString(),
    firebase: 'Connected successfully',
    version: '2.0.0',
    authentication: 'Real Firebase Tokens Only',
    cors: 'CORS is configured correctly',
    yourOrigin: req.headers.origin,
    environment: process.env.NODE_ENV || 'development',
    adminPassword: 'Protected with: "xlxu erob upbn gcti"',
    features: {
      emailVerification: '5-digit code system active',
      realFirebaseAuth: 'Enabled - No mock tokens',
      adminApproval: 'Required for institutions/companies',
      qualificationCheck: 'Active'
    }
  });
});

// CORS test endpoint
app.get('/api/test-cors', (req, res) => {
  res.json({ 
    message: 'CORS test successful!',
    origin: req.headers.origin,
    allowedOrigins: allowedOrigins,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// **FIREBASE DEBUGGING ROUTES**
app.get('/api/debug/firestore', async (req, res) => {
  try {
    const [usersSnapshot, coursesSnapshot, applicationsSnapshot, jobsSnapshot, adminsSnapshot, rulesSnapshot, institutionsSnapshot, companiesSnapshot] = await Promise.all([
      db.collection('users').get(),
      db.collection('courses').get(),
      db.collection('applications').get(),
      db.collection('jobs').get(),
      db.collection('admins').get(),
      db.collection('platform_rules').get(),
      db.collection('institutions').get(),
      db.collection('companies').get()
    ]);

    const stats = {
      database: 'Firestore (Real Database)',
      collections: {
        users: usersSnapshot.size,
        courses: coursesSnapshot.size,
        applications: applicationsSnapshot.size,
        jobs: jobsSnapshot.size,
        admins: adminsSnapshot.size,
        platform_rules: rulesSnapshot.size,
        institutions: institutionsSnapshot.size,
        companies: companiesSnapshot.size
      },
      userBreakdown: {
        students: usersSnapshot.docs.filter(doc => doc.data().role === 'student').length,
        institutes: usersSnapshot.docs.filter(doc => doc.data().role === 'institute').length,
        companies: usersSnapshot.docs.filter(doc => doc.data().role === 'company').length,
        pendingApprovals: usersSnapshot.docs.filter(doc => 
          (doc.data().role === 'institute' || doc.data().role === 'company') && 
          doc.data().status === 'pending'
        ).length
      },
      timestamp: new Date().toISOString()
    };

    res.json({
      success: true,
      message: 'Firestore Database Statistics',
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch Firestore statistics',
      details: error.message
    });
  }
});

// Enhanced Firebase test route
app.get('/api/test-firebase', async (req, res) => {
  try {
    const testRef = db.collection('server_tests');
    const writeResult = await testRef.add({
      message: 'Firestore connection test',
      timestamp: new Date(),
      server: 'Career Guidance Platform',
      adminPassword: 'Protected system',
      features: 'Enhanced security with email verification',
      authentication: 'Real Firebase Tokens Only'
    });

    const readResult = await testRef.doc(writeResult.id).get();

    // Test auth service
    const authTest = await auth.listUsers(1);

    res.json({ 
      success: true,
      message: 'Firebase services are working correctly!',
      data: {
        firestore: {
          write: 'Successful',
          read: 'Successful',
          testId: writeResult.id
        },
        auth: {
          status: 'Connected',
          userCount: authTest.users.length,
          authentication: 'Real Firebase Tokens Only'
        },
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: 'Firebase connection failed',
      details: error.message,
      troubleshooting: [
        'Check Firebase service account credentials',
        'Verify Firestore database is enabled',
        'Check project permissions',
        'Verify Firebase Auth is enabled'
      ]
    });
  }
});

// Database health check
app.get('/api/health/database', async (req, res) => {
  try {
    const startTime = Date.now();
    
    const testRef = db.collection('health_checks');
    await testRef.add({
      check: 'database_health',
      timestamp: new Date(),
      features: ['email_verification', 'admin_approval', 'qualification_check', 'real_firebase_auth']
    });

    const responseTime = Date.now() - startTime;

    res.json({
      success: true,
      data: {
        database: 'Firestore',
        status: 'healthy',
        responseTime: `${responseTime}ms`,
        features: {
          emailVerification: 'active',
          realTimeAuth: 'active - Real Firebase Tokens Only',
          adminApproval: 'active',
          qualificationCheck: 'active'
        },
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      error: 'Database health check failed',
      details: error.message
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'Career Guidance Platform API',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '2.0.0',
    cors: 'Enabled - All origins allowed in development',
    adminProtection: 'Enabled - Password required for admin creation',
    authentication: 'Real Firebase Tokens Only - No Mock Tokens',
    security: {
      authentication: 'Real Firebase Token Based',
      email_verification: '5-digit Code System',
      admin_creation: 'Password Protected',
      institution_approval: 'Required',
      company_approval: 'Required'
    },
    features: {
      authentication: 'Active - Real Firebase Auth',
      role_management: 'Active',
      course_management: 'Active',
      job_matching: 'Active',
      notifications: 'Active',
      file_uploads: 'Active',
      qualification_check: 'Active',
      application_limits: 'Active (2 per institution)',
      rules_enforcement: 'Active (3-strike system)',
      email_verification: 'Active (5-digit code)',
      admin_approval_system: 'Active'
    }
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: '🎓 Career Guidance Platform API',
    version: '2.0.0',
    status: 'running',
    security: 'Enhanced with Real Firebase Authentication & Admin Approval',
    adminPassword: 'Required for admin creation: "xlxu erob upbn gcti"',
    
    documentation: '/api/docs',
    
    authentication: {
      important: 'Use Firebase Auth SDK in frontend, then call /api/auth/verify-token',
      flow: 'Frontend Firebase Login → Get Token → Verify with Backend → Access API'
    },
    
    adminSetup: {
      checkAdmin: 'GET /api/check-admin-exists',
      createFirstAdmin: 'POST /api/create-first-admin (Password Protected)',
      createAdditionalAdmin: 'POST /api/create-admin (Password Protected)'
    },
    
    endpoints: {
      auth: '/api/auth',
      admin: '/api/admin',
      institute: '/api/institute',
      student: '/api/student',
      company: '/api/company',
      public: '/api/public',
      rules: '/api/admin/rules',
      health: '/health',
      test: '/api/test',
      testCors: '/api/test-cors',
      docs: '/api/docs',
      debug: '/api/debug/firestore',
      createCustomToken: '/api/create-custom-token (NEW)',
      testAuth: '/api/test-auth (NEW)'
    },
    
    keyFeatures: {
      '5-digit Email Verification': 'Secure registration process',
      'Real Firebase Authentication': 'Production-ready auth system - No Mock Tokens',
      'Admin Approval Required': 'Institutions/companies need approval',
      'Qualification Checking': 'Automatic grade validation',
      'Job Matching Algorithm': 'Intelligent applicant matching',
      'Application Limits': 'Max 2 applications per institution'
    },
    
    frontendIntegration: {
      step1: 'Use Firebase Auth SDK for login/signup',
      step2: 'Get token with user.getIdToken()',
      step3: 'Call /api/auth/verify-token with token',
      step4: 'Use returned user data for all API calls'
    }
  });
});

// Security headers middleware
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('🚨 Unhandled Error:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  const isDevelopment = process.env.NODE_ENV === 'development';
  
  // Handle CORS errors specifically
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({
      success: false,
      error: 'CORS Error',
      message: 'Request blocked by CORS policy',
      allowedOrigins: allowedOrigins
    });
  }
  
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: isDevelopment ? err.message : 'Something went wrong',
    ...(isDevelopment && { stack: err.stack })
  });
});

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.originalUrl,
    method: req.method,
    availableEndpoints: [
      'GET /health',
      'GET /api/test',
      'GET /api/test-cors',
      'GET /api/test-firebase',
      'GET /api/debug/firestore',
      'GET /api/docs',
      'POST /api/auth/send-verification',
      'POST /api/auth/register',
      'POST /api/auth/verify-token',
      'POST /api/create-first-admin (Password Protected)',
      'POST /api/create-admin (Password Protected)',
      'GET /api/check-admin-exists',
      'GET /api/rules',
      'POST /api/create-custom-token (NEW)',
      'GET /api/test-auth (NEW)'
    ]
  });
});

// Graceful shutdown handling
process.on('SIGINT', () => {
  console.log('\n🔻 Received SIGINT. Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🔻 Received SIGTERM. Shutting down gracefully...');
  process.exit(0);
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Career Guidance Platform Backend v2.0.0`);
  console.log(`📍 Server running on http://localhost:${PORT}`);
  console.log(`\n📚 API Routes:`);
  console.log(`   🔐 /api/auth        - Authentication & Email Verification`);
  console.log(`   👑 /api/admin       - Administration & Approval System`);
  console.log(`   🏫 /api/institute   - Institution Management`);
  console.log(`   👨‍🎓 /api/student    - Student Features & Applications`);
  console.log(`   💼 /api/company     - Company & Job Management`);
  console.log(`   🌐 /api/public      - Public Access (Approved Only)`);
  console.log(`   ⚖️  /api/admin/rules - Rules & Regulations Management`);
  console.log(`\n🔐 ADMIN PASSWORD: "xlxu erob upbn gcti"`);
  console.log(`\n👑 ADMIN SETUP (PASSWORD PROTECTED):`);
  console.log(`   📋 GET  /api/check-admin-exists - Check if admin exists`);
  console.log(`   ➕ POST /api/create-first-admin - Create first admin 🔐`);
  console.log(`   ➕ POST /api/create-admin       - Create additional admin 🔐`);
  console.log(`\n🔐 NEW TESTING ENDPOINTS:`);
  console.log(`   🎫 POST /api/create-custom-token - Create custom token for testing`);
  console.log(`   ✅ GET  /api/test-auth           - Test authentication with token`);
  console.log(`\n📧 EMAIL VERIFICATION SYSTEM:`);
  console.log(`   📨 POST /api/auth/send-verification - Send 5-digit code`);
  console.log(`   📝 POST /api/auth/register          - Register with code`);
  console.log(`   🔐 POST /api/auth/verify-token      - Verify Firebase token`);
  console.log(`\n✅ APPROVAL SYSTEM:`);
  console.log(`   📋 GET  /api/admin/pending-approvals - View pending approvals`);
  console.log(`   ✅ PATCH /api/admin/users/:id/approve - Approve institution/company`);
  console.log(`   ❌ PATCH /api/admin/users/:id/disapprove - Disapprove institution/company`);
  console.log(`\n🎓 KEY FEATURES:`);
  console.log(`   ✅ 5-digit email verification`);
  console.log(`   ✅ REAL Firebase Authentication (No Mock Tokens)`);
  console.log(`   ✅ Admin approval required for institutions/companies`);
  console.log(`   ✅ Grade-based qualification checking`);
  console.log(`   ✅ 2-application limit per institution`);
  console.log(`   ✅ Intelligent job matching`);
  console.log(`   ✅ 3-strike warning system`);
  console.log(`\n🔧 Debug Endpoints:`);
  console.log(`   ❤️  /health              - Health check`);
  console.log(`   🧪 /api/test             - Basic API test`);
  console.log(`   🌐 /api/test-cors        - CORS test`);
  console.log(`   🔥 /api/test-firebase    - Firebase connection test`);
  console.log(`   📊 /api/debug/firestore  - Real database statistics`);
  console.log(`   📖 /api/docs             - API documentation`);
  console.log(`\n🌐 CORS Configuration:`);
  console.log(`   Mode: ${process.env.NODE_ENV === 'development' ? 'ALL origins allowed (development)' : 'Restricted origins (production)'}`);
  console.log(`   Allowed Origins: ${allowedOrigins.join(', ')}`);
  console.log(`   Methods: GET, POST, PUT, DELETE, PATCH, OPTIONS`);
  console.log(`   Headers: Content-Type, Authorization, X-Requested-With`);
  console.log(`   Credentials: Enabled`);
  console.log(`\n⚡ Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📅 Started at: ${new Date().toISOString()}`);
  console.log(`\n✅ Backend successfully initialized with REAL FIREBASE AUTHENTICATION ONLY\n`);
});