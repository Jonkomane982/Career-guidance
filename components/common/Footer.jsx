import React from 'react';
import './Common.css';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-content">
          <div className="footer-section">
            <h3>🎓 CareerGuide</h3>
            <p>Connecting students with educational institutions and career opportunities in Lesotho.</p>
            <div className="social-links">
              <a href="#" aria-label="Facebook">📘</a>
              <a href="#" aria-label="Twitter">🐦</a>
              <a href="#" aria-label="LinkedIn">💼</a>
            </div>
          </div>

          <div className="footer-section">
            <h4>For Students</h4>
            <ul>
              <li><a href="/courses">Browse Courses</a></li>
              <li><a href="/institutions">Find Institutions</a></li>
              <li><a href="/jobs">Job Opportunities</a></li>
              <li><a href="/applications">My Applications</a></li>
            </ul>
          </div>

          <div className="footer-section">
            <h4>For Institutions</h4>
            <ul>
              <li><a href="/institute/register">Register Institution</a></li>
              <li><a href="/institute/courses">Manage Courses</a></li>
              <li><a href="/institute/applications">View Applications</a></li>
            </ul>
          </div>

          <div className="footer-section">
            <h4>For Companies</h4>
            <ul>
              <li><a href="/company/register">Register Company</a></li>
              <li><a href="/company/jobs">Post Jobs</a></li>
              <li><a href="/company/applicants">Find Talent</a></li>
            </ul>
          </div>

          <div className="footer-section">
            <h4>Support</h4>
            <ul>
              <li><a href="/help">Help Center</a></li>
              <li><a href="/contact">Contact Us</a></li>
              <li><a href="/privacy">Privacy Policy</a></li>
              <li><a href="/terms">Terms of Service</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; 2024 Career Guidance Platform. All rights reserved.</p>
          <p>Built with ❤️ for Lesotho's education sector</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;