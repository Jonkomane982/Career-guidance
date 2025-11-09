import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import './Institute.css';

const InstituteDashboard = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const response = await apiService.getDashboard();
      if (response.success) {
        setDashboardData(response.data);
      } else {
        setError('Failed to load dashboard data');
      }
    } catch (err) {
      setError('Error loading dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return 'success';
      case 'pending': return 'warning';
      case 'suspended': return 'error';
      default: return 'info';
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading your dashboard..." />;
  }

  if (error) {
    return (
      <div className="error-state">
        <h3>Error Loading Dashboard</h3>
        <p>{error}</p>
        <button onClick={loadDashboardData} className="btn btn-primary">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="institute-dashboard">
      <div className="dashboard-header">
        <h1>Welcome, {user?.institutionName || user?.name}!</h1>
        <p>Manage your courses and student applications</p>
        
        {user?.status !== 'approved' && (
          <div className="approval-banner warning">
            <h3>⏳ Account Pending Approval</h3>
            <p>Your institution account is awaiting admin approval. You'll have full access once approved.</p>
          </div>
        )}
      </div>

      {/* Quick Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">📚</div>
          <div className="stat-content">
            <h3>{dashboardData?.stats?.totalCourses || 0}</h3>
            <p>Total Courses</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📝</div>
          <div className="stat-content">
            <h3>{dashboardData?.stats?.totalApplications || 0}</h3>
            <p>Total Applications</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">⏳</div>
          <div className="stat-content">
            <h3>{dashboardData?.stats?.pendingApplications || 0}</h3>
            <p>Pending Applications</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">🎓</div>
          <div className="stat-content">
            <h3>{dashboardData?.stats?.admittedStudents || 0}</h3>
            <p>Admitted Students</p>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        {/* Recent Applications */}
        <div className="dashboard-section">
          <div className="section-header">
            <h2>Recent Applications</h2>
            <a href="/institute/applications" className="view-all">View All</a>
          </div>
          
          {dashboardData?.recentApplications?.length > 0 ? (
            <div className="applications-list">
              {dashboardData.recentApplications.slice(0, 5).map((application) => (
                <div key={application.id} className="application-card">
                  <div className="application-main">
                    <div className="application-info">
                      <h4>{application.student?.name || 'Student'}</h4>
                      <p>{application.course?.name || 'Course'}</p>
                      <span className={`status-badge ${getStatusColor(application.status)}`}>
                        {application.status}
                      </span>
                    </div>
                    <div className="application-meta">
                      <span className="applied-date">
                        Applied: {new Date(application.appliedAt).toLocaleDateString()}
                      </span>
                      {application.isQualified && (
                        <span className="qualified-badge">✅ Qualified</span>
                      )}
                    </div>
                  </div>
                  <div className="application-actions">
                    <button className="btn btn-outline btn-small">Review</button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No applications yet</p>
              <a href="/institute/courses" className="btn btn-primary">
                Manage Courses
              </a>
            </div>
          )}
        </div>

        {/* Popular Courses */}
        <div className="dashboard-section">
          <div className="section-header">
            <h2>Popular Courses</h2>
            <a href="/institute/courses" className="view-all">Manage Courses</a>
          </div>
          
          {dashboardData?.popularCourses?.length > 0 ? (
            <div className="courses-list">
              {dashboardData.popularCourses.slice(0, 3).map((course) => (
                <div key={course.name} className="course-item">
                  <div className="course-info">
                    <h4>{course.name}</h4>
                    <p>{course.applications} applications</p>
                  </div>
                  <div className="course-stats">
                    <span className="seats-available">
                      {course.availableSeats} seats available
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No courses added yet</p>
              <a href="/institute/courses/new" className="btn btn-primary">
                Add First Course
              </a>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="dashboard-section">
          <h2>Quick Actions</h2>
          <div className="action-grid">
            <a href="/institute/courses/new" className="action-card">
              <div className="action-icon">➕</div>
              <h4>Add Course</h4>
              <p>Create new course offering</p>
            </a>

            <a href="/institute/applications" className="action-card">
              <div className="action-icon">📋</div>
              <h4>Review Applications</h4>
              <p>Manage student applications</p>
            </a>

            <a href="/institute/profile" className="action-card">
              <div className="action-icon">🏫</div>
              <h4>Institute Profile</h4>
              <p>Update institution details</p>
            </a>

            <a href="/institute/analytics" className="action-card">
              <div className="action-icon">📊</div>
              <h4>View Analytics</h4>
              <p>See application statistics</p>
            </a>
          </div>
        </div>

        {/* Institution Information */}
        {dashboardData?.institution && (
          <div className="dashboard-section">
            <h2>Institution Information</h2>
            <div className="institution-info">
              <div className="info-grid">
                <div className="info-item">
                  <label>Status:</label>
                  <span className={`status-badge ${getStatusColor(dashboardData.institution.status)}`}>
                    {dashboardData.institution.status}
                  </span>
                </div>
                <div className="info-item">
                  <label>Email:</label>
                  <span>{dashboardData.institution.email}</span>
                </div>
                <div className="info-item">
                  <label>Phone:</label>
                  <span>{dashboardData.institution.phone || 'Not provided'}</span>
                </div>
                <div className="info-item">
                  <label>Approved On:</label>
                  <span>
                    {dashboardData.institution.approvedAt 
                      ? new Date(dashboardData.institution.approvedAt).toLocaleDateString()
                      : 'Pending approval'
                    }
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InstituteDashboard;