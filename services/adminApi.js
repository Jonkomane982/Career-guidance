// services/adminApi.js
import api from './api';

export const getAdminStats = () => api.get('/admin/stats');
export const getPendingApprovals = () => api.get('/admin/users?status=pending');
export const getUsers = (params = {}) => api.get('/admin/users', { params });
export const approveUser = (userId) => api.patch(`/admin/users/${userId}/approve`);
export const suspendUser = (userId) => api.patch(`/admin/users/${userId}/suspend`);
export const getPlatformAnalytics = (timeRange = '30days') => 
  api.get(`/admin/analytics?range=${timeRange}`);