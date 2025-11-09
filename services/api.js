import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error.response?.data || error.message);
  }
);

// API service functions
export const apiService = {
  // Auth endpoints
  auth: {
    sendVerification: (email, name) => 
      api.post('/auth/send-verification', { email, name }),
    
    register: (userData) => 
      api.post('/auth/register', userData),
    
    login: (email, password) => 
      api.post('/auth/login', { email, password }),
    
    getProfile: () => 
      api.get('/auth/profile'),
    
    updateProfile: (profileData) => 
      api.put('/auth/profile', profileData),
    
    requestPasswordReset: (email) => 
      api.post('/auth/password-reset', { email }),
  },

  // Student endpoints
  student: {
    getApplications: () => 
      api.get('/student/applications'),
    
    applyForCourse: (applicationData) => 
      api.post('/student/applications', applicationData),
    
    uploadTranscript: (transcriptData) => 
      api.post('/student/transcript', transcriptData),
    
    getJobs: () => 
      api.get('/student/jobs'),
    
    getDashboard: () => 
      api.get('/student/dashboard'),
    
    acceptAdmission: (applicationId) => 
      api.post('/student/admissions/accept', { applicationId }),
  },

  // Institute endpoints
  institute: {
    getCourses: (status) => 
      api.get('/institute/courses', { params: { status } }),
    
    createCourse: (courseData) => 
      api.post('/institute/courses', courseData),
    
    updateCourse: (id, courseData) => 
      api.patch(`/institute/courses/${id}`, courseData),
    
    deleteCourse: (id) => 
      api.delete(`/institute/courses/${id}`),
    
    getApplications: (params) => 
      api.get('/institute/applications', { params }),
    
    updateApplicationStatus: (applicationId, status, notes) => 
      api.patch(`/institute/applications/${applicationId}`, { status, notes }),
    
    getDashboard: () => 
      api.get('/institute/dashboard'),
    
    getApplicationStats: () => 
      api.get('/institute/stats/applications'),
  },

  // Company endpoints
  company: {
    getJobs: (status) => 
      api.get('/company/jobs', { params: { status } }),
    
    postJob: (jobData) => 
      api.post('/company/jobs', jobData),
    
    updateJob: (jobId, jobData) => 
      api.patch(`/company/jobs/${jobId}`, jobData),
    
    closeJob: (jobId) => 
      api.patch(`/company/jobs/${jobId}/close`),
    
    getQualifiedApplicants: (jobId) => 
      api.get(`/company/jobs/${jobId}/applicants`),
    
    getDashboard: () => 
      api.get('/company/dashboard'),
    
    getApplicationStats: () => 
      api.get('/company/stats/applications'),
  },

  // Admin endpoints
  admin: {
    getUsers: (params) => 
      api.get('/admin/users', { params }),
    
    getPendingApprovals: () => 
      api.get('/admin/pending-approvals'),
    
    approveUser: (userId) => 
      api.patch(`/admin/users/${userId}/approve`),
    
    disapproveUser: (userId, reason) => 
      api.patch(`/admin/users/${userId}/disapprove`, { reason }),
    
    suspendUser: (userId, reason) => 
      api.patch(`/admin/users/${userId}/suspend`, { reason }),
    
    deleteUser: (userId, reason) => 
      api.delete(`/admin/users/${userId}`, { data: { reason } }),
    
    getSystemStats: () => 
      api.get('/admin/stats'),
    
    getInstitutionsAndCompanies: () => 
      api.get('/admin/institutions-companies'),
  },

  // Public endpoints
  public: {
    getCourses: () => 
      api.get('/public/courses'),
    
    getInstitutions: () => 
      api.get('/public/institutions'),
    
    getJobs: () => 
      api.get('/public/jobs'),
    
    getInstitutionDetails: (id) => 
      api.get(`/public/institutions/${id}`),
    
    getCompanyDetails: (id) => 
      api.get(`/public/companies/${id}`),
    
    getCourseDetails: (id) => 
      api.get(`/public/courses/${id}`),
    
    getJobDetails: (id) => 
      api.get(`/public/jobs/${id}`),
    
    getPlatformStats: () => 
      api.get('/public/stats'),
  },

  // Notification endpoints
  notifications: {
    getNotifications: (params) => 
      api.get('/notifications', { params }),
    
    markAsRead: (notificationId) => 
      api.patch(`/notifications/${notificationId}/read`),
    
    markAllAsRead: () => 
      api.patch('/notifications/read-all'),
    
    getUnreadCount: () => 
      api.get('/notifications/unread-count'),
  },
};

export default api;