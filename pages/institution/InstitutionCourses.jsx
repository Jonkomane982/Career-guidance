// src/pages/institution/InstitutionCourses.jsx
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import apiService from '../../services/api';

const InstitutionCourses = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { institutionId, institutionName } = location.state || {};
  const { isAuthenticated, user } = useAuth();

  const [courses, setCourses] = useState([]);
  const [institution, setInstitution] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadInstitutionData();
  }, [institutionId]);

  const loadInstitutionData = async () => {
    try {
      setLoading(true);
      
      // Load all public courses
      const coursesResponse = await apiService.getPublicCourses();
      
      if (coursesResponse.success) {
        // Filter courses by institution ID
        const institutionCourses = coursesResponse.data.courses.filter(course => 
          course.instituteId === institutionId
        );
        setCourses(institutionCourses);
        
        // Get institution details from the first course or use provided name
        if (institutionCourses.length > 0) {
          setInstitution({
            name: institutionCourses[0].institutionName,
            email: institutionCourses[0].institutionEmail,
            address: institutionCourses[0].institutionAddress
          });
        } else {
          setInstitution({
            name: institutionName,
            email: 'Not available',
            address: 'Not available'
          });
        }
      } else {
        setError('Failed to load courses');
      }
    } catch (error) {
      console.error('Error loading institution data:', error);
      setError('Failed to load institution data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyCourse = (course) => {
    if (!isAuthenticated) {
      navigate('/login', { 
        state: { 
          redirectTo: '/student/apply',
          courseData: {
            courseId: course.id,
            courseName: course.name,
            instituteId: course.instituteId,
            instituteName: course.institutionName
          },
          message: 'Please login to apply for this course'
        }
      });
    } else if (user?.role === 'student') {
      navigate('/student/apply', { 
        state: { 
          courseId: course.id,
          courseName: course.name,
          instituteId: course.instituteId,
          instituteName: course.institutionName
        }
      });
    } else {
      navigate('/login', {
        state: {
          message: 'Please login as a student to apply for courses'
        }
      });
    }
  };

  const filteredCourses = courses.filter(course => {
    if (filter === 'all') return true;
    if (filter === 'available' && course.availableSeats > 0) return true;
    if (filter === 'full' && course.availableSeats === 0) return true;
    return false;
  });

  const styles = {
    container: {
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '80px 20px 40px'
    },
    content: {
      maxWidth: '1200px',
      margin: '0 auto',
      background: 'white',
      borderRadius: '15px',
      padding: '40px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
    },
    header: {
      textAlign: 'center',
      marginBottom: '40px'
    },
    title: {
      fontSize: '2.5rem',
      color: '#333',
      marginBottom: '10px'
    },
    subtitle: {
      fontSize: '1.2rem',
      color: '#666',
      marginBottom: '30px'
    },
    backButton: {
      background: '#6c757d',
      color: 'white',
      border: 'none',
      padding: '10px 20px',
      borderRadius: '5px',
      cursor: 'pointer',
      marginBottom: '20px',
      fontSize: '1rem'
    },
    institutionInfo: {
      background: '#f8f9fa',
      padding: '25px',
      borderRadius: '10px',
      marginBottom: '30px',
      borderLeft: '4px solid #667eea'
    },
    institutionName: {
      fontSize: '1.5rem',
      color: '#333',
      marginBottom: '10px'
    },
    institutionDetails: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '15px',
      color: '#666'
    },
    filterSection: {
      marginBottom: '30px',
      display: 'flex',
      gap: '15px',
      alignItems: 'center'
    },
    filterLabel: {
      fontWeight: '600',
      color: '#333'
    },
    filterSelect: {
      padding: '8px 15px',
      border: '2px solid #e5e7eb',
      borderRadius: '5px',
      fontSize: '1rem',
      background: 'white'
    },
    loading: {
      textAlign: 'center',
      fontSize: '1.2rem',
      color: '#666',
      padding: '40px'
    },
    error: {
      background: '#f8d7da',
      color: '#721c24',
      padding: '15px',
      borderRadius: '5px',
      marginBottom: '20px',
      textAlign: 'center'
    },
    coursesGrid: {
      display: 'grid',
      gap: '25px',
      gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))'
    },
    courseCard: {
      background: '#f8f9fa',
      padding: '25px',
      borderRadius: '10px',
      borderLeft: '4px solid #667eea',
      boxShadow: '0 5px 15px rgba(0,0,0,0.1)',
      transition: 'all 0.3s ease'
    },
    courseTitle: {
      fontSize: '1.4rem',
      color: '#333',
      marginBottom: '10px'
    },
    courseFaculty: {
      fontSize: '1rem',
      color: '#667eea',
      fontWeight: '600',
      marginBottom: '15px'
    },
    courseDescription: {
      color: '#666',
      lineHeight: '1.6',
      marginBottom: '20px'
    },
    courseDetails: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '10px',
      marginBottom: '20px',
      fontSize: '0.9rem',
      color: '#777'
    },
    detailItem: {
      display: 'flex',
      flexDirection: 'column'
    },
    detailLabel: {
      fontWeight: '600',
      color: '#555',
      marginBottom: '2px'
    },
    seatsInfo: {
      textAlign: 'center',
      padding: '8px',
      borderRadius: '5px',
      marginBottom: '15px',
      fontWeight: '600'
    },
    availableSeats: {
      background: '#d4edda',
      color: '#155724'
    },
    fullSeats: {
      background: '#f8d7da',
      color: '#721c24'
    },
    applyButton: {
      width: '100%',
      background: '#667eea',
      color: 'white',
      border: 'none',
      padding: '12px',
      borderRadius: '5px',
      cursor: 'pointer',
      fontSize: '1rem',
      transition: 'background 0.3s ease'
    },
    noCourses: {
      textAlign: 'center',
      padding: '40px',
      color: '#666',
      fontSize: '1.1rem'
    }
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.content}>
          <div style={styles.loading}>
            Loading courses from {institutionName}...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.content}>
        <button 
          style={styles.backButton}
          onClick={() => navigate(-1)}
          onMouseOver={(e) => e.target.style.background = '#5a6268'}
          onMouseOut={(e) => e.target.style.background = '#6c757d'}
        >
          ← Back to Home
        </button>

        <div style={styles.header}>
          <h1 style={styles.title}>Courses Offered</h1>
          <p style={styles.subtitle}>
            Explore the academic programs and courses available at this institution
          </p>
        </div>

        {institution && (
          <div style={styles.institutionInfo}>
            <h3 style={styles.institutionName}>{institution.name}</h3>
            <div style={styles.institutionDetails}>
              <div>
                <strong>Email:</strong> {institution.email}
              </div>
              <div>
                <strong>Address:</strong> {institution.address}
              </div>
              <div>
                <strong>Total Courses:</strong> {courses.length}
              </div>
            </div>
          </div>
        )}

        {error && <div style={styles.error}>{error}</div>}

        <div style={styles.filterSection}>
          <label style={styles.filterLabel}>Filter Courses:</label>
          <select 
            style={styles.filterSelect}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Courses</option>
            <option value="available">Available Seats</option>
            <option value="full">Full Courses</option>
          </select>
        </div>

        {filteredCourses.length === 0 ? (
          <div style={styles.noCourses}>
            <h3>No courses found</h3>
            <p>
              {filter === 'available' 
                ? 'No courses with available seats found.' 
                : filter === 'full'
                ? 'No full courses found.'
                : 'This institution has not published any courses yet.'
              }
            </p>
            <p>Please check back later for new course offerings.</p>
          </div>
        ) : (
          <div style={styles.coursesGrid}>
            {filteredCourses.map((course) => (
              <div key={course.id} style={styles.courseCard}>
                <h3 style={styles.courseTitle}>{course.name}</h3>
                <p style={styles.courseFaculty}>Faculty of {course.faculty}</p>
                <p style={styles.courseDescription}>
                  {course.description || 'No description available.'}
                </p>
                
                <div 
                  style={{
                    ...styles.seatsInfo,
                    ...(course.availableSeats > 0 ? styles.availableSeats : styles.fullSeats)
                  }}
                >
                  {course.availableSeats > 0 
                    ? `${course.availableSeats} seats available` 
                    : 'Course is full'
                  }
                </div>

                <div style={styles.courseDetails}>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Duration:</span>
                    <span>{course.duration} months</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Total Seats:</span>
                    <span>{course.seats}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Requirements:</span>
                    <span>{course.requirements ? 'Specific requirements' : 'No specific requirements'}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Status:</span>
                    <span>{course.status || 'Active'}</span>
                  </div>
                </div>

                <button 
                  style={styles.applyButton}
                  onClick={() => handleApplyCourse(course)}
                  disabled={course.availableSeats === 0}
                  onMouseOver={(e) => {
                    if (course.availableSeats > 0) {
                      e.target.style.background = '#5a6fd8';
                    }
                  }}
                  onMouseOut={(e) => {
                    if (course.availableSeats > 0) {
                      e.target.style.background = '#667eea';
                    }
                  }}
                >
                  {course.availableSeats > 0 ? 'Apply Now' : 'Course Full'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default InstitutionCourses;