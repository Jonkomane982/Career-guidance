// components/common/MobileNav.jsx
import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

const MobileNav = ({ userRole }) => {
  const [isOpen, setIsOpen] = useState(false)
  const location = useLocation()
  const { logout } = useAuth()

  // Navigation items based on user role
  const getNavItems = () => {
    const baseItems = [
      { path: '/dashboard', label: 'Dashboard', icon: '🏠' }
    ]

    switch (userRole) {
      case 'student':
        return [
          ...baseItems,
          { path: '/student/apply', label: 'Apply', icon: '📚' },
          { path: '/student/admissions', label: 'Admissions', icon: '🎓' },
          { path: '/student/jobs', label: 'Jobs', icon: '💼' },
          { path: '/student/profile', label: 'Profile', icon: '👤' }
        ]
      case 'institute':
        return [
          ...baseItems,
          { path: '/institute/courses', label: 'Courses', icon: '📖' },
          { path: '/institute/applications', label: 'Applications', icon: '📋' },
          { path: '/institute/profile', label: 'Profile', icon: '🏫' }
        ]
      case 'company':
        return [
          ...baseItems,
          { path: '/company/post-job', label: 'Post Job', icon: '➕' },
          { path: '/company/applicants', label: 'Applicants', icon: '👥' },
          { path: '/company/profile', label: 'Profile', icon: '🏢' }
        ]
      case 'admin':
        return [
          ...baseItems,
          { path: '/admin/institutions', label: 'Institutions', icon: '🏫' },
          { path: '/admin/users', label: 'Users', icon: '👥' },
          { path: '/admin/reports', label: 'Reports', icon: '📊' }
        ]
      default:
        return baseItems
    }
  }

  const navItems = getNavItems()

  return (
    <>
      {/* Mobile Navigation Bar - Bottom for mobile, hidden on desktop */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40">
        <div className="flex justify-around items-center py-2">
          {navItems.slice(0, 4).map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
                location.pathname === item.path
                  ? 'text-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:text-blue-600'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="text-xs mt-1">{item.label}</span>
            </Link>
          ))}
          
          {/* More menu for additional items */}
          {navItems.length > 4 && (
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="flex flex-col items-center p-2 rounded-lg text-gray-600 hover:text-blue-600"
            >
              <span className="text-lg">⋯</span>
              <span className="text-xs mt-1">More</span>
            </button>
          )}
        </div>

        {/* Dropdown for additional menu items */}
        {isOpen && navItems.length > 4 && (
          <div className="absolute bottom-full left-0 right-0 bg-white border-t border-gray-200 shadow-lg">
            {navItems.slice(4).map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center p-4 border-b border-gray-100 last:border-b-0 ${
                  location.pathname === item.path
                    ? 'text-blue-600 bg-blue-50'
                    : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
                }`}
              >
                <span className="text-lg mr-3">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
            <button
              onClick={() => {
                logout()
                setIsOpen(false)
              }}
              className="flex items-center p-4 text-red-600 hover:bg-red-50 w-full text-left"
            >
              <span className="text-lg mr-3">🚪</span>
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>

      {/* Overlay when menu is open */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  )
}

export default MobileNav