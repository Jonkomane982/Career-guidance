import React, { useState, useEffect } from 'react';
import { useAuthContext } from '../../contexts/AuthContext';
import { instituteAPI } from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import './Institute.css';

const CourseManager = () => {
  const { user } = useAuthContext();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    duration: '',
    faculty: '',
    seats: '',
    requirements: {},
    minimumGrades: {},
    applicationDeadline: '',
    tuitionFee: ''
  });

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      setLoading(true);
      const response = await instituteAPI.getCourses();
      if (response.success) {
        setCourses(response.data.courses || []);
      }
    } catch (error) {
      console.error('Error loading courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleRequirementChange = (subject, grade) => {
    setFormData(prev => ({
      ...prev,
      minimumGrades: {
        ...prev.minimumGrades,
        [subject]: grade
      }
    }));
  };

  const addRequirementField = () => {
    const subject = prompt('Enter subject name:');
    if (subject && !formData.minimumGrades[subject]) {
      setFormData(prev => ({
        ...prev,
        minimumGrades: {
          ...prev.minimumGrades,
          [subject]: ''
        }
      }));
    }
  };

  const removeRequirementField = (subject) => {
    setFormData(prev => ({
      ...prev,
      minimumGrades: Object.fromEntries(
        Object.entries(prev.minimumGrades).filter(([key]) => key !== subject)
      )
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const courseData = {
        ...formData,
        seats: parseInt(formData.seats),
        duration: parseInt(formData.duration),
        tuitionFee: parseFloat(formData.tuitionFee) || 0,
        applicationDeadline: formData.applicationDeadline || null
      };

      let response;
      if (editingCourse) {
        response = await instituteAPI.updateCourse(editingCourse.id, courseData);
      } else {
        response = await instituteAPI.addCourse(courseData);
      }

      if (response.success) {
        setShowCourseModal(false);
        setEditingCourse(null);
        setFormData({
          name: '',
          description: '',
          duration: '',
          faculty: '',
          seats: '',
          requirements: {},
          minimumGrades: {},
          applicationDeadline: '',
          tuitionFee: ''
        });
        loadCourses();
      }
    } catch (error) {
      console.error('Error saving course:', error);
    }
  };

  const handleEdit = (course) => {
    setEditingCourse(course);
    setFormData({
      name: course.name,
      description: course.description,
      duration: course.duration.toString(),
      faculty: course.faculty,
      seats: course.seats.toString(),
      requirements: course.requirements || {},
      minimumGrades: course.minimumGrades || {},
      applicationDeadline: course.applicationDeadline ? new Date(course.applicationDeadline).toISOString().split('T')[0] : '',
      tuitionFee: course.tuitionFee?.toString() || ''
    });
    setShowCourseModal(true);
  };

  const handleDelete = async (courseId) => {
    if (window.confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
      try {
        const response = await instituteAPI.deleteCourse(courseId);
        if (response.success) {
          loadCourses();
        }
      } catch (error) {
        alert('Error deleting course: ' + (error.error?.message || 'Course may have existing applications'));
      }
    }
  };

  const getStatusBadge = (course) => {
    if (course.status === 'inactive') return <span className="status-badge error">Inactive</span>;
    if (course.availableSeats === 0) return <span className="status-badge warning">Full</span>;
    return <span className="status-badge success">Active</span>;
  };

  if (loading) {
    return <LoadingSpinner text="Loading courses..." />;
  }

  return (
    <div className="course-manager">
      <div className="page-header">
        <div className="header-content">
          <h1>Course Management</h1>
          <p>Manage your course offerings and requirements</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditingCourse(null);
            setFormData({
              name: '',
              description: '',
              duration: '',
              faculty: '',
              seats: '',
              requirements: {},
              minimumGrades: {},
              applicationDeadline: '',
              tuitionFee: ''
            });
            setShowCourseModal(true);
          }}
          disabled={user?.status !== 'approved'}
        >
          + Add New Course
        </button>
      </div>

      {user?.status !== 'approved' && (
        <div className="approval-banner warning">
          <h3>Account Approval Required</h3>
          <p>You need admin approval to add and manage courses. Your account is currently {user?.status}.</p>
        </div>
      )}

      {/* Courses Grid */}
      <div className="courses-grid">
        {courses.length > 0 ? (
          courses.map(course => (
            <div key={course.id} className="course-card">
              <div className="course-header">
                <div className="course-title">
                  <h3>{course.name}</h3>
                  {getStatusBadge(course)}
                </div>
                <div className="course-actions">
                  <button
                    onClick={() => handleEdit(course)}
                    className="btn btn-outline btn-small"
                    disabled={user?.status !== 'approved'}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(course.id)}
                    className="btn btn-outline btn-small error"
                    disabled={user?.status !== 'approved'}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <p className="course-description">{course.description}</p>

              <div className="course-details">
                <div className="detail-row">
                  <span className="label">Faculty:</span>
                  <span className="value">{course.faculty}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Duration:</span>
                  <span className="value">{course.duration} months</span>
                </div>
                <div className="detail-row">
                  <span className="label">Seats:</span>
                  <span className="value">
                    {course.availableSeats || 0} / {course.seats} available
                  </span>
                </div>
                {course.tuitionFee > 0 && (
                  <div className="detail-row">
                    <span className="label">Tuition:</span>
                    <span className="value">LSL {course.tuitionFee}</span>
                  </div>
                )}
              </div>

              {course.minimumGrades && Object.keys(course.minimumGrades).length > 0 && (
                <div className="course-requirements">
                  <h4>Entry Requirements:</h4>
                  <div className="requirements-list">
                    {Object.entries(course.minimumGrades).map(([subject, grade]) => (
                      <span key={subject} className="requirement-tag">
                        {subject}: {grade}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="course-footer">
                <div className="application-stats">
                  <span>{course.applicationCount || 0} applications</span>
                </div>
                <a href={`/institute/applications?course=${course.id}`} className="btn btn-outline btn-small">
                  View Applications
                </a>
              </div>
            </div>
          ))
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📚</div>
            <h3>No Courses Added</h3>
            <p>Start by adding your first course offering</p>
            {user?.status === 'approved' && (
              <button
                className="btn btn-primary"
                onClick={() => setShowCourseModal(true)}
              >
                Add Your First Course
              </button>
            )}
          </div>
        )}
      </div>

      {/* Course Modal */}
      {showCourseModal && (
        <div className="modal-overlay">
          <div className="modal-content large">
            <div className="modal-header">
              <h2>{editingCourse ? 'Edit Course' : 'Add New Course'}</h2>
              <button
                onClick={() => setShowCourseModal(false)}
                className="close-btn"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="name">Course Name *</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., Computer Science"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="faculty">Faculty *</label>
                  <input
                    type="text"
                    id="faculty"
                    name="faculty"
                    value={formData.faculty}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., Faculty of Technology"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="duration">Duration (months) *</label>
                  <input
                    type="number"
                    id="duration"
                    name="duration"
                    value={formData.duration}
                    onChange={handleInputChange}
                    required
                    min="1"
                    max="60"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="seats">Available Seats *</label>
                  <input
                    type="number"
                    id="seats"
                    name="seats"
                    value={formData.seats}
                    onChange={handleInputChange}
                    required
                    min="1"
                    max="1000"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="tuitionFee">Tuition Fee (LSL)</label>
                  <input
                    type="number"
                    id="tuitionFee"
                    name="tuitionFee"
                    value={formData.tuitionFee}
                    onChange={handleInputChange}
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="applicationDeadline">Application Deadline</label>
                  <input
                    type="date"
                    id="applicationDeadline"
                    name="applicationDeadline"
                    value={formData.applicationDeadline}
                    onChange={handleInputChange}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>

              <div className="form-group full-width">
                <label htmlFor="description">Course Description *</label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  required
                  rows="4"
                  placeholder="Describe the course content, objectives, and benefits..."
                />
              </div>

              {/* Minimum Grades Requirements */}
              <div className="requirements-section">
                <div className="section-header">
                  <h4>Minimum Grade Requirements</h4>
                  <button
                    type="button"
                    onClick={addRequirementField}
                    className="btn btn-outline btn-small"
                  >
                    + Add Requirement
                  </button>
                </div>
                
                <p className="section-description">
                  Set minimum grade requirements for each subject
                </p>

                <div className="requirements-inputs">
                  {Object.entries(formData.minimumGrades).map(([subject, grade]) => (
                    <div key={subject} className="requirement-row">
                      <input
                        type="text"
                        value={subject}
                        onChange={(e) => {
                          const newSubject = e.target.value;
                          const newGrades = { ...formData.minimumGrades };
                          delete newGrades[subject];
                          newGrades[newSubject] = grade;
                          setFormData(prev => ({
                            ...prev,
                            minimumGrades: newGrades
                          }));
                        }}
                        placeholder="Subject name"
                        className="subject-input"
                      />
                      <select
                        value={grade}
                        onChange={(e) => handleRequirementChange(subject, e.target.value)}
                        className="grade-select"
                      >
                        <option value="">Select Min Grade</option>
                        <option value="A+">A+</option>
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="D">D</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeRequirementField(subject)}
                        className="remove-btn"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </form>

            <div className="modal-actions">
              <button
                onClick={() => setShowCourseModal(false)}
                className="btn btn-outline"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="btn btn-primary"
                disabled={!formData.name || !formData.description || !formData.faculty || !formData.duration || !formData.seats}
              >
                {editingCourse ? 'Update Course' : 'Create Course'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseManager;