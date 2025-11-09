import React from 'react';
import './Common.css';

const LoadingSpinner = ({ size = 'medium', text = 'Loading...' }) => {
  const getSizeClass = () => {
    switch (size) {
      case 'small': return 'spinner-small';
      case 'large': return 'spinner-large';
      default: return 'spinner-medium';
    }
  };

  return (
    <div className="loading-container">
      <div className={`spinner ${getSizeClass()}`}>
        <div className="spinner-ring"></div>
      </div>
      {text && <p className="loading-text">{text}</p>}
    </div>
  );
};

export const InlineLoading = () => (
  <div className="inline-loading">
    <div className="spinner-ring small"></div>
  </div>
);

export const PageLoading = () => (
  <div className="page-loading">
    <LoadingSpinner size="large" text="Loading, please wait..." />
  </div>
);

export default LoadingSpinner;