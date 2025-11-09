import React, { useState, useEffect } from 'react';
import { useAuthContext } from '../../contexts/AuthContext';
import { instituteAPI } from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import './Institute.css';

const ApplicationReview = () => {
  const { user } = useAuthContext();
  const [applications, setApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    course: ''
  });
  const [courses, setCourses] = useState([]);
  const [selectedApplication, setSelectedApplication] = useState(null);

  useEffect(() => {
    loadApplications();
    loadCourses();
  }, []);

  useEffect(() => {
    filterApplications();
  }, [applications, filters]);

  const loadApplications = async () => {
    try {
      setLoading(true);
      const response = await instituteAPI.getApplications();
      if (response.success) {
        setApplications(response.data.applications || []);
      }
    } catch (error) {
      console.error('Error loading applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCourses = async () => {
    try {
      const response = await instituteAPI.getCourses();
      if (response.success) {
        setCourses(response.data.courses || []);
      }
    } catch (error) {
      console.error('Error loading courses:', error);
    }
  };

  const filterApplications = () => {
    let filtered = applications;

    if (filters.status) {
      filtered = filtered.filter(app => app.status === filters.status);
    }

    if (filters.course) {
      filtered = filtered.filter(app => app.courseId === filters.course);
    }

    setFilteredApplications(filtered);
  };

  const handleStatusUpdate = async (applicationId, newStatus, notes = '') => {
    try {
      setUpdating(true);
      const response = await instituteAPI.updateApplicationStatus(applicationId, {
        status: newStatus,
        notes
      });

      if (response.success) {
        // Update local state
        setApplications(prev => prev.map(app => 
          app.id === applicationId 
            ? { ...app, status: newStatus }
            : app
        ));
        setSelectedApplication(null);
      }
    } catch (error) {
      console.error('Error updating application:', error);
    } finally {
      setUpdating(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'admitted': return 'success';
      case 'rejected': return 'error';
      case 'pending': return 'warning';
      default: return 'info';
    }
  };

  const getStatusActions = (application) => {
    if (application.status !== 'pending') return null;

    return (
      <div className="status-actions">
        <button
          onClick={() => handleStatusUpdate(application.id, 'admitted', 'Congratulations! You have been admitted.')}
          className="btn btn-success btn-small"
          disabled={updating}
        >
          Admit
        </button>
        <button
          onClick={() => handleStatusUpdate(application.id, 'rejected', 'Thank you for your application. Unfortunately...')}
          className="btn btn-error btn-small"
          disabled={updating}
        >
          Reject
        </button>
        <button
          onClick={() => setSelectedApplication(application)}
          className="btn btn-outline btn-small"
        >
          Review
        </button>
      </div>
    );
  };

  if (loading) {
    return <LoadingSpinner text="Loading applications..." />;
  }

  return (
    <div className="application-review">
      <div className="page-header">
        <h1>Student Applications</h1>
        <p>Review and manage student applications for your courses</p>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-grid">
          <div className="form-group">
            <label htmlFor="statusFilter">Status</label>
            <select
              id="statusFilter"
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="admitted">Admitted</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="courseFilter">Course</label>
            <select
              id="courseFilter"
              value={filters.course}
              onChange={(e) => setFilters(prev => ({ ...prev, course: e.target.value }))}
            >
              <option value="">All Courses</option>
              {courses.map(course => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Applications List */}
      <div className="applications-container">
        {filteredApplications.length > 0 ? (
          <div className="applications-list">
            {filteredApplications.map(application => (
              <div key={application.id} className="application-card detailed">
                <div className="application-header">
                  <div className="student-info">
                    <h3>{application.student?.name || 'Student'}</h3>
                    <p>{application.student?.email}</p>
                  </div>
                  <div className="application-meta">
                    <span className={`status-badge ${getStatusColor(application.status)}`}>
                      {application.status}
                    </span>
                    <span className="applied-date">
                      {new Date(application.appliedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="application-details">
                  <div className="detail-section">
                    <h4>Course Information</h4>
                    <p><strong>Course:</strong> {application.course?.name}</p>
                    <p><strong>Faculty:</strong> {application.course?.faculty}</p>
                  </div>

                  {application.grades && Object.keys(application.grades).length > 0 && (
                    <div className="detail-section">
                      <h4>Academic Grades</h4>
                      <div className="grades-grid">
                        {Object.entries(application.grades).map(([subject, grade]) => (
                          <div key={subject} className="grade-item">
                            <span className="subject">{subject}:</span>
                            <span className="grade">{grade}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {application.transcript && (
                    <div className="detail-section">
                      <h4>Transcript</h4>
                      <p>
                        <strong>GPA:</strong> {application.transcript.gpa || 'N/A'} | 
                        <strong> Verified:</strong> {application.transcript.verified ? 'Yes' : 'No'}
                      </p>
                    </div>
                  )}

                  {application.qualificationScore && (
                    <div className="detail-section">
                      <h4>Qualification Assessment</h4>
                      <div className="qualification-score">
                        <div className="score-bar">
                          <div 
                            className="score-fill"
                            style={{ width: `${application.qualificationScore}%` }}
                          ></div>
                        </div>
                        <span className="score-text">
                          {application.qualificationScore}% Match
                        </span>
                      </div>
                      <p className={`qualification-status ${application.isQualified ? 'qualified' : 'not-qualified'}`}>
                        {application.isQualified ? '✅ Meets requirements' : '❌ Does not meet requirements'}
                      </p>
                    </div>
                  )}
                </div>

                <div className="application-footer">
                  {getStatusActions(application)}
                  
                  {application.status !== 'pending' && application.notes && (
                    <div className="application-notes">
                      <strong>Notes:</strong> {application.notes}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📝</div>
            <h3>No Applications Found</h3>
            <p>
              {applications.length === 0 
                ? "You haven't received any applications yet."
                : "No applications match your current filters."
              }
            </p>
            {applications.length === 0 && (
              <a href="/institute/courses" className="btn btn-primary">
                Manage Courses
              </a>
            )}
          </div>
        )}
      </div>

      {/* Application Detail Modal */}
      {selectedApplication && (
        <div className="modal-overlay">
          <div className="modal-content large">
            <div className="modal-header">
              <h2>Review Application</h2>
              <button
                onClick={() => setSelectedApplication(null)}
                className="close-btn"
              >
                ×
              </button>
            </div>

            <div className="modal-body">
              <div className="application-detail">
                <div className="student-profile">
                  <h3>{selectedApplication.student?.name}</h3>
                  <p>{selectedApplication.student?.email}</p>
                  {selectedApplication.student?.phone && (
                    <p>Phone: {selectedApplication.student.phone}</p>
                  )}
                </div>

                <div className="course-info">
                  <h4>Applied Course</h4>
                  <p><strong>{selectedApplication.course?.name}</strong></p>
                  <p>{selectedApplication.course?.faculty}</p>
                </div>

                {selectedApplication.grades && Object.keys(selectedApplication.grades).length > 0 && (
                  <div className="academic-grades">
                    <h4>Academic Performance</h4>
                    <div className="grades-table">
                      <table>
                        <thead>
                          <tr>
                            <th>Subject</th>
                            <th>Grade</th>
                            <th>Required</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(selectedApplication.grades).map(([subject, grade]) => {
                            const requiredGrade = selectedApplication.course?.minimumGrades?.[subject];
                            const meetsRequirement = !requiredGrade || 
                              (grade && requiredGrade && 
                               ['A+', 'A', 'B', 'C', 'D', 'F'].indexOf(grade) <= 
                               ['A+', 'A', 'B', 'C', 'D', 'F'].indexOf(requiredGrade));
                            
                            return (
                              <tr key={subject}>
                                <td>{subject}</td>
                                <td>{grade}</td>
                                <td>{requiredGrade || 'N/A'}</td>
                                <td>
                                  <span className={`requirement-status ${meetsRequirement ? 'met' : 'not-met'}`}>
                                    {meetsRequirement ? '✅ Met' : '❌ Not Met'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="qualification-summary">
                  <h4>Qualification Summary</h4>
                  <div className="summary-card">
                    <div className="score-display">
                      <div className="score-circle">
                        <span>{selectedApplication.qualificationScore}%</span>
                      </div>
                      <div className="score-info">
                        <p><strong>Overall Match Score</strong></p>
                        <p className={selectedApplication.isQualified ? 'qualified' : 'not-qualified'}>
                          {selectedApplication.isQualified ? 'Qualified for admission' : 'Does not meet requirements'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="decision-section">
                  <h4>Admission Decision</h4>
                  <div className="decision-actions">
                    <button
                      onClick={() => handleStatusUpdate(
                        selectedApplication.id, 
                        'admitted',
                        'Congratulations! You have been admitted to the program.'
                      )}
                      className="btn btn-success"
                      disabled={updating || !selectedApplication.isQualified}
                    >
                      {updating ? 'Processing...' : 'Admit Student'}
                    </button>
                    <button
                      onClick={() => {
                        const reason = prompt('Please provide reason for rejection:');
                        if (reason) {
                          handleStatusUpdate(selectedApplication.id, 'rejected', reason);
                        }
                      }}
                      className="btn btn-error"
                      disabled={updating}
                    >
                      {updating ? 'Processing...' : 'Reject Application'}
                    </button>
                    <button
                      onClick={() => setSelectedApplication(null)}
                      className="btn btn-outline"
                      disabled={updating}
                    >
                      Cancel
                    </button>
                  </div>
                  
                  {!selectedApplication.isQualified && (
                    <div className="warning-message">
                      <p>⚠️ This student does not meet the course requirements. Admission is not recommended.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApplicationReview;