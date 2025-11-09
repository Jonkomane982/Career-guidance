import React from 'react';
import { useAuthContext } from '../contexts/AuthContext';
import StudentDashboard from '../components/student/StudentDashboard';
import InstituteDashboard from '../components/institute/InstituteDashboard';
import CompanyDashboard from '../components/company/CompanyDashboard';
import AdminDashboard from '../components/admin/AdminDashboard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import './Dashboard.css';

const Dashboard = () => {
  const { user, loading } = useAuthContext();

  if (loading) {
    return <LoadingSpinner text="Loading dashboard..." />;
  }

  const renderDashboard = () => {
    switch (user?.role) {
      case 'student':
        return <StudentDashboard />;
      case 'institute':
        return <InstituteDashboard />;
      case 'company':
        return <CompanyDashboard />;
      case 'admin':
        return <AdminDashboard />;
      default:
        return <div>Unknown user role</div>;
    }
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Welcome back, {user?.name}!</h1>
        <p>Here's what's happening today.</p>
      </div>
      {renderDashboard()}
    </div>
  );
};

export default Dashboard;