import React, { useState, useEffect } from 'react';
import { useAuthContext } from '../../contexts/AuthContext';
import { studentAPI, publicAPI } from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import './Student.css';

const CourseApplication = () => {
  const { user } = useAuthContext();
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    faculty: '',
    institution: ''
  });
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [applicationData, setApplicationData] = useState({
    grades: {},
    personalStatement: ''
  });

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    filterCourses();
  }, [courses, filters]);

  const loadCourses = async () => {
    try {
      setLoading(true);
      const response = await publicAPI.getCourses();
      if (response.success) {
        setCourses(response.data.courses);
      }
    } catch (error) {
      console.error('Error loading courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterCourses = () => {
    let filtered = courses;

    if (filters.search) {
      filtered = filtered.filter(course =>
        course.name.toLowerCase().includes(filters.search.toLowerCase()) ||
        course.description.toLowerCase().includes(filters.search.toLowerCase()) ||
        course.institutionName.toLowerCase().includes(filters.search.toLowerCase())
      );
    }

    if (filters.faculty) {
      filtered = filtered.filter(course =>
        course.faculty === filters.faculty
      );
    }

    if (filters.institution) {
      filtered = filtered.filter(course =>
        course.institutionName === filters.institution
      );
    }

    setFilteredCourses(filtered);
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleApplyClick = (course) => {
    setSelectedCourse(course);
    setShowApplicationModal(true);
  };

  const handleGradeChange = (subject, grade) => {
    setApplicationData(prev => ({
      ...prev,
      grades: {
        ...prev.grades,
        [subject]: grade
      }
    }));
  };

  const handleSubmitApplication = async () => {
    if (!selectedCourse) return;

    try {
      setApplying(true);
      const applicationDataToSend = {
        courseId: selectedCourse.id,
        grades: applicationData.grades,
        personalStatement: applicationData.personalStatement
      };

      const response = await studentAPI.applyForCourse(applicationDataToSend);
      
      if (response.success) {
        alert('Application submitted successfully!');
        setShowApplicationModal(false);
        setSelectedCourse(null);
        setApplicationData({ grades: {}, personalStatement: '' });
      } else {
        alert(response.error || 'Failed to submit application');
      }
    } catch (error) {
      alert('Error submitting application');
    } finally {
      setApplying(false);
    }
  };

  const getUniqueFaculties = () => {
    return [...new Set(courses.map(course => course.faculty))].filter(Boolean);
  };

  const getUniqueInstitutions = () => {
    return [...new Set(courses.map(course => course.institutionName))].filter(Boolean);
  };

  if (loading) {
    return <LoadingSpinner text="Loading available courses..." />;
  }

  return (
    <div className="course-application">
      <div className="page-header">
        <h1>Browse Courses</h1>
        <p>Discover and apply to courses from approved institutions</p>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search courses, institutions..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-grid">
          <select
            value={filters.faculty}
            onChange={(e) => handleFilterChange('faculty', e.target.value)}
            className="filter-select"
          >
            <option value="">All Faculties</option>
            {getUniqueFaculties().map(faculty => (
              <option key={faculty} value={faculty}>{faculty}</option>
            ))}
          </select>

          <select
            value={filters.institution}
            onChange={(e) => handleFilterChange('institution', e.target.value)}
            className="filter-select"
          >
            <option value="">All Institutions</option>
            {getUniqueInstitutions().map(institution => (
              <option key={institution} value={institution}>{institution}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Courses Grid */}
      <div className="courses-grid">
        {filteredCourses.length > 0 ? (
          filteredCourses.map(course => (
            <div key={course.id} className="course-card">
              <div className="course-header">
                <h3>{course.name}</h3>
                <span className="institution-badge">{course.institutionName}</span>
              </div>
              
              <p className="course-description">{course.description}</p>
              
              <div className="course-details">
                <div className="detail-item">
                  <span className="label">Faculty:</span>
                  <span className="value">{course.faculty}</span>
                </div>
                <div className="detail-item">
                  <span className="label">Duration:</span>
                  <span className="value">{course.duration} months</span>
                </div>
                <div className="detail-item">
                  <span className="label">Available Seats:</span>
                  <span className="value">{course.availableSeats || course.seats}</span>
                </div>
              </div>

              <div className="course-requirements">
                <h4>Requirements:</h4>
                {course.requirements ? (
                  <ul>
                    {Object.entries(course.requirements).map(([subject, grade]) => (
                      <li key={subject}>{subject}: Minimum {grade}</li>
                    ))}
                  </ul>
                ) : (
                  <p>No specific requirements</p>
                )}
              </div>

              <button
                onClick={() => handleApplyClick(course)}
                className="btn btn-primary apply-btn"
                disabled={course.availableSeats === 0}
              >
                {course.availableSeats === 0 ? 'No Seats Available' : 'Apply Now'}
              </button>
            </div>
          ))
        ) : (
          <div className="empty-state">
            <h3>No courses found</h3>
            <p>Try adjusting your search filters</p>
          </div>
        )}
      </div>

      {/* Application Modal */}
      {showApplicationModal && selectedCourse && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Apply to {selectedCourse.name}</h2>
              <button
                onClick={() => setShowApplicationModal(false)}
                className="close-btn"
              >
                ×
              </button>
            </div>

            <div className="modal-body">
              <div className="application-info">
                <p><strong>Institution:</strong> {selectedCourse.institutionName}</p>
                <p><strong>Faculty:</strong> {selectedCourse.faculty}</p>
              </div>

              <div className="grades-section">
                <h4>Enter Your Grades</h4>
                {selectedCourse.requirements && Object.keys(selectedCourse.requirements).length > 0 ? (
                  <div className="grades-inputs">
                    {Object.keys(selectedCourse.requirements).map(subject => (
                      <div key={subject} className="grade-input">
                        <label>{subject} (Min: {selectedCourse.requirements[subject]})</label>
                        <select
                          value={applicationData.grades[subject] || ''}
                          onChange={(e) => handleGradeChange(subject, e.target.value)}
                          required
                        >
                          <option value="">Select Grade</option>
                          <option value="A+">A+</option>
                          <option value="A">A</option>
                          <option value="B">B</option>
                          <option value="C">C</option>
                          <option value="D">D</option>
                          <option value="F">F</option>
                        </select>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>No specific grade requirements for this course.</p>
                )}
              </div>

              <div className="personal-statement">
                <label htmlFor="personalStatement">Personal Statement (Optional)</label>
                <textarea
                  id="personalStatement"
                  value={applicationData.personalStatement}
                  onChange={(e) => setApplicationData(prev => ({
                    ...prev,
                    personalStatement: e.target.value
                  }))}
                  placeholder="Tell us why you're interested in this course..."
                  rows="4"
                />
              </div>
            </div>

            <div className="modal-actions">
              <button
                onClick={() => setShowApplicationModal(false)}
                className="btn btn-outline"
                disabled={applying}
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitApplication}
                className="btn btn-primary"
                disabled={applying}
              >
                {applying ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseApplication;