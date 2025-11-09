// services/instituteApi.js
import api from './api';

export const getInstituteStats = () => api.get('/institute/stats');
export const getInstituteCourses = () => api.get('/institute/courses');
export const addCourse = (courseData) => api.post('/institute/courses', courseData);
export const updateCourse = (courseId, courseData) => api.patch(`/institute/courses/${courseId}`, courseData);
export const deleteCourse = (courseId) => api.delete(`/institute/courses/${courseId}`);
export const getInstituteApplications = () => api.get('/institute/applications');
export const updateApplicationStatus = (applicationId, status) => api.patch(`/institute/applications/${applicationId}`, { status });