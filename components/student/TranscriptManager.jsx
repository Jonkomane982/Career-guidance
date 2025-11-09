import React, { useState, useEffect } from 'react';
import { useAuthContext } from '../../contexts/AuthContext';
import { studentAPI } from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import './Student.css';

const TranscriptManager = () => {
  const { user } = useAuthContext();
  const [transcript, setTranscript] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadData, setUploadData] = useState({
    file: null,
    fileName: '',
    fileSize: 0,
    grades: {},
    institution: '',
    graduationYear: new Date().getFullYear()
  });

  useEffect(() => {
    loadTranscript();
  }, []);

  const loadTranscript = async () => {
    try {
      setLoading(true);
      // This would typically come from studentAPI.getTranscript()
      // For now, we'll simulate loading
      setTimeout(() => {
        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Error loading transcript:', error);
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        alert('Please select a PDF file');
        return;
      }

      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        alert('File size must be less than 10MB');
        return;
      }

      setUploadData(prev => ({
        ...prev,
        file,
        fileName: file.name,
        fileSize: file.size
      }));
    }
  };

  const handleGradeChange = (subject, grade) => {
    setUploadData(prev => ({
      ...prev,
      grades: {
        ...prev.grades,
        [subject]: grade
      }
    }));
  };

  const addGradeField = () => {
    const subject = prompt('Enter subject name:');
    if (subject && !uploadData.grades[subject]) {
      setUploadData(prev => ({
        ...prev,
        grades: {
          ...prev.grades,
          [subject]: ''
        }
      }));
    }
  };

  const removeGradeField = (subject) => {
    setUploadData(prev => ({
      ...prev,
      grades: Object.fromEntries(
        Object.entries(prev.grades).filter(([key]) => key !== subject)
      )
    }));
  };

  const handleUpload = async () => {
    if (!uploadData.file) {
      alert('Please select a file to upload');
      return;
    }

    try {
      setUploading(true);
      
      // Simulate file upload and transcript creation
      const transcriptData = {
        fileUrl: URL.createObjectURL(uploadData.file), // In real app, this would be from cloud storage
        fileName: uploadData.fileName,
        fileSize: uploadData.fileSize,
        grades: uploadData.grades,
        institution: uploadData.institution,
        graduationYear: uploadData.graduationYear
      };

      const response = await studentAPI.uploadTranscript(transcriptData);
      
      if (response.success) {
        alert('Transcript uploaded successfully! It will be verified by administrators.');
        setShowUploadModal(false);
        setUploadData({
          file: null,
          fileName: '',
          fileSize: 0,
          grades: {},
          institution: '',
          graduationYear: new Date().getFullYear()
        });
        loadTranscript(); // Reload transcript data
      } else {
        alert(response.error || 'Failed to upload transcript');
      }
    } catch (error) {
      alert('Error uploading transcript');
    } finally {
      setUploading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return <LoadingSpinner text="Loading transcript information..." />;
  }

  return (
    <div className="transcript-manager">
      <div className="page-header">
        <h1>Academic Transcript</h1>
        <p>Manage your academic records for course applications and job matching</p>
      </div>

      {/* Current Transcript Status */}
      <div className="transcript-status">
        {transcript ? (
          <div className="transcript-card verified">
            <div className="status-header">
              <h3>📄 {transcript.fileName}</h3>
              <span className={`status-badge ${transcript.verified ? 'success' : 'warning'}`}>
                {transcript.verified ? 'Verified' : 'Pending Verification'}
              </span>
            </div>
            
            <div className="transcript-details">
              <div className="detail-item">
                <strong>Institution:</strong> {transcript.institution}
              </div>
              <div className="detail-item">
                <strong>Graduation Year:</strong> {transcript.graduationYear}
              </div>
              <div className="detail-item">
                <strong>GPA:</strong> {transcript.gpa || 'Not calculated'}
              </div>
              <div className="detail-item">
                <strong>Uploaded:</strong> {new Date(transcript.uploadedAt).toLocaleDateString()}
              </div>
            </div>

            {transcript.verified && (
              <div className="verification-info">
                <p>✅ Verified by administrator on {new Date(transcript.verifiedAt).toLocaleDateString()}</p>
              </div>
            )}

            <div className="transcript-actions">
              <a href={transcript.fileUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                View Transcript
              </a>
              <button className="btn btn-outline" onClick={() => setShowUploadModal(true)}>
                Update Transcript
              </button>
            </div>
          </div>
        ) : (
          <div className="empty-transcript">
            <div className="empty-icon">📄</div>
            <h3>No Transcript Uploaded</h3>
            <p>Upload your academic transcript to apply for courses and get job recommendations</p>
            <button 
              className="btn btn-primary"
              onClick={() => setShowUploadModal(true)}
            >
              Upload Transcript
            </button>
          </div>
        )}
      </div>

      {/* Benefits Section */}
      <div className="benefits-section">
        <h3>Why Upload Your Transcript?</h3>
        <div className="benefits-grid">
          <div className="benefit-card">
            <div className="benefit-icon">🎓</div>
            <h4>Course Applications</h4>
            <p>Automatic qualification checking for courses</p>
          </div>
          <div className="benefit-card">
            <div className="benefit-icon">💼</div>
            <h4>Job Matching</h4>
            <p>Get matched with jobs that fit your qualifications</p>
          </div>
          <div className="benefit-card">
            <div className="benefit-icon">⚡</div>
            <h4>Quick Applications</h4>
            <p>Fast-track your course and job applications</p>
          </div>
          <div className="benefit-card">
            <div className="benefit-icon">🔒</div>
            <h4>Secure & Private</h4>
            <p>Your transcript is securely stored and verified</p>
          </div>
        </div>
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="modal-overlay">
          <div className="modal-content large">
            <div className="modal-header">
              <h2>Upload Academic Transcript</h2>
              <button
                onClick={() => setShowUploadModal(false)}
                className="close-btn"
              >
                ×
              </button>
            </div>

            <div className="modal-body">
              {/* File Upload Section */}
              <div className="upload-section">
                <h4>Transcript File</h4>
                <div className="file-upload-area">
                  <input
                    type="file"
                    id="transcriptFile"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileSelect}
                    className="file-input"
                  />
                  <label htmlFor="transcriptFile" className="file-upload-label">
                    {uploadData.file ? (
                      <div className="file-selected">
                        <span className="file-name">{uploadData.fileName}</span>
                        <span className="file-size">{formatFileSize(uploadData.fileSize)}</span>
                      </div>
                    ) : (
                      <div className="file-placeholder">
                        <div className="upload-icon">📄</div>
                        <p>Click to select transcript file</p>
                        <small>PDF, DOC, DOCX (Max 10MB)</small>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              {/* Institution Information */}
              <div className="form-section">
                <h4>Institution Information</h4>
                <div className="form-group">
                  <label htmlFor="institution">Institution Name *</label>
                  <input
                    type="text"
                    id="institution"
                    value={uploadData.institution}
                    onChange={(e) => setUploadData(prev => ({
                      ...prev,
                      institution: e.target.value
                    }))}
                    placeholder="Enter your institution name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="graduationYear">Graduation Year *</label>
                  <input
                    type="number"
                    id="graduationYear"
                    value={uploadData.graduationYear}
                    onChange={(e) => setUploadData(prev => ({
                      ...prev,
                      graduationYear: parseInt(e.target.value)
                    }))}
                    min="1900"
                    max={new Date().getFullYear() + 5}
                    required
                  />
                </div>
              </div>

              {/* Grades Input (Optional) */}
              <div className="grades-section">
                <div className="section-header">
                  <h4>Academic Grades (Optional)</h4>
                  <button
                    type="button"
                    onClick={addGradeField}
                    className="btn btn-outline btn-small"
                  >
                    + Add Subject
                  </button>
                </div>
                
                <p className="section-description">
                  Adding your grades helps with automatic qualification checking
                </p>

                <div className="grades-inputs">
                  {Object.entries(uploadData.grades).map(([subject, grade]) => (
                    <div key={subject} className="grade-input-row">
                      <input
                        type="text"
                        value={subject}
                        onChange={(e) => {
                          const newSubject = e.target.value;
                          const newGrades = { ...uploadData.grades };
                          delete newGrades[subject];
                          newGrades[newSubject] = grade;
                          setUploadData(prev => ({
                            ...prev,
                            grades: newGrades
                          }));
                        }}
                        placeholder="Subject name"
                        className="subject-input"
                      />
                      <select
                        value={grade}
                        onChange={(e) => handleGradeChange(subject, e.target.value)}
                        className="grade-select"
                      >
                        <option value="">Select Grade</option>
                        <option value="A+">A+</option>
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="D">D</option>
                        <option value="F">F</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeGradeField(subject)}
                        className="remove-btn"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button
                onClick={() => setShowUploadModal(false)}
                className="btn btn-outline"
                disabled={uploading}
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                className="btn btn-primary"
                disabled={uploading || !uploadData.file || !uploadData.institution}
              >
                {uploading ? 'Uploading...' : 'Upload Transcript'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TranscriptManager;