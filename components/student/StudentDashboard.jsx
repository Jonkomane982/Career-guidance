import React, { useState, useEffect } from 'react';
import { apiService } from '../../services/api';

const StudentDashboard = () => {
  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [dashboardRes, applicationsRes] = await Promise.all([
        apiService.student.getDashboard(),
        apiService.student.getApplications()
      ]);

      if (dashboardRes.success) {
        setStats(dashboardRes.data.stats);
      }

      if (applicationsRes.success) {
        setApplications(applicationsRes.data.applications);
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Student Dashboard</h1>
      
      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Applications</h3>
            <p className="text-3xl font-bold text-blue-600">{stats.totalApplications}</p>
            <p className="text-sm text-gray-500">
              {stats.pendingApplications} pending
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Admissions</h3>
            <p className="text-3xl font-bold text-green-600">{stats.admittedApplications}</p>
            <p className="text-sm text-gray-500">Accepted offers</p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Jobs</h3>
            <p className="text-3xl font-bold text-purple-600">{stats.availableJobs}</p>
            <p className="text-sm text-gray-500">Available positions</p>
          </div>
        </div>
      )}

      {/* Recent Applications */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="px-6 py-4 border-b">
          <h2 className="text-xl font-semibold">Recent Applications</h2>
        </div>
        <div className="p-6">
          {applications.length > 0 ? (
            <div className="space-y-4">
              {applications.slice(0, 5).map((application) => (
                <div key={application.id} className="flex justify-between items-center p-4 border rounded-lg">
                  <div>
                    <h3 className="font-semibold">{application.courseName}</h3>
                    <p className="text-gray-600">{application.instituteName}</p>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      application.status === 'admitted' ? 'bg-green-100 text-green-800' :
                      application.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {application.status}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">
                      Applied: {new Date(application.appliedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">
              No applications yet. Start by exploring available courses!
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;