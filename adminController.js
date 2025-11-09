// backend/controllers/adminController.js
const { db, auth } = require('../config/firebase');
const { successResponse, errorResponse } = require('../utils/helpers');
const { createNotification } = require('../utils/notifications');

// Get all users with filtering
const getUsers = async (req, res) => {
  try {
    const { role, status } = req.query;
    let query = db.collection('users');

    if (role) query = query.where('role', '==', role);
    if (status) query = query.where('status', '==', status);

    const snapshot = await query.orderBy('createdAt', 'desc').get();
    
    const users = snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt
    }));

    res.json(successResponse({ users }, 'Users retrieved successfully'));
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json(errorResponse('Failed to get users', error.message));
  }
};

// Get pending approvals (institutes & companies)
const getPendingApprovals = async (req, res) => {
  try {
    const institutesSnapshot = await db.collection('users')
      .where('role', '==', 'institute')
      .where('status', '==', 'pending')
      .get();

    const companiesSnapshot = await db.collection('users')
      .where('role', '==', 'company')
      .where('status', '==', 'pending')
      .get();

    const pendingApprovals = [
      ...institutesSnapshot.docs.map(doc => ({
        id: doc.id,
        type: 'institute',
        ...doc.data()
      })),
      ...companiesSnapshot.docs.map(doc => ({
        id: doc.id,
        type: 'company',
        ...doc.data()
      }))
    ];

    res.json(successResponse({ pendingApprovals }, 'Pending approvals retrieved successfully'));
  } catch (error) {
    console.error('Get pending approvals error:', error);
    res.status(500).json(errorResponse('Failed to get pending approvals', error.message));
  }
};

// Approve institute/company
const approveUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { uid: adminId } = req.user;

    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json(errorResponse('User not found'));
    }

    const user = userDoc.data();
    
    if (user.role !== 'institute' && user.role !== 'company') {
      return res.status(400).json(errorResponse('Only institute and company accounts can be approved'));
    }

    // Update user status
    await db.collection('users').doc(userId).update({
      status: 'approved',
      approvedAt: new Date(),
      approvedBy: adminId,
      updatedAt: new Date()
    });

    // Update role-specific collection
    if (user.role === 'institute') {
      await db.collection('institutions').doc(userId).update({
        status: 'approved',
        approvedAt: new Date(),
        updatedAt: new Date()
      });
    } else if (user.role === 'company') {
      await db.collection('companies').doc(userId).update({
        status: 'approved',
        approvedAt: new Date(),
        updatedAt: new Date()
      });
    }

    // Send approval notification
    await createNotification(
      userId,
      'account_approved',
      '✅ Account Approved!',
      `Your ${user.role} account has been approved. You can now access all platform features.`,
      { userRole: user.role, actionUrl: '/dashboard' }
    );

    res.json(successResponse(null, `${user.role} account approved successfully`));
  } catch (error) {
    console.error('Approve user error:', error);
    res.status(500).json(errorResponse('Failed to approve user', error.message));
  }
};

// Disapprove institute/company
const disapproveUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json(errorResponse('User not found'));
    }

    const user = userDoc.data();
    
    if (user.role !== 'institute' && user.role !== 'company') {
      return res.status(400).json(errorResponse('Only institute and company accounts can be disapproved'));
    }

    // Delete user from Firebase Auth
    try {
      await auth.deleteUser(userId);
    } catch (authError) {
      console.error('Error deleting from Auth:', authError);
    }

    // Delete user from Firestore
    await db.collection('users').doc(userId).delete();

    // Delete role-specific data
    if (user.role === 'institute') {
      await db.collection('institutions').doc(userId).delete();
      // Delete all courses for this institute
      const coursesSnapshot = await db.collection('courses').where('instituteId', '==', userId).get();
      const batch = db.batch();
      coursesSnapshot.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
    } else if (user.role === 'company') {
      await db.collection('companies').doc(userId).delete();
      // Delete all jobs for this company
      const jobsSnapshot = await db.collection('jobs').where('companyId', '==', userId).get();
      const batch = db.batch();
      jobsSnapshot.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
    }

    // Send disapproval notification
    await createNotification(
      userId,
      'account_disapproved',
      '❌ Registration Disapproved',
      `Your ${user.role} registration has been disapproved. Reason: ${reason || 'Not specified'}`,
      { userRole: user.role, reason }
    );

    res.json(successResponse(null, `${user.role} account disapproved and removed`));
  } catch (error) {
    console.error('Disapprove user error:', error);
    res.status(500).json(errorResponse('Failed to disapprove user', error.message));
  }
};

// Suspend user
const suspendUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json(errorResponse('User not found'));
    }

    const user = userDoc.data();

    await db.collection('users').doc(userId).update({
      status: 'suspended',
      suspendedAt: new Date(),
      suspensionReason: reason,
      updatedAt: new Date()
    });

    // Update role-specific collection
    if (user.role === 'institute') {
      await db.collection('institutions').doc(userId).update({
        status: 'suspended',
        updatedAt: new Date()
      });
    } else if (user.role === 'company') {
      await db.collection('companies').doc(userId).update({
        status: 'suspended',
        updatedAt: new Date()
      });
    }

    // Send suspension notification
    await createNotification(
      userId,
      'account_suspended',
      '🚫 Account Suspended',
      `Your account has been suspended. Reason: ${reason || 'Not specified'}`,
      { reason }
    );

    res.json(successResponse(null, 'User suspended successfully'));
  } catch (error) {
    console.error('Suspend user error:', error);
    res.status(500).json(errorResponse('Failed to suspend user', error.message));
  }
};

// Delete user immediately
const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json(errorResponse('User not found'));
    }

    const user = userDoc.data();

    // Record deletion for audit
    await db.collection('deleted_users').doc(userId).set({
      ...user,
      deletedBy: req.user.uid,
      deletedAt: new Date(),
      deletionReason: reason,
      originalData: user
    });

    // Delete from Firebase Auth
    try {
      await auth.deleteUser(userId);
    } catch (authError) {
      console.error('Error deleting from Auth:', authError);
    }

    // Delete user from Firestore
    await db.collection('users').doc(userId).delete();

    // Delete role-specific data
    if (user.role === 'institute') {
      await db.collection('institutions').doc(userId).delete();
      // Delete all courses
      const coursesSnapshot = await db.collection('courses').where('instituteId', '==', userId).get();
      const batch = db.batch();
      coursesSnapshot.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
    } else if (user.role === 'company') {
      await db.collection('companies').doc(userId).delete();
      // Delete all jobs
      const jobsSnapshot = await db.collection('jobs').where('companyId', '==', userId).get();
      const batch = db.batch();
      jobsSnapshot.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
    }

    res.json(successResponse(null, 'User deleted successfully'));
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json(errorResponse('Failed to delete user', error.message));
  }
};

// Get all institutes and companies
const getInstitutionsAndCompanies = async (req, res) => {
  try {
    const [institutesSnapshot, companiesSnapshot] = await Promise.all([
      db.collection('users').where('role', '==', 'institute').get(),
      db.collection('users').where('role', '==', 'company').get()
    ]);

    const institutions = institutesSnapshot.docs.map(doc => ({
      id: doc.id,
      type: 'institute',
      ...doc.data()
    }));

    const companies = companiesSnapshot.docs.map(doc => ({
      id: doc.id,
      type: 'company',
      ...doc.data()
    }));

    res.json(successResponse(
      { institutions, companies },
      'Institutions and companies retrieved successfully'
    ));
  } catch (error) {
    console.error('Get institutions and companies error:', error);
    res.status(500).json(errorResponse('Failed to retrieve data', error.message));
  }
};

// Get system statistics
const getSystemStats = async (req, res) => {
  try {
    const [studentsSnapshot, institutesSnapshot, companiesSnapshot, applicationsSnapshot, jobsSnapshot, coursesSnapshot] = await Promise.all([
      db.collection('users').where('role', '==', 'student').get(),
      db.collection('users').where('role', '==', 'institute').get(),
      db.collection('users').where('role', '==', 'company').get(),
      db.collection('applications').get(),
      db.collection('jobs').get(),
      db.collection('courses').get()
    ]);

    // Get pending approvals
    const pendingApprovalsSnapshot = await db.collection('users')
      .where('status', '==', 'pending')
      .where('role', 'in', ['institute', 'company'])
      .get();

    // Get approved institutions and companies
    const approvedInstitutions = institutesSnapshot.docs.filter(doc => doc.data().status === 'approved').length;
    const approvedCompanies = companiesSnapshot.docs.filter(doc => doc.data().status === 'approved').length;

    // Get active jobs (not expired)
    const now = new Date();
    const activeJobs = jobsSnapshot.docs.filter(doc => {
      const job = doc.data();
      return job.status === 'active' && new Date(job.deadline) > now;
    }).length;

    res.json(successResponse({
      stats: {
        students: studentsSnapshot.size,
        institutes: institutesSnapshot.size,
        companies: companiesSnapshot.size,
        approvedInstitutions,
        approvedCompanies,
        applications: applicationsSnapshot.size,
        jobs: jobsSnapshot.size,
        activeJobs,
        courses: coursesSnapshot.size,
        pendingApprovals: pendingApprovalsSnapshot.size
      }
    }, 'System statistics retrieved successfully'));
  } catch (error) {
    console.error('Get system stats error:', error);
    res.status(500).json(errorResponse('Failed to get system statistics', error.message));
  }
};

// Warn user for rule violation
const warnUser = async (req, res) => {
  try {
    const { uid: adminId } = req.user;
    const { userId } = req.params;
    const { reason, ruleViolated } = req.body;

    if (!reason || !ruleViolated) {
      return res.status(400).json(errorResponse('Reason and rule violated are required'));
    }

    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json(errorResponse('User not found'));
    }

    const user = userDoc.data();
    const currentWarnings = user.warnings || [];

    const warning = {
      id: Date.now().toString(),
      reason,
      ruleViolated,
      warnedBy: adminId,
      warnedAt: new Date(),
      severity: 'warning'
    };

    currentWarnings.push(warning);

    // Update user with new warning
    await db.collection('users').doc(userId).update({
      warnings: currentWarnings,
      warningCount: currentWarnings.length,
      updatedAt: new Date()
    });

    // Create notification for user
    await createNotification(
      userId,
      'rule_violation',
      '⚠️ Rule Violation Warning',
      `You have received a warning for violating platform rules: ${reason}. This is warning ${currentWarnings.length} of 3.`,
      { warning, ruleViolated }
    );

    // Auto-suspend on 3rd warning
    if (currentWarnings.length >= 3) {
      await db.collection('users').doc(userId).update({
        status: 'suspended',
        suspendedAt: new Date(),
        suspensionReason: 'Multiple rule violations'
      });

      await createNotification(
        userId,
        'account_suspended',
        '🚫 Account Suspended',
        'Your account has been suspended due to multiple rule violations.',
        { reason: 'Multiple rule violations' }
      );
    }

    res.json(successResponse(
      { warning, totalWarnings: currentWarnings.length },
      `User warned successfully. This is warning ${currentWarnings.length} of 3.`
    ));

  } catch (error) {
    console.error('Warn user error:', error);
    res.status(500).json(errorResponse('Failed to warn user', error.message));
  }
};

// Get user warnings
const getUserWarnings = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json(errorResponse('User not found'));
    }

    const user = userDoc.data();
    
    res.json(successResponse(
      { 
        warnings: user.warnings || [],
        warningCount: user.warningCount || 0,
        userStatus: user.status
      },
      'User warnings retrieved successfully'
    ));

  } catch (error) {
    console.error('Get user warnings error:', error);
    res.status(500).json(errorResponse('Failed to get user warnings', error.message));
  }
};

module.exports = {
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
};