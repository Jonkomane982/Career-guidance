import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const Navbar = () => {
  const { isAuthenticated, userRole, userStatus } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return null;
  }

  const getNavItems = () => {
    const baseItems = [
      { path: '/dashboard', label: 'Dashboard', icon: '📊' }
    ];

    switch (userRole) {
      case 'admin':
        return [
          ...baseItems,
          { path: '/admin/institutions', label: 'Manage Institutions', icon: '🏫' },
          { path: '/admin/reports', label: 'System Reports', icon: '📈' }
        ];
      case 'institute':
        return [
          ...baseItems,
          { path: '/institute/courses', label: 'Manage Courses', icon: '📚' },
          { path: '/institute/applications', label: 'View Applications', icon: '📝' }
        ];
      case 'student':
        return [
          ...baseItems,
          { path: '/student/apply', label: 'Apply for Courses', icon: '🎓' },
          { path: '/student/admissions', label: 'My Admissions', icon: '✅' },
          { path: '/student/jobs', label: 'Job Portal', icon: '💼' }
        ];
      case 'company':
        return [
          ...baseItems,
          { path: '/company/post-job', label: 'Post Job', icon: '➕' },
          { path: '/company/applicants', label: 'View Applicants', icon: '👥' }
        ];
      default:
        return baseItems;
    }
  };

  const navItems = getNavItems();

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex space-x-8">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${
                  location.pathname === item.path
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
          
          {userStatus === 'pending' && (
            <div className="flex items-center">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                ⏳ Pending Approval
              </span>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;