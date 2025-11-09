import React, { useState } from 'react';
import { authService } from '../../services/authService';
import './Auth.css';

const Verification = ({ email, onVerificationComplete, onBack }) => {
  const [code, setCode] = useState(['', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCodeChange = (index, value) => {
    if (value.length <= 1 && /^[0-9]*$/.test(value)) {
      const newCode = [...code];
      newCode[index] = value;
      setCode(newCode);

      // Auto-focus next input
      if (value && index < 4) {
        document.getElementById(`code-${index + 1}`).focus();
      }
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      document.getElementById(`code-${index - 1}`).focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const verificationCode = code.join('');
    
    if (verificationCode.length !== 5) {
      setError('Please enter the complete 5-digit code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // This would typically be handled by the parent component
      // with the complete registration data
      if (onVerificationComplete) {
        onVerificationComplete(verificationCode);
      }
    } catch (err) {
      setError('Invalid verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setLoading(true);
    setError('');
    
    try {
      await authService.startRegistration({ email });
      setError(''); // Clear any previous errors
      // Show success message
      alert('Verification code sent successfully!');
    } catch (err) {
      setError('Failed to resend code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Verify Your Email</h2>
        <div className="verification-info">
          <p>We sent a verification code to:</p>
          <p className="email-display">{email}</p>
          <p className="verification-instructions">
            Enter the 5-digit code below to verify your email address.
          </p>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="verification-form">
          <div className="code-inputs">
            {code.map((digit, index) => (
              <input
                key={index}
                id={`code-${index}`}
                type="text"
                value={digit}
                onChange={(e) => handleCodeChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                maxLength="1"
                pattern="[0-9]"
                required
                className="code-input"
              />
            ))}
          </div>

          <button 
            type="submit" 
            className="auth-button"
            disabled={loading || code.join('').length !== 5}
          >
            {loading ? 'Verifying...' : 'Verify Email'}
          </button>
        </form>

        <div className="verification-actions">
          <p>Didn't receive the code?</p>
          <button 
            type="button" 
            className="resend-button"
            onClick={handleResendCode}
            disabled={loading}
          >
            Resend Code
          </button>
        </div>

        {onBack && (
          <div className="back-action">
            <button 
              type="button" 
              className="auth-button secondary"
              onClick={onBack}
            >
              Back to Registration
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Verification;