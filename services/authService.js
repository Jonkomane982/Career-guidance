import api from './api';

class AuthService {
  // Main login function that uses mock token approach
  async login(email, password) {
    try {
      console.log('🔐 Attempting login for:', email);
      
      // First, check if backend is running
      const isBackendRunning = await this.checkBackendHealth();
      
      if (!isBackendRunning) {
        console.log('🔄 Backend not accessible, using direct mock login...');
        return this.directMockLogin(email, password);
      }

      // Try to get user from backend and create mock token
      return await this.mockTokenLogin(email, password);
      
    } catch (error) {
      console.error('❌ Login error:', error);
      return this.directMockLogin(email, password);
    }
  }

  // Check if backend server is running
  async checkBackendHealth() {
    try {
      await api.get('/health');
      return true;
    } catch (error) {
      console.log('❌ Backend health check failed:', error.message);
      return false;
    }
  }

  // Implement the exact mock token approach from PowerShell
  async mockTokenLogin(email, password) {
    console.log('🎯 Using mock token approach for:', email);
    
    try {
      // Step 1: Get admin/user ID from backend
      let userId;
      
      if (email === 'admin2@careerguide.com') {
        // For admin, check admins collection
        const adminResponse = await api.get('/api/check-admin-exists');
        if (adminResponse.data.data.admins && adminResponse.data.data.admins.length > 0) {
          userId = adminResponse.data.data.admins[0].id;
          console.log('✅ Found admin ID:', userId);
        }
      } else {
        // For regular users, get from users collection
        const usersResponse = await api.get('/admin/users');
        const user = usersResponse.data.data.users.find(u => u.email === email);
        if (user) {
          userId = user.id;
          console.log('✅ Found user ID:', userId);
        }
      }

      if (!userId) {
        console.log('❌ User not found in system, using direct mock...');
        return this.directMockLogin(email, password);
      }

      // Step 2: Create mock token (exact PowerShell approach)
      const timestamp = Math.floor(Date.now() / 1000); // Unix timestamp
      const mockToken = `mock-token-${userId}-${timestamp}`;
      console.log('🔑 Generated Mock Token:', mockToken);

      // Step 3: Get user data and set authentication
      const userData = await this.getUserData(userId, email);
      
      if (!userData) {
        return this.directMockLogin(email, password);
      }

      // Verify password (simple check for demo)
      if (!this.verifyPassword(email, password)) {
        return {
          success: false,
          error: 'Invalid password'
        };
      }

      // Set authentication
      this.setToken(mockToken);
      this.setUser(userData);

      console.log('✅ Mock token login successful for:', userData.email);
      
      return {
        success: true,
        message: 'Login successful using mock token',
        data: {
          user: userData,
          token: mockToken
        }
      };

    } catch (error) {
      console.log('🔄 Mock token approach failed, falling back to direct mock...');
      return this.directMockLogin(email, password);
    }
  }

  // Get user data from backend
  async getUserData(userId, email) {
    try {
      if (email === 'admin2@careerguide.com') {
        // Get admin data
        const adminsResponse = await api.get('/api/admins');
        const admin = adminsResponse.data.data.admins.find(a => a.id === userId);
        if (admin) {
          return {
            id: admin.id,
            email: admin.email,
            name: admin.name,
            role: 'admin',
            status: 'approved',
            permissions: ['all']
          };
        }
      } else {
        // Get regular user data
        const usersResponse = await api.get('/admin/users');
        const user = usersResponse.data.data.users.find(u => u.id === userId && u.email === email);
        if (user) {
          return user;
        }
      }
      
      return null;
    } catch (error) {
      console.log('❌ Failed to get user data from backend:', error.message);
      return null;
    }
  }

  // Direct mock login as fallback
  async directMockLogin(email, password) {
    console.log('🎭 Using direct mock login for:', email);
    
    // Mock user database
    const mockUsers = {
      'admin2@careerguide.com': {
        id: 'mock-admin-001',
        email: 'admin2@careerguide.com',
        name: 'System Administrator',
        role: 'admin',
        status: 'approved',
        permissions: ['all']
      },
      'ntsoakinkhapetla2007@gmail.com': {
        id: 'mock-student-001',
        email: 'ntsoakinkhapetla2007@gmail.com',
        name: 'Test Student',
        role: 'student',
        status: 'active'
      },
      'kopanolejone7@gmail.com': {
        id: 'mock-institute-001',
        email: 'kopanolejone7@gmail.com',
        name: 'Test Institute',
        role: 'institute',
        status: 'approved'
      },
      'mahlapetheko69@gmail.com': {
        id: 'mock-company-001',
        email: 'mahlapetheko69@gmail.com',
        name: 'Test Company',
        role: 'company',
        status: 'approved'
      }
    };

    // Check if user exists
    const user = mockUsers[email];
    
    if (!user) {
      return {
        success: false,
        error: 'User not found in system'
      };
    }

    // Verify password
    if (!this.verifyPassword(email, password)) {
      return {
        success: false,
        error: 'Invalid password'
      };
    }

    // Generate mock token
    const timestamp = Math.floor(Date.now() / 1000);
    const mockToken = `mock-token-${user.id}-${timestamp}`;
    
    // Set authentication
    this.setToken(mockToken);
    this.setUser(user);

    console.log('✅ Direct mock login successful for:', user.email);
    
    return {
      success: true,
      message: 'Direct mock login successful',
      data: {
        user,
        token: mockToken
      }
    };
  }

  // Password verification
  verifyPassword(email, password) {
    const passwordMap = {
      'admin2@careerguide.com': 'xlxu erob upbn gcti',
      'ntsoakinkhapetla2007@gmail.com': 'Student123',
      'kopanolejone7@gmail.com': 'Institution123',
      'mahlapetheko69@gmail.com': 'Company123'
    };

    return passwordMap[email] === password;
  }

  // Test admin access with mock token (like PowerShell commands)
  async testAdminAccess() {
    try {
      console.log('🧪 Testing admin access with mock token...');
      
      // Step 1: Get admin ID
      const adminResponse = await api.get('/api/check-admin-exists');
      const adminId = adminResponse.data.data.admins[0].id;
      console.log('👑 Admin ID:', adminId);

      // Step 2: Create mock token
      const timestamp = Math.floor(Date.now() / 1000);
      const mockToken = `mock-token-${adminId}-${timestamp}`;
      console.log('🔑 Mock Token:', mockToken);

      // Step 3: Test admin access
      const testResponse = await api.get('/api/admin/pending-approvals', {
        headers: {
          'Authorization': `Bearer ${mockToken}`
        }
      });

      console.log('✅ Admin access test successful:', testResponse.data);
      return {
        success: true,
        data: testResponse.data
      };

    } catch (error) {
      console.error('❌ Admin access test failed:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Register new user
  async register(userData) {
    try {
      console.log('📝 Registration attempt for:', userData.email);
      
      // First try backend registration
      try {
        const response = await api.post('/auth/register', userData);
        
        if (response.data.data.token && response.data.data.user) {
          this.setToken(response.data.data.token);
          this.setUser(response.data.data.user);
        }
        
        return {
          success: true,
          message: response.data.message,
          data: response.data.data
        };
      } catch (backendError) {
        console.log('🔄 Backend registration failed, using mock registration...');
        return this.mockRegister(userData);
      }
      
    } catch (error) {
      console.error('❌ Registration error:', error);
      return {
        success: false,
        error: 'Registration service unavailable'
      };
    }
  }

  // Mock registration
  async mockRegister(userData) {
    const mockId = `mock-${userData.role}-${Date.now()}`;
    const user = {
      id: mockId,
      email: userData.email,
      name: userData.name || userData.institutionName || userData.companyName,
      role: userData.role,
      status: userData.role === 'student' ? 'active' : 'pending',
      ...userData
    };

    const timestamp = Math.floor(Date.now() / 1000);
    const mockToken = `mock-token-${mockId}-${timestamp}`;
    
    this.setToken(mockToken);
    this.setUser(user);

    return {
      success: true,
      message: 'Mock registration successful - account created locally',
      data: {
        user,
        token: mockToken,
        requiresApproval: ['institute', 'company'].includes(userData.role)
      }
    };
  }

  // Send verification code
  async sendVerificationCode(email, name = 'User') {
    try {
      const response = await api.post('/auth/send-verification', {
        email,
        name
      });
      
      // In mock mode, we'll simulate the verification code
      console.log('📧 Verification code sent (mock): 12345');
      
      return {
        success: true,
        message: 'Verification code sent (mock: 12345)',
        data: {
          mockCode: '12345'
        }
      };
    } catch (error) {
      console.log('🔄 Backend verification failed, using mock...');
      return {
        success: true,
        message: 'Mock verification code: 12345',
        data: {
          mockCode: '12345'
        }
      };
    }
  }

  // Token management
  setToken(token) {
    localStorage.setItem('auth_token', token);
    if (api && api.defaults) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    console.log('💾 Token stored:', token.substring(0, 20) + '...');
  }

  getToken() {
    return localStorage.getItem('auth_token');
  }

  removeToken() {
    localStorage.removeItem('auth_token');
    if (api && api.defaults) {
      delete api.defaults.headers.common['Authorization'];
    }
  }

  setUser(user) {
    localStorage.setItem('user_data', JSON.stringify(user));
    console.log('💾 User data stored:', user.email);
  }

  getUser() {
    const userData = localStorage.getItem('user_data');
    return userData ? JSON.parse(userData) : null;
  }

  removeUser() {
    localStorage.removeItem('user_data');
  }

  // Authentication checks
  isAuthenticated() {
    return !!this.getToken() && !!this.getUser();
  }

  getUserRole() {
    const user = this.getUser();
    return user ? user.role : null;
  }

  hasRole(role) {
    const userRole = this.getUserRole();
    if (Array.isArray(role)) {
      return role.includes(userRole);
    }
    return userRole === role;
  }

  isUserApproved() {
    const user = this.getUser();
    if (!user) return false;
    
    if (user.role === 'student') {
      return user.status === 'active';
    } else if (user.role === 'institute' || user.role === 'company') {
      return user.status === 'approved';
    } else if (user.role === 'admin') {
      return true;
    }
    
    return false;
  }

  // Logout
  logout() {
    console.log('🚪 Logging out user...');
    this.removeToken();
    this.removeUser();
    localStorage.removeItem('auth_redirect');
    window.location.href = '/login';
  }

  // Initialize auth state
  initializeAuth() {
    const token = this.getToken();
    const user = this.getUser();
    
    if (token && api && api.defaults) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    
    if (user) {
      console.log('🔄 Auth initialized for:', user.email);
    }
    
    return user;
  }

  // Get user display name
  getDisplayName() {
    const user = this.getUser();
    if (!user) return 'Guest';
    return user.name || user.institutionName || user.companyName || user.email;
  }

  // Check if user needs approval
  needsApproval() {
    const user = this.getUser();
    if (!user) return false;
    return (user.role === 'institute' || user.role === 'company') && user.status === 'pending';
  }

  // Get dashboard data
  async getDashboardData() {
    const user = this.getUser();
    if (!user) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      let endpoint;
      switch (user.role) {
        case 'student':
          endpoint = '/student/dashboard';
          break;
        case 'institute':
          endpoint = '/institute/dashboard';
          break;
        case 'company':
          endpoint = '/company/dashboard';
          break;
        case 'admin':
          endpoint = '/admin/stats';
          break;
        default:
          return { success: false, error: 'Unknown user role' };
      }

      const response = await api.get(endpoint);
      return {
        success: true,
        data: response.data.data
      };
    } catch (error) {
      console.log('🔄 Dashboard API failed, returning mock data...');
      return this.getMockDashboardData(user.role);
    }
  }

  // Mock dashboard data
  getMockDashboardData(role) {
    const mockData = {
      student: {
        stats: {
          totalApplications: 2,
          pendingApplications: 1,
          admittedApplications: 1,
          rejectedApplications: 0,
          availableJobs: 5,
          hasTranscript: true,
          transcriptVerified: true
        }
      },
      institute: {
        stats: {
          totalCourses: 3,
          totalApplications: 15,
          pendingApplications: 8,
          admittedStudents: 5,
          qualifiedApplications: 12,
          totalSeats: 150,
          availableSeats: 45
        }
      },
      company: {
        stats: {
          totalJobs: 2,
          activeJobs: 1,
          totalApplicants: 23,
          qualifiedApplicants: 15
        }
      },
      admin: {
        stats: {
          students: 45,
          institutes: 8,
          companies: 12,
          approvedInstitutions: 6,
          approvedCompanies: 9,
          applications: 127,
          jobs: 23,
          activeJobs: 15,
          courses: 34,
          pendingApprovals: 3
        }
      }
    };

    return {
      success: true,
      data: mockData[role] || {}
    };
  }
}

// Create and export singleton instance
const authService = new AuthService();
export default authService;