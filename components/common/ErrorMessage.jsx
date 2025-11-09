import React from 'react';
import './ErrorMessage.css';

const ErrorMessage = ({ error, onRetry, onClose }) => {
  if (!error) return null;

  return (
    <div className="error-message">
      <div className="error-content">
        <span className="error-icon">⚠️</span>
        <span className="error-text">{error}</span>
        <div className="error-actions">
          {onRetry && (
            <button className="retry-btn" onClick={onRetry}>
              Try Again
            </button>
          )}
          {onClose && (
            <button className="close-btn" onClick={onClose}>
              ×
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ErrorMessage;