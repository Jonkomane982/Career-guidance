// backend/routes/publicRoutes.js
const express = require('express');
const { db } = require('../config/firebase');
const { successResponse, errorResponse } = require('../utils/helpers');

const router = express.Router();

// Get all active courses from APPROVED institutions only
router.get('/courses', async (req, res) => {
  try {
    console.log('📚 Fetching public courses from approved institutions...');
    
    // Get ONLY approved institutions
    const approvedInstitutionsSnapshot = await db.collection('users')
      .where('role', '==', 'institute')
      .where('status', '==', 'approved')
      .get();

    const approvedInstitutionIds = approvedInstitutionsSnapshot.docs.map(doc => doc.id);
    console.log(`✅ Found ${approvedInstitutionIds.length} approved institutions`);

    if (approvedInstitutionIds.length === 0) {
      return res.json(successResponse(
        { courses: [] },
        'No approved institutions found'
      ));
    }

    // Get all active courses
    const coursesSnapshot = await db.collection('courses')
      .where('status', '==', 'active')
      .get();

    const allCourses = coursesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt,
      updatedAt: doc.data().updatedAt?.toDate?.() || doc.data().updatedAt
    }));

    console.log(`📚 Found ${allCourses.length} total active courses`);

    // Filter courses to ONLY include those from APPROVED institutions
    const approvedCourses = allCourses.filter(course => 
      approvedInstitutionIds.includes(course.instituteId)
    );

    console.log(`✅ ${approvedCourses.length} courses from approved institutions`);

    // Enhance courses with institution data
    const enhancedCourses = await Promise.all(
      approvedCourses.map(async (course) => {
        try {
          const institutionDoc = await db.collection('users').doc(course.instituteId).get();
          const institutionData = institutionDoc.data();
          
          return {
            ...course,
            institutionName: institutionData?.institutionName || institutionData?.name || 'Unknown Institution',
            instituteName: institutionData?.institutionName || institutionData?.name || 'Unknown Institution',
            institutionStatus: institutionData?.status || 'unknown',
            isFromApprovedInstitution: true
          };
        } catch (error) {
          console.error(`Error fetching institution data for course ${course.id}:`, error);
          return {
            ...course,
            institutionName: 'Unknown Institution',
            instituteName: 'Unknown Institution',
            institutionStatus: 'unknown',
            isFromApprovedInstitution: false
          };
        }
      })
    );

    // Final filter to ensure only courses from approved institutions
    const finalCourses = enhancedCourses.filter(course => course.isFromApprovedInstitution);

    res.json(successResponse(
      { courses: finalCourses },
      'Courses from approved institutions retrieved successfully'
    ));

  } catch (error) {
    console.error('❌ Error fetching public courses:', error);
    res.status(500).json(errorResponse('Failed to fetch courses', error.message));
  }
});

// Get all APPROVED institutions only
router.get('/institutions', async (req, res) => {
  try {
    console.log('🏫 Fetching approved institutions...');
    
    const institutionsSnapshot = await db.collection('users')
      .where('role', '==', 'institute')
      .where('status', '==', 'approved')
      .get();

    const institutions = await Promise.all(
      institutionsSnapshot.docs.map(async (doc) => {
        const institutionData = doc.data();
        
        // Get additional institution details from institutions collection
        let institutionDetails = {};
        try {
          const institutionDoc = await db.collection('institutions').doc(doc.id).get();
          if (institutionDoc.exists) {
            institutionDetails = institutionDoc.data();
          }
        } catch (error) {
          console.error(`Error fetching institution details for ${doc.id}:`, error);
        }

        // Get course count for this institution
        let courseCount = 0;
        try {
          const coursesSnapshot = await db.collection('courses')
            .where('instituteId', '==', doc.id)
            .where('status', '==', 'active')
            .get();
          courseCount = coursesSnapshot.size;
        } catch (error) {
          console.error(`Error counting courses for institution ${doc.id}:`, error);
        }

        return {
          id: doc.id,
          ...institutionData,
          ...institutionDetails,
          courseCount: courseCount,
          createdAt: institutionData.createdAt?.toDate?.() || institutionData.createdAt,
          updatedAt: institutionData.updatedAt?.toDate?.() || institutionData.updatedAt,
          approvedAt: institutionData.approvedAt?.toDate?.() || institutionData.approvedAt
        };
      })
    );

    console.log(`✅ Found ${institutions.length} approved institutions`);

    res.json(successResponse(
      { institutions },
      'Approved institutions retrieved successfully'
    ));

  } catch (error) {
    console.error('❌ Error fetching approved institutions:', error);
    res.status(500).json(errorResponse('Failed to fetch institutions', error.message));
  }
});

// Get all active jobs from APPROVED companies only
router.get('/jobs', async (req, res) => {
  try {
    console.log('💼 Fetching public jobs from approved companies...');
    
    // Get ONLY approved companies
    const approvedCompaniesSnapshot = await db.collection('users')
      .where('role', '==', 'company')
      .where('status', '==', 'approved')
      .get();

    const approvedCompanyIds = approvedCompaniesSnapshot.docs.map(doc => doc.id);
    console.log(`✅ Found ${approvedCompanyIds.length} approved companies`);

    if (approvedCompanyIds.length === 0) {
      return res.json(successResponse(
        { jobs: [] },
        'No approved companies found'
      ));
    }

    // Get all active jobs with deadline in future
    const now = new Date();
    const jobsSnapshot = await db.collection('jobs')
      .where('status', '==', 'active')
      .get();

    const allJobs = jobsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      postedAt: doc.data().postedAt?.toDate?.() || doc.data().postedAt,
      deadline: doc.data().deadline?.toDate?.() || doc.data().deadline,
      updatedAt: doc.data().updatedAt?.toDate?.() || doc.data().updatedAt
    }));

    console.log(`💼 Found ${allJobs.length} total active jobs`);

    // Filter jobs to ONLY include those from APPROVED companies
    const approvedJobs = allJobs.filter(job => 
      approvedCompanyIds.includes(job.companyId) && 
      new Date(job.deadline) > now // Also filter by deadline
    );

    console.log(`✅ ${approvedJobs.length} jobs from approved companies with valid deadlines`);

    // Enhance jobs with company data
    const enhancedJobs = await Promise.all(
      approvedJobs.map(async (job) => {
        try {
          const companyDoc = await db.collection('users').doc(job.companyId).get();
          const companyData = companyDoc.data();
          
          // Get company details from companies collection
          let companyDetails = {};
          try {
            const companyDetailDoc = await db.collection('companies').doc(job.companyId).get();
            if (companyDetailDoc.exists) {
              companyDetails = companyDetailDoc.data();
            }
          } catch (error) {
            console.error(`Error fetching company details for ${job.companyId}:`, error);
          }

          return {
            ...job,
            companyName: companyData?.companyName || companyData?.name || 'Unknown Company',
            companyEmail: companyData?.email,
            companyPhone: companyData?.phone,
            companyAddress: companyData?.address,
            companyStatus: companyData?.status || 'unknown',
            ...companyDetails,
            isFromApprovedCompany: true,
            isActive: new Date(job.deadline) > now
          };
        } catch (error) {
          console.error(`Error fetching company data for job ${job.id}:`, error);
          return {
            ...job,
            companyName: 'Unknown Company',
            companyStatus: 'unknown',
            isFromApprovedCompany: false,
            isActive: new Date(job.deadline) > now
          };
        }
      })
    );

    // Final filter to ensure only jobs from approved companies
    const finalJobs = enhancedJobs.filter(job => job.isFromApprovedCompany && job.isActive);

    res.json(successResponse(
      { jobs: finalJobs },
      'Jobs from approved companies retrieved successfully'
    ));

  } catch (error) {
    console.error('❌ Error fetching public jobs:', error);
    res.status(500).json(errorResponse('Failed to fetch jobs', error.message));
  }
});

// Get institution details by ID (only if approved)
router.get('/institutions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(`🏫 Fetching institution details for: ${id}`);

    // Check if institution exists and is approved
    const institutionDoc = await db.collection('users').doc(id).get();
    if (!institutionDoc.exists) {
      return res.status(404).json(errorResponse('Institution not found'));
    }

    const institutionData = institutionDoc.data();
    
    if (institutionData.role !== 'institute' || institutionData.status !== 'approved') {
      return res.status(403).json(errorResponse('Institution not approved or not found'));
    }

    // Get additional institution details
    let institutionDetails = {};
    try {
      const institutionDetailDoc = await db.collection('institutions').doc(id).get();
      if (institutionDetailDoc.exists) {
        institutionDetails = institutionDetailDoc.data();
      }
    } catch (error) {
      console.error(`Error fetching institution details for ${id}:`, error);
    }

    // Get active courses for this institution
    let courses = [];
    try {
      const coursesSnapshot = await db.collection('courses')
        .where('instituteId', '==', id)
        .where('status', '==', 'active')
        .get();
      
      courses = coursesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt
      }));
    } catch (error) {
      console.error(`Error fetching courses for institution ${id}:`, error);
    }

    const responseData = {
      id: id,
      ...institutionData,
      ...institutionDetails,
      courses: courses,
      courseCount: courses.length,
      createdAt: institutionData.createdAt?.toDate?.() || institutionData.createdAt,
      approvedAt: institutionData.approvedAt?.toDate?.() || institutionData.approvedAt
    };

    res.json(successResponse(
      { institution: responseData },
      'Institution details retrieved successfully'
    ));

  } catch (error) {
    console.error('❌ Error fetching institution details:', error);
    res.status(500).json(errorResponse('Failed to fetch institution details', error.message));
  }
});

// Get company details by ID (only if approved)
router.get('/companies/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(`💼 Fetching company details for: ${id}`);

    // Check if company exists and is approved
    const companyDoc = await db.collection('users').doc(id).get();
    if (!companyDoc.exists) {
      return res.status(404).json(errorResponse('Company not found'));
    }

    const companyData = companyDoc.data();
    
    if (companyData.role !== 'company' || companyData.status !== 'approved') {
      return res.status(403).json(errorResponse('Company not approved or not found'));
    }

    // Get additional company details
    let companyDetails = {};
    try {
      const companyDetailDoc = await db.collection('companies').doc(id).get();
      if (companyDetailDoc.exists) {
        companyDetails = companyDetailDoc.data();
      }
    } catch (error) {
      console.error(`Error fetching company details for ${id}:`, error);
    }

    // Get active jobs for this company
    let jobs = [];
    try {
      const now = new Date();
      const jobsSnapshot = await db.collection('jobs')
        .where('companyId', '==', id)
        .where('status', '==', 'active')
        .get();
      
      jobs = jobsSnapshot.docs.map(doc => {
        const jobData = doc.data();
        return {
          id: doc.id,
          ...jobData,
          postedAt: jobData.postedAt?.toDate?.() || jobData.postedAt,
          deadline: jobData.deadline?.toDate?.() || jobData.deadline,
          isActive: new Date(jobData.deadline) > now
        };
      }).filter(job => job.isActive);
    } catch (error) {
      console.error(`Error fetching jobs for company ${id}:`, error);
    }

    const responseData = {
      id: id,
      ...companyData,
      ...companyDetails,
      jobs: jobs,
      jobCount: jobs.length,
      createdAt: companyData.createdAt?.toDate?.() || companyData.createdAt,
      approvedAt: companyData.approvedAt?.toDate?.() || companyData.approvedAt
    };

    res.json(successResponse(
      { company: responseData },
      'Company details retrieved successfully'
    ));

  } catch (error) {
    console.error('❌ Error fetching company details:', error);
    res.status(500).json(errorResponse('Failed to fetch company details', error.message));
  }
});

// Get course details by ID (only if from approved institution)
router.get('/courses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(`📚 Fetching course details for: ${id}`);

    const courseDoc = await db.collection('courses').doc(id).get();
    if (!courseDoc.exists) {
      return res.status(404).json(errorResponse('Course not found'));
    }

    const courseData = courseDoc.data();
    
    // Check if the institution is approved
    const institutionDoc = await db.collection('users').doc(courseData.instituteId).get();
    if (!institutionDoc.exists || institutionDoc.data().status !== 'approved') {
      return res.status(403).json(errorResponse('Course not available - institution not approved'));
    }

    const institutionData = institutionDoc.data();

    // Get institution details
    let institutionDetails = {};
    try {
      const institutionDetailDoc = await db.collection('institutions').doc(courseData.instituteId).get();
      if (institutionDetailDoc.exists) {
        institutionDetails = institutionDetailDoc.data();
      }
    } catch (error) {
      console.error(`Error fetching institution details for ${courseData.instituteId}:`, error);
    }

    const responseData = {
      id: id,
      ...courseData,
      institutionName: institutionData?.institutionName || institutionData?.name || 'Unknown Institution',
      institutionEmail: institutionData?.email,
      institutionPhone: institutionData?.phone,
      institutionAddress: institutionData?.address,
      ...institutionDetails,
      createdAt: courseData.createdAt?.toDate?.() || courseData.createdAt,
      updatedAt: courseData.updatedAt?.toDate?.() || courseData.updatedAt
    };

    res.json(successResponse(
      { course: responseData },
      'Course details retrieved successfully'
    ));

  } catch (error) {
    console.error('❌ Error fetching course details:', error);
    res.status(500).json(errorResponse('Failed to fetch course details', error.message));
  }
});

// Get job details by ID (only if from approved company)
router.get('/jobs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(`💼 Fetching job details for: ${id}`);

    const jobDoc = await db.collection('jobs').doc(id).get();
    if (!jobDoc.exists) {
      return res.status(404).json(errorResponse('Job not found'));
    }

    const jobData = jobDoc.data();
    
    // Check if the company is approved
    const companyDoc = await db.collection('users').doc(jobData.companyId).get();
    if (!companyDoc.exists || companyDoc.data().status !== 'approved') {
      return res.status(403).json(errorResponse('Job not available - company not approved'));
    }

    const companyData = companyDoc.data();

    // Check if job is still active
    const now = new Date();
    if (new Date(jobData.deadline) <= now) {
      return res.status(403).json(errorResponse('Job has expired'));
    }

    // Get company details
    let companyDetails = {};
    try {
      const companyDetailDoc = await db.collection('companies').doc(jobData.companyId).get();
      if (companyDetailDoc.exists) {
        companyDetails = companyDetailDoc.data();
      }
    } catch (error) {
      console.error(`Error fetching company details for ${jobData.companyId}:`, error);
    }

    const responseData = {
      id: id,
      ...jobData,
      companyName: companyData?.companyName || companyData?.name || 'Unknown Company',
      companyEmail: companyData?.email,
      companyPhone: companyData?.phone,
      companyAddress: companyData?.address,
      ...companyDetails,
      isActive: new Date(jobData.deadline) > now,
      postedAt: jobData.postedAt?.toDate?.() || jobData.postedAt,
      deadline: jobData.deadline?.toDate?.() || jobData.deadline,
      updatedAt: jobData.updatedAt?.toDate?.() || jobData.updatedAt
    };

    res.json(successResponse(
      { job: responseData },
      'Job details retrieved successfully'
    ));

  } catch (error) {
    console.error('❌ Error fetching job details:', error);
    res.status(500).json(errorResponse('Failed to fetch job details', error.message));
  }
});

// Get platform statistics (public)
router.get('/stats', async (req, res) => {
  try {
    console.log('📊 Fetching public platform statistics...');

    const [
      approvedInstitutionsSnapshot,
      approvedCompaniesSnapshot,
      activeCoursesSnapshot,
      activeJobsSnapshot,
      totalStudentsSnapshot
    ] = await Promise.all([
      // Approved institutions
      db.collection('users')
        .where('role', '==', 'institute')
        .where('status', '==', 'approved')
        .get(),
      
      // Approved companies
      db.collection('users')
        .where('role', '==', 'company')
        .where('status', '==', 'approved')
        .get(),
      
      // Active courses from approved institutions
      db.collection('courses')
        .where('status', '==', 'active')
        .get(),
      
      // Active jobs from approved companies
      db.collection('jobs')
        .where('status', '==', 'active')
        .get(),
      
      // Total students
      db.collection('users')
        .where('role', '==', 'student')
        .get()
    ]);

    // Filter courses to only include those from approved institutions
    const approvedInstitutionIds = approvedInstitutionsSnapshot.docs.map(doc => doc.id);
    const activeCourses = activeCoursesSnapshot.docs.filter(doc => 
      approvedInstitutionIds.includes(doc.data().instituteId)
    );

    // Filter jobs to only include those from approved companies
    const approvedCompanyIds = approvedCompaniesSnapshot.docs.map(doc => doc.id);
    const now = new Date();
    const activeJobs = activeJobsSnapshot.docs.filter(doc => 
      approvedCompanyIds.includes(doc.data().companyId) && 
      new Date(doc.data().deadline) > now
    );

    const stats = {
      approvedInstitutions: approvedInstitutionsSnapshot.size,
      approvedCompanies: approvedCompaniesSnapshot.size,
      activeCourses: activeCourses.length,
      activeJobs: activeJobs.length,
      totalStudents: totalStudentsSnapshot.size,
      lastUpdated: new Date().toISOString()
    };

    console.log('📊 Platform statistics:', stats);

    res.json(successResponse(
      { stats },
      'Platform statistics retrieved successfully'
    ));

  } catch (error) {
    console.error('❌ Error fetching platform statistics:', error);
    res.status(500).json(errorResponse('Failed to fetch platform statistics', error.message));
  }
});

module.exports = router;