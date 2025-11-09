import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import useApi from '../../hooks/useApi';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const { callApi, loading, error } = useApi();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [statsResponse, approvalsResponse] = await Promise.all([
        callApi(api.admin.getSystemStats),
        callApi(api.admin.getPendingApprovals)
      ]);

      if (statsResponse.success) {
        setStats(statsResponse.data.stats);
      }

      if (approvalsResponse.success) {
        setPendingApprovals(approvalsResponse.data.pendingApprovals);
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const handleApprove = async (userId) => {
    try {
      const response = await callApi(() => api.admin.approveUser(userId));
      if (response.success) {
        // Remove from pending approvals
        setPendingApprovals(prev => prev.filter(approval => approval.id !== userId));
        // Reload stats
        loadDashboardData();
      }
    } catch (error) {
      console.error('Error approving user:', error);
    }
  };

  const handleDisapprove = async (userId, reason = 'Not meeting requirements') => {
    try {
      const response = await callApi(() => api.admin.disapproveUser(userId, { reason }));
      if (response.success) {
        setPendingApprovals(prev => prev.filter(approval => approval.id !== userId));
      }
    } catch (error) {
      console.error('Error disapproving user:', error);
    }
  };

  if (loading && !stats) {
    return (
      <div className="container mx-auto p-4">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600">Manage the platform and review approvals</p>
      </div>

      {error && (
        <div className="alert alert-error mb-6">
          {error}
        </div>
      )}

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="card">
            <div className="card-body text-center">
              <div className="text-3xl font-bold text-green-600">{stats.students}</div>
              <div className="text-gray-600">Students</div>
            </div>
          </div>
          <div className="card">
            <div className="card-body text-center">
              <div className="text-3xl font-bold text-blue-600">{stats.institutes}</div>
              <div className="text-gray-600">Institutions</div>
            </div>
          </div>
          <div className="card">
            <div className="card-body text-center">
              <div className="text-3xl font-bold text-purple-600">{stats.companies}</div>
              <div className="text-gray-600">Companies</div>
            </div>
          </div>
          <div className="card">
            <div className="card-body text-center">
              <div className="text-3xl font-bold text-yellow-600">{stats.pendingApprovals}</div>
              <div className="text-gray-600">Pending Approvals</div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Pending Approvals */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold">Pending Approvals</h3>
          </div>
          <div className="card-body">
            {pendingApprovals.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No pending approvals</p>
            ) : (
              <div className="space-y-4">
                {pendingApprovals.map((approval) => (
                  <div key={approval.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-semibold">{approval.institutionName || approval.companyName}</h4>
                        <p className="text-sm text-gray-600">{approval.email}</p>
                        <p className="text-sm text-gray-500 capitalize">{approval.type}</p>
                      </div>
                      <span className="status-badge status-pending">Pending</span>
                    </div>
                    <div className="flex space-x-2 mt-3">
                      <button
                        onClick={() => handleApprove(approval.id)}
                        className="btn btn-primary btn-sm"
                        disabled={loading}
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleDisapprove(approval.id)}
                        className="btn btn-outline btn-sm"
                        disabled={loading}
                      >
                        Disapprove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="card-footer">
              <Link to="/admin/institutions" className="btn btn-outline w-full">
                View All Institutions & Companies
              </Link>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold">Quick Actions</h3>
          </div>
          <div className="card-body">
            <div className="space-y-3">
              <Link
                to="/admin/institutions"
                className="flex items-center p-3 border rounded-lg hover:bg-gray-50 transition-colors"
              >
                <span className="text-2xl mr-3">🏫</span>
                <div>
                  <div className="font-medium">Manage Institutions</div>
                  <div className="text-sm text-gray-600">View and manage all institutions</div>
                </div>
              </Link>
              
              <Link
                to="/admin/reports"
                className="flex items-center p-3 border rounded-lg hover:bg-gray-50 transition-colors"
              >
                <span className="text-2xl mr-3">📈</span>
                <div>
                  <div className="font-medium">System Reports</div>
                  <div className="text-sm text-gray-600">View platform analytics and reports</div>
                </div>
              </Link>

              <button className="flex items-center p-3 border rounded-lg hover:bg-gray-50 transition-colors w-full text-left">
                <span className="text-2xl mr-3">⚙️</span>
                <div>
                  <div className="font-medium">Platform Settings</div>
                  <div className="text-sm text-gray-600">Configure system settings</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;