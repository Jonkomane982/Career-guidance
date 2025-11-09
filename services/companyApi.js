// services/companyApi.js
import api from './api';

export const getCompanyStats = () => api.get('/company/stats');
export const getCompanyJobs = () => api.get('/company/jobs');
export const postJob = (jobData) => api.post('/company/jobs', jobData);
export const getJobApplicants = (jobId) => api.get(`/company/jobs/${jobId}/applicants`);