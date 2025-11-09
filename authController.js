// backend/controllers/authController.js
const { auth, db } = require('../config/firebase');
const { successResponse, errorResponse, isValidEmail, validatePassword } = require('../utils/helpers');
const { sendVerificationCode, verifyCode, sendEmail } = require('../utils/emailService');

// Send verification code
const sendVerificationCodeHandler = async (req, res) => {
  try {
    const { email, name } = req.body;

    if (!email || !isValidEmail(email)) {
      return res.status(400).json(errorResponse('Valid email is required'));
    }

    const result = await sendVerificationCode(email, name || 'User');

    if (result.success) {
      res.json(successResponse(null, 'Verification code sent to your email'));
    } else {
      res.status(500).json(errorResponse('Failed to send verification code', result.error));
    }
  } catch (error) {
    console.error('Send verification code error:', error);
    res.status(500).json(errorResponse('Failed to send verification code', error.message));
  }
};

// Register with email verification - REAL FIREBASE AUTH
const registerUser = async (req, res) => {
  try {
    const { email, password, role, name, institutionName, companyName, phone, address, verificationCode } = req.body;

    console.log('🔍 Registration request received:', { email, role, verificationCode });

    // Validation
    if (!email || !password || !role || !verificationCode) {
      return res.status(400).json(errorResponse('All fields including verification code are required'));
    }

    if (!isValidEmail(email)) {
      return res.status(400).json(errorResponse('Please provide a valid email address'));
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return res.status(400).json(errorResponse('Password requirements not met', passwordValidation.errors));
    }

    // Verify email with code
    console.log('🔐 Verifying email code...');
    const verificationResult = await verifyCode(email, verificationCode);
    if (!verificationResult.success) {
      return res.status(400).json(errorResponse(verificationResult.error));
    }
    console.log('✅ Email verification successful');

    // Role validation
    if (role === 'student' && !name) {
      return res.status(400).json(errorResponse('Name is required for students'));
    }
    if (role === 'institute' && !institutionName) {
      return res.status(400).json(errorResponse('Institution name is required'));
    }
    if (role === 'company' && !companyName) {
      return res.status(400).json(errorResponse('Company name is required'));
    }
    if (role === 'admin') {
      return res.status(403).json(errorResponse('Admin registration not allowed through this endpoint'));
    }

    // Check if user exists in Firestore
    console.log('🔍 Checking existing user...');
    const existingUser = await db.collection('users')
      .where('email', '==', email.toLowerCase().trim())
      .limit(1)
      .get();

    if (!existingUser.empty) {
      return res.status(409).json(errorResponse('User already exists with this email'));
    }

    // Create user in Firebase Auth with REAL PASSWORD
    console.log('🔥 Creating user in Firebase Auth...');
    const userRecord = await auth.createUser({
      email: email.toLowerCase().trim(),
      password: password, // Real password set in Firebase Auth
      emailVerified: true, // Since we verified with code
      disabled: false
    });

    console.log('✅ Firebase Auth user created:', userRecord.uid);

    // Prepare user data for Firestore
    const userData = {
      uid: userRecord.uid,
      email: email.toLowerCase().trim(),
      role: role,
      name: (name || institutionName || companyName).trim(),
      phone: phone ? phone.trim() : '',
      address: address ? address.trim() : '',
      status: role === 'student' ? 'active' : 'pending',
      isEmailVerified: true,
      emailNotifications: true,
      smsNotifications: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      warnings: [],
      warningCount: 0
    };

    // Add role-specific fields
    if (role === 'institute') {
      userData.institutionName = institutionName.trim();
      // Create institution document
      console.log('🏫 Creating institution document...');
      await db.collection('institutions').doc(userRecord.uid).set({
        uid: userRecord.uid,
        name: institutionName.trim(),
        email: email.toLowerCase().trim(),
        phone: phone ? phone.trim() : '',
        address: address ? address.trim() : '',
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
      });
    } else if (role === 'company') {
      userData.companyName = companyName.trim();
      // Create company document
      console.log('💼 Creating company document...');
      await db.collection('companies').doc(userRecord.uid).set({
        uid: userRecord.uid,
        name: companyName.trim(),
        email: email.toLowerCase().trim(),
        phone: phone ? phone.trim() : '',
        address: address ? address.trim() : '',
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    // Save user to Firestore
    console.log('💾 Saving user to Firestore...');
    await db.collection('users').doc(userRecord.uid).set(userData);

    // Send welcome email
    console.log('📧 Sending welcome email...');
    sendEmail(email, 'welcome', { 
      name: userData.name,
      role: role,
      requiresApproval: ['institute', 'company'].includes(role)
    }).catch(emailError => {
      console.error('Email sending failed:', emailError);
    });

    console.log('🎉 Registration completed successfully');
    res.status(201).json(successResponse(
      {
        user: {
          uid: userRecord.uid,
          email: userData.email,
          role: userData.role,
          name: userData.name,
          status: userData.status,
          requiresApproval: ['institute', 'company'].includes(role)
        }
      },
      role === 'student' 
        ? 'Registration successful! You can now login.' 
        : 'Registration submitted! Your account is pending admin approval.'
    ));

  } catch (error) {
    console.error('💥 Registration error:', error);
    
    // Clean up Firebase Auth user if Firestore save failed
    if (error.message.includes('Firestore') && req.body.email) {
      try {
        console.log('🧹 Cleaning up Firebase Auth user...');
        const user = await auth.getUserByEmail(req.body.email);
        await auth.deleteUser(user.uid);
        console.log('✅ Cleanup completed');
      } catch (cleanupError) {
        console.error('❌ Cleanup error:', cleanupError);
      }
    }
    
    res.status(500).json(errorResponse('Registration failed', error.message));
  }
};

// User verification endpoint - Frontend sends Firebase token after login
const verifyUserToken = async (req, res) => {
  try {
    // This endpoint is called by frontend after Firebase Auth login
    // The middleware already verified the token and attached user data
    const user = req.user;

    if (!user) {
      return res.status(401).json(errorResponse('Authentication required'));
    }

    // Return user data to frontend
    res.json(successResponse(
      {
        user: {
          uid: user.uid,
          email: user.email,
          role: user.role,
          name: user.name,
          status: user.status,
          institutionName: user.institutionName,
          companyName: user.companyName,
          collection: user.collection
        }
      },
      `Welcome back, ${user.name}!`
    ));

  } catch (error) {
    console.error('Token verification error:', error);
    res.status(500).json(errorResponse('Token verification failed', error.message));
  }
};

// Get user profile
const getUserProfile = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json(errorResponse('Authentication required'));
    }

    // Get user stats
    let userStats = {};
    if (user.role === 'student') {
      const [applications, jobs] = await Promise.all([
        db.collection('applications').where('studentId', '==', user.uid).get(),
        db.collection('jobs').where('status', '==', 'active').get()
      ]);

      userStats = {
        totalApplications: applications.size,
        pendingApplications: applications.docs.filter(doc => doc.data().status === 'pending').length,
        availableJobs: jobs.size
      };
    } else if (user.role === 'institute') {
      const [courses, applications] = await Promise.all([
        db.collection('courses').where('instituteId', '==', user.uid).get(),
        db.collection('applications').where('instituteId', '==', user.uid).get()
      ]);

      userStats = {
        totalCourses: courses.size,
        totalApplications: applications.size,
        pendingApplications: applications.docs.filter(doc => doc.data().status === 'pending').length
      };
    } else if (user.role === 'company') {
      const [jobs, applications] = await Promise.all([
        db.collection('jobs').where('companyId', '==', user.uid).get(),
        db.collection('job_applications').where('companyId', '==', user.uid).get()
      ]);

      userStats = {
        totalJobs: jobs.size,
        activeJobs: jobs.docs.filter(doc => doc.data().status === 'active').length,
        totalApplicants: applications.size
      };
    }

    res.json(successResponse(
      { 
        user: user,
        stats: userStats
      },
      'Profile retrieved successfully'
    ));

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json(errorResponse('Failed to get profile', error.message));
  }
};

// Update user profile
const updateProfile = async (req, res) => {
  try {
    const { uid } = req.user;
    const updateData = req.body;

    if (!uid) {
      return res.status(401).json(errorResponse('Authentication required'));
    }

    // Validate update data
    const allowedFields = ['name', 'phone', 'address', 'profileImage', 'emailNotifications', 'smsNotifications'];
    const filteredData = {};
    
    Object.keys(updateData).forEach(key => {
      if (allowedFields.includes(key)) {
        filteredData[key] = updateData[key];
      }
    });

    if (Object.keys(filteredData).length === 0) {
      return res.status(400).json(errorResponse('No valid fields to update'));
    }

    // Update user based on collection
    const userCollection = req.user.collection;
    await db.collection(userCollection).doc(uid).update({
      ...filteredData,
      updatedAt: new Date()
    });

    // Also update role-specific collections if needed
    const userRole = req.user.role;

    if (userRole === 'institute' && (filteredData.name || filteredData.phone || filteredData.address)) {
      await db.collection('institutions').doc(uid).update({
        ...(filteredData.name && { name: filteredData.name }),
        ...(filteredData.phone && { phone: filteredData.phone }),
        ...(filteredData.address && { address: filteredData.address }),
        updatedAt: new Date()
      });
    } else if (userRole === 'company' && (filteredData.name || filteredData.phone || filteredData.address)) {
      await db.collection('companies').doc(uid).update({
        ...(filteredData.name && { name: filteredData.name }),
        ...(filteredData.phone && { phone: filteredData.phone }),
        ...(filteredData.address && { address: filteredData.address }),
        updatedAt: new Date()
      });
    }

    // Get updated user data
    const updatedUserDoc = await db.collection(userCollection).doc(uid).get();
    const updatedUser = updatedUserDoc.data();

    res.json(successResponse(
      { user: updatedUser },
      'Profile updated successfully'
    ));

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json(errorResponse('Failed to update profile', error.message));
  }
};

// Request password reset
const requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json(errorResponse('Email is required'));
    }

    if (!isValidEmail(email)) {
      return res.status(400).json(errorResponse('Please provide a valid email address'));
    }

    // Check if user exists
    let userData = null;
    let userCollection = 'users';

    // Check admins collection first
    const adminSnapshot = await db.collection('admins')
      .where('email', '==', email.toLowerCase().trim())
      .limit(1)
      .get();

    if (!adminSnapshot.empty) {
      userData = adminSnapshot.docs[0].data();
      userCollection = 'admins';
    } else {
      // Check users collection
      const userSnapshot = await db.collection('users')
        .where('email', '==', email.toLowerCase().trim())
        .limit(1)
        .get();

      // For security, return success even if user doesn't exist
      if (userSnapshot.empty) {
        console.log('Password reset request for non-existent user:', email);
        return res.json(successResponse(
          null,
          'If an account with that email exists, a password reset link has been sent.'
        ));
      }
      userData = userSnapshot.docs[0].data();
    }

    // Generate reset link using Firebase Auth
    const resetLink = await auth.generatePasswordResetLink(email);
    
    // Send password reset email
    sendEmail(email, 'passwordReset', { 
      resetLink,
      user: userData
    }).then(result => {
      if (result.success) {
        console.log('Password reset email sent to:', email);
      } else {
        console.log('Password reset email failed:', result.error);
      }
    }).catch(emailError => {
      console.log('Password reset email service error:', emailError.message);
    });

    res.json(successResponse(
      null,
      'If an account with that email exists, a password reset link has been sent.'
    ));

  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json(errorResponse('Failed to process password reset request', error.message));
  }
};

// Get user statistics
const getUserStats = async (req, res) => {
  try {
    const { uid, role } = req.user;

    if (!uid) {
      return res.status(401).json(errorResponse('Authentication required'));
    }

    let userStats = {};

    if (role === 'student') {
      const [applications, jobs, transcript] = await Promise.all([
        db.collection('applications').where('studentId', '==', uid).get(),
        db.collection('jobs').where('status', '==', 'active').get(),
        db.collection('transcripts').doc(uid).get()
      ]);

      userStats = {
        totalApplications: applications.size,
        pendingApplications: applications.docs.filter(doc => doc.data().status === 'pending').length,
        admittedApplications: applications.docs.filter(doc => doc.data().status === 'admitted').length,
        availableJobs: jobs.size,
        hasTranscript: transcript.exists,
        transcriptVerified: transcript.exists ? transcript.data().verified : false
      };
    } else if (role === 'institute') {
      const [courses, applications] = await Promise.all([
        db.collection('courses').where('instituteId', '==', uid).get(),
        db.collection('applications').where('instituteId', '==', uid).get()
      ]);

      userStats = {
        totalCourses: courses.size,
        totalApplications: applications.size,
        pendingApplications: applications.docs.filter(doc => doc.data().status === 'pending').length,
        admittedStudents: applications.docs.filter(doc => doc.data().status === 'admitted').length
      };
    } else if (role === 'company') {
      const [jobs, applications] = await Promise.all([
        db.collection('jobs').where('companyId', '==', uid).get(),
        db.collection('job_applications').where('companyId', '==', uid).get()
      ]);

      userStats = {
        totalJobs: jobs.size,
        activeJobs: jobs.docs.filter(doc => doc.data().status === 'active').length,
        totalApplicants: applications.size
      };
    }

    res.json(successResponse(
      { stats: userStats },
      'Statistics retrieved successfully'
    ));

  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json(errorResponse('Failed to get statistics', error.message));
  }
};

module.exports = {
  registerUser,
  verifyUserToken,
  sendVerificationCode: sendVerificationCodeHandler,
  getUserProfile,
  updateProfile,
  requestPasswordReset,
  getUserStats,
  verifyFirebaseToken: require('../middleware/auth').verifyFirebaseToken
};