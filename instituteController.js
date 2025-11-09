// backend/controllers/instituteController.js
const { db } = require('../config/firebase');
const { successResponse, errorResponse } = require('../utils/helpers');
const { applicationStatusChanged } = require('../utils/notifications');

// Add course with enhanced validation
const addCourse = async (req, res) => {
  try {
    const { uid } = req.user;
    const { name, description, duration, requirements, faculty, seats, minimumGrades, applicationDeadline, tuitionFee } = req.body;

    // Check if institution is approved
    const institutionDoc = await db.collection('users').doc(uid).get();
    if (!institutionDoc.exists) {
      return res.status(404).json(errorResponse('Institution not found'));
    }

    const institutionData = institutionDoc.data();
    if (institutionData.status !== 'approved') {
      return res.status(403).json(errorResponse('Your institution must be approved by admin to add courses'));
    }

    if (!name || !description || !duration || !faculty || !seats) {
      return res.status(400).json(errorResponse('All required fields must be provided'));
    }

    const courseData = {
      name,
      description,
      duration,
      requirements: requirements || {},
      faculty,
      seats: parseInt(seats),
      availableSeats: parseInt(seats),
      instituteId: uid,
      instituteName: institutionData.institutionName || institutionData.name,
      createdAt: new Date(),
      status: 'active',
      applicationCount: 0,
      // Enhanced requirements
      minimumGrades: minimumGrades || {},
      applicationDeadline: applicationDeadline ? new Date(applicationDeadline) : null,
      tuitionFee: tuitionFee || 0,
      currency: 'LSL'
    };

    const courseRef = await db.collection('courses').add(courseData);

    // Update institution course count
    await db.collection('institutions').doc(uid).update({
      totalCourses: (institutionData.totalCourses || 0) + 1,
      updatedAt: new Date()
    });

    res.status(201).json(successResponse(
      { course: { id: courseRef.id, ...courseData } },
      'Course added successfully'
    ));
  } catch (error) {
    console.error('Add course error:', error);
    res.status(500).json(errorResponse('Failed to add course', error.message));
  }
};

// Get institute courses with enhanced filtering
const getCourses = async (req, res) => {
  try {
    const { uid } = req.user;
    const { status } = req.query;

    let query = db.collection('courses').where('instituteId', '==', uid);

    if (status) {
      query = query.where('status', '==', status);
    }

    const snapshot = await query.orderBy('createdAt', 'desc').get();

    const courses = snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt,
      updatedAt: doc.data().updatedAt?.toDate?.() || doc.data().updatedAt,
      applicationDeadline: doc.data().applicationDeadline?.toDate?.() || doc.data().applicationDeadline
    }));

    res.json(successResponse({ courses }, 'Courses retrieved successfully'));
  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json(errorResponse('Failed to get courses', error.message));
  }
};

// Update course with enhanced validation
const updateCourse = async (req, res) => {
  try {
    const { uid } = req.user;
    const { id } = req.params;
    const { name, description, duration, requirements, faculty, seats, status, minimumGrades, applicationDeadline } = req.body;

    // Verify the course belongs to this institute
    const courseDoc = await db.collection('courses').doc(id).get();
    
    if (!courseDoc.exists) {
      return res.status(404).json(errorResponse('Course not found'));
    }

    const course = courseDoc.data();
    
    if (course.instituteId !== uid) {
      return res.status(403).json(errorResponse('Access denied. You do not own this course.'));
    }

    const updateData = {
      updatedAt: new Date()
    };

    if (name) updateData.name = name;
    if (description) updateData.description = description;
    if (duration) updateData.duration = duration;
    if (requirements) updateData.requirements = requirements;
    if (faculty) updateData.faculty = faculty;
    if (seats) {
      const newSeats = parseInt(seats);
      const currentSeats = course.seats;
      updateData.seats = newSeats;
      updateData.availableSeats = course.availableSeats + (newSeats - currentSeats);
    }
    if (status) updateData.status = status;
    if (minimumGrades) updateData.minimumGrades = minimumGrades;
    if (applicationDeadline) updateData.applicationDeadline = new Date(applicationDeadline);

    await db.collection('courses').doc(id).update(updateData);

    res.json(successResponse(
      { course: { id, ...updateData } },
      'Course updated successfully'
    ));
  } catch (error) {
    console.error('Update course error:', error);
    res.status(500).json(errorResponse('Failed to update course', error.message));
  }
};

// Delete course with enhanced checks
const deleteCourse = async (req, res) => {
  try {
    const { uid } = req.user;
    const { id } = req.params;

    // Verify the course belongs to this institute
    const courseDoc = await db.collection('courses').doc(id).get();
    
    if (!courseDoc.exists) {
      return res.status(404).json(errorResponse('Course not found'));
    }

    const course = courseDoc.data();
    
    if (course.instituteId !== uid) {
      return res.status(403).json(errorResponse('Access denied. You do not own this course.'));
    }

    // Check if there are any applications for this course
    const applicationsSnapshot = await db.collection('applications')
      .where('courseId', '==', id)
      .get();

    if (!applicationsSnapshot.empty) {
      return res.status(400).json(errorResponse('Cannot delete course with existing applications'));
    }

    await db.collection('courses').doc(id).delete();

    // Update institution course count
    const institutionDoc = await db.collection('users').doc(uid).get();
    if (institutionDoc.exists) {
      const institutionData = institutionDoc.data();
      await db.collection('institutions').doc(uid).update({
        totalCourses: Math.max((institutionData.totalCourses || 1) - 1, 0),
        updatedAt: new Date()
      });
    }

    res.json(successResponse(null, 'Course deleted successfully'));
  } catch (error) {
    console.error('Delete course error:', error);
    res.status(500).json(errorResponse('Failed to delete course', error.message));
  }
};

// Get applications for institute courses with enhanced filtering
const getApplications = async (req, res) => {
  try {
    const { uid } = req.user;
    const { courseId, status, page = 1, limit = 10 } = req.query;

    let query = db.collection('applications')
      .where('instituteId', '==', uid);

    if (courseId) query = query.where('courseId', '==', courseId);
    if (status) query = query.where('status', '==', status);

    const snapshot = await query
      .orderBy('appliedAt', 'desc')
      .limit(parseInt(limit) * parseInt(page))
      .get();
    
    const applications = await Promise.all(
      snapshot.docs.slice((page - 1) * limit, page * limit).map(async (doc) => {
        const appData = doc.data();
        const studentDoc = await db.collection('users').doc(appData.studentId).get();
        const courseDoc = await db.collection('courses').doc(appData.courseId).get();
        const transcriptDoc = await db.collection('transcripts').doc(appData.studentId).get();
        
        return {
          id: doc.id,
          ...appData,
          appliedAt: appData.appliedAt?.toDate?.() || appData.appliedAt,
          student: studentDoc.exists ? studentDoc.data() : null,
          course: courseDoc.exists ? courseDoc.data() : null,
          transcript: transcriptDoc.exists ? transcriptDoc.data() : null
        };
      })
    );

    const totalApplications = snapshot.size;

    res.json(successResponse({ 
      applications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalApplications,
        pages: Math.ceil(totalApplications / limit)
      }
    }, 'Applications retrieved successfully'));
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json(errorResponse('Failed to get applications', error.message));
  }
};

// Update application status with enhanced validation
const updateApplicationStatus = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { status, notes } = req.body;
    const { uid } = req.user;

    const applicationDoc = await db.collection('applications').doc(applicationId).get();
    if (!applicationDoc.exists) {
      return res.status(404).json(errorResponse('Application not found'));
    }

    const application = applicationDoc.data();

    // Verify the application belongs to this institute
    if (application.instituteId !== uid) {
      return res.status(403).json(errorResponse('Access denied. This application does not belong to your institution.'));
    }

    // Check if student is qualified before admitting
    if (status === 'admitted' && !application.isQualified) {
      return res.status(400).json(errorResponse(
        'Cannot admit unqualified student',
        'This student does not meet the course requirements'
      ));
    }

    // Check available seats if admitting
    if (status === 'admitted') {
      const courseDoc = await db.collection('courses').doc(application.courseId).get();
      if (courseDoc.exists) {
        const course = courseDoc.data();
        if (course.availableSeats <= 0) {
          return res.status(400).json(errorResponse(
            'No available seats',
            'Cannot admit student - no available seats in this course'
          ));
        }
      }
    }

    const updateData = {
      status,
      updatedAt: new Date()
    };

    if (notes) {
      updateData.notes = notes;
    }

    if (status === 'admitted') {
      updateData.admittedAt = new Date();
      
      // Decrease available seats
      const courseDoc = await db.collection('courses').doc(application.courseId).get();
      if (courseDoc.exists) {
        const course = courseDoc.data();
        await db.collection('courses').doc(application.courseId).update({
          availableSeats: Math.max((course.availableSeats || 0) - 1, 0),
          updatedAt: new Date()
        });
      }
    } else if (status === 'rejected') {
      updateData.rejectedAt = new Date();
    }

    await db.collection('applications').doc(applicationId).update(updateData);

    // Send notification to student
    await applicationStatusChanged(
      application.studentId,
      applicationId,
      application.courseName,
      status,
      notes || ''
    );

    res.json(successResponse(null, `Application ${status} successfully`));
  } catch (error) {
    console.error('Update application status error:', error);
    res.status(500).json(errorResponse('Failed to update application status', error.message));
  }
};

// Get application statistics with enhanced metrics
const getApplicationStats = async (req, res) => {
  try {
    const { uid } = req.user;

    const [applicationsSnapshot, coursesSnapshot, institutionDoc] = await Promise.all([
      db.collection('applications').where('instituteId', '==', uid).get(),
      db.collection('courses').where('instituteId', '==', uid).get(),
      db.collection('users').doc(uid).get()
    ]);

    const applications = applicationsSnapshot.docs.map(doc => doc.data());
    const courses = coursesSnapshot.docs.map(doc => doc.data());

    const stats = {
      totalApplications: applications.length,
      applicationsByStatus: {
        pending: applications.filter(app => app.status === 'pending').length,
        admitted: applications.filter(app => app.status === 'admitted').length,
        rejected: applications.filter(app => app.status === 'rejected').length,
        accepted: applications.filter(app => app.status === 'accepted').length
      },
      applicationsByCourse: {},
      qualificationStats: {
        qualified: applications.filter(app => app.isQualified === true).length,
        unqualified: applications.filter(app => app.isQualified === false).length
      },
      totalCourses: courses.length,
      activeCourses: courses.filter(course => course.status === 'active').length,
      totalSeats: courses.reduce((sum, course) => sum + (course.seats || 0), 0),
      filledSeats: courses.reduce((sum, course) => sum + ((course.seats || 0) - (course.availableSeats || 0)), 0),
      admissionRate: applications.length > 0 ? 
        (applications.filter(app => app.status === 'admitted').length / applications.length * 100).toFixed(1) : 0
    };

    // Count applications per course
    coursesSnapshot.docs.forEach(courseDoc => {
      const courseId = courseDoc.id;
      const courseApplications = applicationsSnapshot.docs.filter(
        doc => doc.data().courseId === courseId
      );
      stats.applicationsByCourse[courseId] = {
        courseName: courseDoc.data().name,
        count: courseApplications.length,
        qualified: courseApplications.filter(doc => doc.data().isQualified === true).length,
        admitted: courseApplications.filter(doc => doc.data().status === 'admitted').length,
        availableSeats: courseDoc.data().availableSeats || 0
      };
    });

    res.json(successResponse({ stats }, 'Application statistics retrieved successfully'));
  } catch (error) {
    console.error('Get application stats error:', error);
    res.status(500).json(errorResponse('Failed to get application statistics', error.message));
  }
};

// Get institute dashboard data with enhanced metrics
const getInstituteDashboard = async (req, res) => {
  try {
    const { uid } = req.user;

    const [coursesSnapshot, applicationsSnapshot, institutionDoc, institutionDetailsDoc] = await Promise.all([
      db.collection('courses').where('instituteId', '==', uid).get(),
      db.collection('applications').where('instituteId', '==', uid).get(),
      db.collection('users').doc(uid).get(),
      db.collection('institutions').doc(uid).get()
    ]);

    const applications = applicationsSnapshot.docs.map(doc => doc.data());
    const courses = coursesSnapshot.docs.map(doc => doc.data());

    const stats = {
      totalCourses: courses.length,
      totalApplications: applications.length,
      pendingApplications: applications.filter(app => app.status === 'pending').length,
      admittedStudents: applications.filter(app => app.status === 'admitted').length,
      qualifiedApplications: applications.filter(app => app.isQualified === true).length,
      totalSeats: courses.reduce((sum, course) => sum + (course.seats || 0), 0),
      availableSeats: courses.reduce((sum, course) => sum + (course.availableSeats || 0), 0),
      instituteStatus: institutionDoc.exists ? institutionDoc.data().status : 'unknown',
      approvalRate: applications.length > 0 ? 
        (applications.filter(app => app.status === 'admitted').length / applications.length * 100).toFixed(1) : 0
    };

    // Recent applications (last 10)
    const recentApplications = await db.collection('applications')
      .where('instituteId', '==', uid)
      .orderBy('appliedAt', 'desc')
      .limit(10)
      .get();

    const recentAppsData = await Promise.all(
      recentApplications.docs.map(async (doc) => {
        const appData = doc.data();
        const studentDoc = await db.collection('users').doc(appData.studentId).get();
        const courseDoc = await db.collection('courses').doc(appData.courseId).get();
        
        return {
          id: doc.id,
          ...appData,
          appliedAt: appData.appliedAt?.toDate?.() || appData.appliedAt,
          student: studentDoc.exists ? studentDoc.data() : null,
          course: courseDoc.exists ? courseDoc.data() : null
        };
      })
    );

    // Popular courses (by application count)
    const popularCourses = courses
      .sort((a, b) => (b.applicationCount || 0) - (a.applicationCount || 0))
      .slice(0, 5)
      .map(course => ({
        name: course.name,
        applications: course.applicationCount || 0,
        availableSeats: course.availableSeats || 0
      }));

    res.json(successResponse(
      { 
        stats,
        recentApplications: recentAppsData,
        popularCourses,
        institution: institutionDetailsDoc.exists ? institutionDetailsDoc.data() : null
      },
      'Institute dashboard data retrieved successfully'
    ));
  } catch (error) {
    console.error('Get institute dashboard error:', error);
    res.status(500).json(errorResponse('Failed to get dashboard data', error.message));
  }
};

// Update institute profile
const updateInstituteProfile = async (req, res) => {
  try {
    const { uid } = req.user;
    const updateData = req.body;

    if (!uid) {
      return res.status(401).json(errorResponse('Authentication required'));
    }

    // Validate update data
    const allowedFields = ['name', 'phone', 'address', 'website', 'description', 'logo'];
    const filteredData = {};
    
    Object.keys(updateData).forEach(key => {
      if (allowedFields.includes(key)) {
        filteredData[key] = updateData[key];
      }
    });

    if (Object.keys(filteredData).length === 0) {
      return res.status(400).json(errorResponse('No valid fields to update'));
    }

    // Update in users collection
    await db.collection('users').doc(uid).update({
      ...filteredData,
      updatedAt: new Date()
    });

    // Update in institutions collection
    await db.collection('institutions').doc(uid).update({
      ...filteredData,
      updatedAt: new Date()
    });

    // Get updated data
    const updatedUserDoc = await db.collection('users').doc(uid).get();
    const updatedInstitutionDoc = await db.collection('institutions').doc(uid).get();

    const responseData = {
      ...updatedUserDoc.data(),
      ...updatedInstitutionDoc.data()
    };

    res.json(successResponse(
      { institution: responseData },
      'Institute profile updated successfully'
    ));
  } catch (error) {
    console.error('Update institute profile error:', error);
    res.status(500).json(errorResponse('Failed to update profile', error.message));
  }
};

module.exports = { 
  addCourse, 
  getCourses, 
  updateCourse, 
  deleteCourse, 
  getApplications, 
  updateApplicationStatus,
  getApplicationStats,
  getInstituteDashboard,
  updateInstituteProfile
};