import React from 'react'
import { Link } from 'react-router-dom'

const StudentOverview = () => {
  const recentActivities = [
    {
      id: 1,
      type: 'application',
      title: 'Application Submitted',
      description: 'You applied for Computer Science at Limkokwing University',
      time: '2 hours ago',
      status: 'pending'
    },
    {
      id: 2,
      type: 'profile',
      title: 'Profile Updated',
      description: 'You updated your personal information',
      time: '1 day ago',
      status: 'completed'
    }
  ]

  const recommendedCourses = [
    {
      id: 1,
      name: 'Software Engineering',
      institution: 'Limkokwing University',
      duration: '4 years',
      deadline: '2024-03-15',
      seats: 25
    },
    {
      id: 2,
      name: 'Data Science',
      institution: 'National University of Lesotho',
      duration: '3 years',
      deadline: '2024-04-01',
      seats: 20
    }
  ]

  return (
    <div className="space-y-8">
      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-blue-100 rounded-md p-3">
              <span className="text-blue-600 text-lg">📋</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Applications</p>
              <p className="text-2xl font-semibold text-gray-900">0</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-green-100 rounded-md p-3">
              <span className="text-green-600 text-lg">✅</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Admitted</p>
              <p className="text-2xl font-semibold text-gray-900">0</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-purple-100 rounded-md p-3">
              <span className="text-purple-600 text-lg">📚</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Courses Available</p>
              <p className="text-2xl font-semibold text-gray-900">12</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-orange-100 rounded-md p-3">
              <span className="text-orange-600 text-lg">💼</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Job Matches</p>
              <p className="text-2xl font-semibold text-gray-900">3</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activity */}
        <div className="bg-white shadow-sm rounded-lg border">
          <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
          </div>
          <div className="p-6">
            {recentActivities.length > 0 ? (
              <div className="space-y-4">
                {recentActivities.map((activity) => (
                  <div key={activity.id} className="flex items-start space-x-3">
                    <div className={`flex-shrink-0 w-2 h-2 mt-2 rounded-full ${
                      activity.status === 'pending' ? 'bg-yellow-400' : 'bg-green-400'
                    }`}></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{activity.title}</p>
                      <p className="text-sm text-gray-500">{activity.description}</p>
                      <p className="text-xs text-gray-400 mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No recent activity</p>
            )}
            <div className="mt-4">
              <Link
                to="/student/applications"
                className="text-sm text-blue-600 hover:text-blue-500 font-medium"
              >
                View all activity →
              </Link>
            </div>
          </div>
        </div>

        {/* Recommended Courses */}
        <div className="bg-white shadow-sm rounded-lg border">
          <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Recommended Courses</h3>
          </div>
          <div className="p-6">
            {recommendedCourses.length > 0 ? (
              <div className="space-y-4">
                {recommendedCourses.map((course) => (
                  <div key={course.id} className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
                    <h4 className="font-medium text-gray-900">{course.name}</h4>
                    <p className="text-sm text-gray-600 mt-1">{course.institution}</p>
                    <div className="flex justify-between items-center mt-3">
                      <span className="text-xs text-gray-500">{course.duration}</span>
                      <span className="text-xs text-gray-500">{course.seats} seats left</span>
                    </div>
                    <div className="mt-3">
                      <Link
                        to={`/student/courses/${course.id}`}
                        className="text-sm text-blue-600 hover:text-blue-500 font-medium"
                      >
                        View Details →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No recommended courses</p>
            )}
            <div className="mt-4">
              <Link
                to="/student/courses"
                className="text-sm text-blue-600 hover:text-blue-500 font-medium"
              >
                Browse all courses →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Call to Action */}
      <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <span className="text-2xl">🎓</span>
          </div>
          <div className="ml-4">
            <h3 className="text-lg font-medium text-blue-900">Start Your Journey</h3>
            <p className="text-blue-700 mt-1">
              Ready to apply for courses? Browse available programs and start your application process.
            </p>
          </div>
          <div className="ml-auto">
            <Link
              to="/student/courses"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Browse Courses
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StudentOverview