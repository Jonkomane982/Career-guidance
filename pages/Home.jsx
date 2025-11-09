import React from 'react';
import { useAuth } from '../contexts/AuthContext';

const Home = () => {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="max-w-6xl mx-auto">
      {/* Hero Section */}
      <section className="text-center py-16 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl mb-12">
        <h1 className="text-4xl md:text-6xl font-bold mb-4">
          Career Guidance Platform
        </h1>
        <p className="text-xl md:text-2xl mb-8 opacity-90">
          Connecting Students with Educational and Career Opportunities in Lesotho
        </p>
        {!isAuthenticated && (
          <div className="space-x-4">
            <a
              href="/register"
              className="px-8 py-3 bg-white text-blue-600 font-semibold rounded-lg hover:bg-gray-100"
            >
              Get Started
            </a>
            <a
              href="/login"
              className="px-8 py-3 border border-white text-white font-semibold rounded-lg hover:bg-white hover:text-blue-600"
            >
              Login
            </a>
          </div>
        )}
      </section>

      {/* Features Grid */}
      <div className="grid md:grid-cols-3 gap-8 mb-12">
        <div className="text-center p-6 bg-white rounded-lg shadow-sm border">
          <div className="text-4xl mb-4">🎓</div>
          <h3 className="text-xl font-semibold mb-2">For Students</h3>
          <p className="text-gray-600">
            Discover courses, apply to institutions, and find career opportunities
            that match your qualifications.
          </p>
        </div>

        <div className="text-center p-6 bg-white rounded-lg shadow-sm border">
          <div className="text-4xl mb-4">🏫</div>
          <h3 className="text-xl font-semibold mb-2">For Institutions</h3>
          <p className="text-gray-600">
            Manage courses, review applications, and connect with qualified students
            for your programs.
          </p>
        </div>

        <div className="text-center p-6 bg-white rounded-lg shadow-sm border">
          <div className="text-4xl mb-4">💼</div>
          <h3 className="text-xl font-semibold mb-2">For Companies</h3>
          <p className="text-gray-600">
            Post job opportunities and find qualified candidates based on their
            academic performance and skills.
          </p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="bg-gray-50 rounded-lg p-8 text-center">
        <h2 className="text-2xl font-semibold mb-6">Platform Statistics</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-2xl font-bold text-blue-600">50+</div>
            <div className="text-gray-600">Courses</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-green-600">20+</div>
            <div className="text-gray-600">Institutions</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-purple-600">30+</div>
            <div className="text-gray-600">Companies</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-orange-600">100+</div>
            <div className="text-gray-600">Students</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;