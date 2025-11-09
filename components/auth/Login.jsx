import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    console.log('📤 Login form submitted:', formData);

    // Basic validation
    if (!formData.email || !formData.password) {
      setError('Please enter both email and password');
      setLoading(false);
      return;
    }

    try {
      const result = await login(formData.email, formData.password);
      console.log('📥 Login result:', result);
      
      if (result.success) {
        console.log('✅ Login successful, redirecting to dashboard...');
        navigate('/dashboard');
      } else {
        setError(result.error || 'Login failed');
        console.log('❌ Login failed:', result.error);
      }
    } catch (err) {
      console.error('💥 Login error:', err);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Test credentials for quick login
  const useTestCredentials = (email, password) => {
    setFormData({ email, password });
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-center mb-6">Login to Career Guide</h2>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          <strong>Error:</strong> {error}
        </div>
      )}
      
      {/* Quick Login Buttons */}
      <div className="mb-4 p-4 bg-gray-50 rounded-lg">
        <p className="text-sm text-gray-600 mb-2">Quick Login (for testing):</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => useTestCredentials('admin2@careerguide.com', 'xlxu erob upbn gcti')}
            className="text-xs bg-blue-100 text-blue-700 py-1 px-2 rounded hover:bg-blue-200"
          >
            Admin
          </button>
          <button
            type="button"
            onClick={() => useTestCredentials('ntsoakinkhapetla2007@gmail.com', 'Student123')}
            className="text-xs bg-green-100 text-green-700 py-1 px-2 rounded hover:bg-green-200"
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => useTestCredentials('kopanolejone7@gmail.com', 'Institution123')}
            className="text-xs bg-purple-100 text-purple-700 py-1 px-2 rounded hover:bg-purple-200"
          >
            Institute
          </button>
          <button
            type="button"
            onClick={() => useTestCredentials('mahlapetheko69@gmail.com', 'Company123')}
            className="text-xs bg-orange-100 text-orange-700 py-1 px-2 rounded hover:bg-orange-200"
          >
            Company
          </button>
        </div>
      </div>
      
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2">
            Email
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter your email"
          />
        </div>
        
        <div className="mb-6">
          <label className="block text-gray-700 text-sm font-bold mb-2">
            Password
          </label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter your password"
          />
        </div>
        
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Logging in...
            </span>
          ) : (
            'Login'
          )}
        </button>
      </form>
      
      <div className="mt-4 text-center">
        <p className="text-gray-600">
          Don't have an account?{' '}
          <Link to="/register" className="text-blue-600 hover:underline">
            Register here
          </Link>
        </p>
      </div>

      {/* Debug info */}
      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
        <strong>Debug Info:</strong> Using mock authentication system. Backend connection issues detected.
      </div>
    </div>
  );
};

export default Login;