import React from 'react';
import { useAuth } from '../../contexts/AuthContext'; // Fixed import path
import { useNotification } from '../../contexts/NotificationContext';

const Header = () => {
  const { user, logout, hasRole } = useAuth();
  const { unreadCount } = useNotification();

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="container mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-8">
            <h1 className="text-xl font-bold text-blue-600">
              Career Guidance Platform
            </h1>
            <nav className="hidden md:flex space-x-6">
              <a href="/" className="text-gray-600 hover:text-blue-600">
                Home
              </a>
              {user && (
                <>
                  {hasRole('student') && (
                    <a href="/student/dashboard" className="text-gray-600 hover:text-blue-600">
                      Dashboard
                    </a>
                  )}
                  {hasRole('institute') && (
                    <a href="/institute/dashboard" className="text-gray-600 hover:text-blue-600">
                      Dashboard
                    </a>
                  )}
                  {hasRole('company') && (
                    <a href="/company/dashboard" className="text-gray-600 hover:text-blue-600">
                      Dashboard
                    </a>
                  )}
                  {hasRole('admin') && (
                    <a href="/admin/dashboard" className="text-gray-600 hover:text-blue-600">
                      Dashboard
                    </a>
                  )}
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center space-x-4">
            {user ? (
              <>
                {/* Notifications */}
                {unreadCount > 0 && (
                  <div className="relative">
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full text-xs w-5 h-5 flex items-center justify-center">
                      {unreadCount}
                    </span>
                    <button className="p-2 text-gray-600 hover:text-blue-600">
                      🔔
                    </button>
                  </div>
                )}

                {/* User menu */}
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-700">
                    Welcome, {user.name}
                  </span>
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                    {user.role}
                  </span>
                  <button
                    onClick={logout}
                    className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="space-x-2">
                <a
                  href="/login"
                  className="px-4 py-2 text-blue-600 border border-blue-600 rounded hover:bg-blue-50"
                >
                  Login
                </a>
                <a
                  href="/register"
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Register
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;