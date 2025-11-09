// src/pages/company/CompanyJobs.jsx
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import apiService from '../../services/api';

const CompanyJobs = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { companyName } = location.state || {};
  const { isAuthenticated, user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadCompanyJobs();
  }, [companyName]);

  const loadCompanyJobs = async () => {
    try {
      setLoading(true);
      const response = await apiService.getPublicJobs();
      
      if (response.success) {
        // Filter jobs by company name
        const companyJobs = response.data.jobs.filter(job => 
          job.companyName?.toLowerCase().includes(companyName?.toLowerCase())
        );
        setJobs(companyJobs);
      } else {
        setError('Failed to load jobs');
      }
    } catch (error) {
      console.error('Error loading company jobs:', error);
      setError('Failed to load jobs. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewJob = (job) => {
    if (!isAuthenticated) {
      navigate('/login', { 
        state: { 
          redirectTo: '/student/jobs',
          message: 'Please login to view job details and apply'
        }
      });
    } else if (user?.role === 'student') {
      navigate('/student/jobs', { 
        state: { selectedJobId: job.id }
      });
    } else {
      navigate('/login', {
        state: {
          message: 'Please login as a student to view and apply for jobs'
        }
      });
    }
  };

  const handleApplyJob = (job) => {
    if (!isAuthenticated) {
      navigate('/login', { 
        state: { 
          redirectTo: '/student/jobs',
          message: 'Please login to apply for this job'
        }
      });
    } else if (user?.role === 'student') {
      // This would navigate to a job application page
      navigate('/student/jobs', { 
        state: { 
          selectedJobId: job.id,
          applyMode: true
        }
      });
    } else {
      navigate('/login', {
        state: {
          message: 'Please login as a student to apply for jobs'
        }
      });
    }
  };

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
    jobsGrid: {
      display: 'grid',
      gap: '25px',
      gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))'
    },
    jobCard: {
      background: '#f8f9fa',
      padding: '25px',
      borderRadius: '10px',
      borderLeft: '4px solid #667eea',
      boxShadow: '0 5px 15px rgba(0,0,0,0.1)',
      transition: 'all 0.3s ease'
    },
    jobTitle: {
      fontSize: '1.4rem',
      color: '#333',
      marginBottom: '10px'
    },
    companyName: {
      fontSize: '1.1rem',
      color: '#667eea',
      fontWeight: '600',
      marginBottom: '15px'
    },
    jobDescription: {
      color: '#666',
      lineHeight: '1.6',
      marginBottom: '20px'
    },
    jobDetails: {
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
    jobActions: {
      display: 'flex',
      gap: '10px'
    },
    viewButton: {
      flex: 1,
      background: '#667eea',
      color: 'white',
      border: 'none',
      padding: '10px',
      borderRadius: '5px',
      cursor: 'pointer',
      fontSize: '0.9rem',
      transition: 'background 0.3s ease'
    },
    applyButton: {
      flex: 1,
      background: '#28a745',
      color: 'white',
      border: 'none',
      padding: '10px',
      borderRadius: '5px',
      cursor: 'pointer',
      fontSize: '0.9rem',
      transition: 'background 0.3s ease'
    },
    noJobs: {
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
            Loading jobs from {companyName}...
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
          <h1 style={styles.title}>Job Opportunities at {companyName}</h1>
          <p style={styles.subtitle}>
            Discover career opportunities and apply for positions that match your skills
          </p>
        </div>

        {error && <div style={styles.error}>{error}</div>}

        {jobs.length === 0 ? (
          <div style={styles.noJobs}>
            <h3>No job opportunities found for {companyName}</h3>
            <p>This company may not have posted any jobs yet, or the jobs may have expired.</p>
            <p>Check back later for new opportunities!</p>
          </div>
        ) : (
          <div style={styles.jobsGrid}>
            {jobs.map((job) => (
              <div key={job.id} style={styles.jobCard}>
                <h3 style={styles.jobTitle}>{job.title}</h3>
                <p style={styles.companyName}>{job.companyName}</p>
                <p style={styles.jobDescription}>
                  {job.description.length > 150 
                    ? `${job.description.substring(0, 150)}...` 
                    : job.description
                  }
                </p>
                
                <div style={styles.jobDetails}>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Location:</span>
                    <span>{job.location || 'Not specified'}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Type:</span>
                    <span>{job.jobType || 'Not specified'}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Salary:</span>
                    <span>
                      {job.salaryRange 
                        ? `${job.salaryRange.min} - ${job.salaryRange.max} ${job.salaryRange.currency}`
                        : 'Not specified'
                      }
                    </span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Deadline:</span>
                    <span>
                      {job.deadline 
                        ? new Date(job.deadline).toLocaleDateString()
                        : 'Not specified'
                      }
                    </span>
                  </div>
                </div>

                <div style={styles.jobActions}>
                  <button 
                    style={styles.viewButton}
                    onClick={() => handleViewJob(job)}
                    onMouseOver={(e) => e.target.style.background = '#5a6fd8'}
                    onMouseOut={(e) => e.target.style.background = '#667eea'}
                  >
                    View Details
                  </button>
                  <button 
                    style={styles.applyButton}
                    onClick={() => handleApplyJob(job)}
                    onMouseOver={(e) => e.target.style.background = '#218838'}
                    onMouseOut={(e) => e.target.style.background = '#28a745'}
                  >
                    Apply Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CompanyJobs;