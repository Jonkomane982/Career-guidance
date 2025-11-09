// backend/utils/emailService.js
const nodemailer = require('nodemailer');
const { db } = require('../config/firebase');

// Email configuration with enhanced error handling
const createTransporter = () => {
  // Check if credentials exist
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log('   Email credentials missing in .env file');
    console.log('   Please add:');
    console.log('   EMAIL_USER=jonkomanelesoetsa@gmail.com');
    console.log('   EMAIL_PASS=xlxu erob upbn gcti');
    return null;
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      // Enhanced configuration
      pool: true,
      maxConnections: 5,
      maxMessages: 100,
      rateDelta: 1000,
      rateLimit: 5
    });

    return transporter;
  } catch (error) {
    console.error('Failed to create email transporter:', error.message);
    return null;
  }
};

const transporter = createTransporter();

// Verify email configuration
if (transporter) {
  transporter.verify((error, success) => {
    if (error) {
      console.error(' Email configuration failed:', error.message);
      console.log('\n TROUBLESHOOTING GUIDE:');
      console.log('1. Go to: https://myaccount.google.com/apppasswords');
      console.log('2. Enable 2-Factor Authentication first');
      console.log('3. Generate an "App Password" for Mail (16 characters)');
      console.log('4. Use the App Password in .env, NOT your regular password');
      console.log('5. Make sure EMAIL_USER and EMAIL_PASS are in your .env file');
      console.log(`6. Current EMAIL_USER: ${process.env.EMAIL_USER}`);
      console.log(`7. Password length: ${process.env.EMAIL_PASS?.length} characters`);
    } else {
      console.log('Email service is ready to send messages');
      console.log(`Connected as: ${process.env.EMAIL_USER}`);
    }
  });
}

// Generate 5-digit verification code
const generateVerificationCode = () => {
  return Math.floor(10000 + Math.random() * 90000).toString(); // 5-digit code (10000-99999)
};

// Store verification code in Firestore with expiration
const storeVerificationCode = async (email, code) => {
  try {
    const verificationData = {
      email: email.toLowerCase().trim(),
      code: code,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      verified: false,
      attempts: 0,
      maxAttempts: 5
    };

    await db.collection('email_verifications').doc(email.toLowerCase().trim()).set(verificationData);
    console.log(`Verification code stored for: ${email}`);
    return { success: true };
  } catch (error) {
    console.error('Error storing verification code:', error);
    return { success: false, error: error.message };
  }
};

// Verify code from Firestore with enhanced security
const verifyCode = async (email, code) => {
  try {
    const verificationDoc = await db.collection('email_verifications').doc(email.toLowerCase().trim()).get();
    
    if (!verificationDoc.exists) {
      return { success: false, error: 'No verification code found for this email. Please request a new code.' };
    }

    const verificationData = verificationDoc.data();
    
    // Check if code is expired
    if (new Date() > new Date(verificationData.expiresAt)) {
      await db.collection('email_verifications').doc(email.toLowerCase().trim()).delete();
      return { success: false, error: 'Verification code has expired. Please request a new code.' };
    }

    // Check if maximum attempts exceeded
    if (verificationData.attempts >= verificationData.maxAttempts) {
      await db.collection('email_verifications').doc(email.toLowerCase().trim()).delete();
      return { success: false, error: 'Too many failed attempts. Please request a new verification code.' };
    }

    // Check if code matches
    if (verificationData.code !== code) {
      // Increment attempts
      await db.collection('email_verifications').doc(email.toLowerCase().trim()).update({
        attempts: (verificationData.attempts || 0) + 1
      });

      const remainingAttempts = verificationData.maxAttempts - (verificationData.attempts + 1);
      return { 
        success: false, 
        error: `Invalid verification code. ${remainingAttempts} attempts remaining.` 
      };
    }

    // Mark as verified and clean up
    await db.collection('email_verifications').doc(email.toLowerCase().trim()).update({
      verified: true,
      verifiedAt: new Date()
    });

    console.log(`Email verified successfully: ${email}`);
    return { success: true };
  } catch (error) {
    console.error('Error verifying code:', error);
    return { success: false, error: 'Verification failed. Please try again.' };
  }
};

// Clean up expired verification codes
const cleanupExpiredCodes = async () => {
  try {
    const now = new Date();
    const expiredCodes = await db.collection('email_verifications')
      .where('expiresAt', '<', now)
      .get();

    const batch = db.batch();
    expiredCodes.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    await batch.commit();
    console.log(`✅ Cleaned up ${expiredCodes.size} expired verification codes`);
    return expiredCodes.size;
  } catch (error) {
    console.error('Error cleaning up expired codes:', error);
    return 0;
  }
};

// Email templates with enhanced verification system
const emailTemplates = {
  verification: (data) => ({
    subject: 'Verify Your Email - Career Guidance Platform',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #0b0b0bff; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; }
          .header { text-align: center; margin-bottom: 30px; background: linear-gradient(135deg, #14eb1bff 0%, #fbfbfbff 100%); padding: 30px; border-radius: 10px; color: white; }
          .code-display { text-align: center; margin: 30px 0; }
          .verification-code { 
            background: linear-gradient(135deg, #d4d6e3ff 30%, #020202ff 70%); 
            color: white; 
            padding: 25px; 
            border-radius: 10px; 
            display: inline-block; 
            font-size: 36px; 
            font-weight: bold; 
            letter-spacing: 8px; 
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
          }
          .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 8px; margin: 20px 0; }
          .footer { border-top: 1px solid #e5e7eb; margin-top: 30px; padding-top: 20px; text-align: center; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Career Guidance Platform</h1>
            <p>Email Verification Required</p>
          </div>
          
          <p>Hello <strong>${data.name}</strong>,</p>
          <p>Thank you for registering with Career Guidance Platform. To complete your registration and secure your account, please use the verification code below:</p>
          
          <div class="code-display">
            <div class="verification-code">${data.code}</div>
          </div>
          
          <div class="warning">
            <p style="margin: 0; color: #856404;">
              <strong>Important Security Notice:</strong><br>
              This code will expire in <strong>10 minutes</strong> for security reasons.<br>
              You have <strong>5 attempts</strong> to enter the correct code.
            </p>
          </div>
          
          <p><strong>Why verify your email?</strong></p>
          <ul>
            <li>Secure your account against unauthorized access</li>
            <li>Receive important notifications about your applications</li>
            <li>Reset your password if needed</li>
            <li>Get matched with job opportunities</li>
          </ul>
          
          <p>If you didn't request this verification, please ignore this email or contact our support team immediately.</p>
          
          <div class="footer">
            <p style="margin: 0; font-size: 12px;">
              Career Guidance Platform Team<br>
              Connecting Students with Opportunities<br>
              <small>This is an automated message, please do not reply to this email.</small>
            </p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),

  welcome: (data) => ({
    subject: `Welcome to Career Guidance Platform${data.requiresApproval ? ' - Pending Approval' : ''}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; }
          .header { text-align: center; margin-bottom: 30px; background: linear-gradient(135deg, #10b981, #059669); padding: 30px; border-radius: 10px; color: white; }
          .success-box { background: #d1fae5; border: 1px solid #a7f3d0; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .pending-box { background: #fef3c7; border: 1px solid #fcd34d; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .btn { display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #10b981, #059669); color: white; text-decoration: none; border-radius: 8px; font-weight: bold; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1); }
          .footer { border-top: 1px solid #e5e7eb; margin-top: 30px; padding-top: 20px; text-align: center; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${data.requiresApproval ? 'Registration Submitted!' : '🎉 Welcome Aboard!'}</h1>
            <p>${data.requiresApproval ? 'Your application is under review' : 'Your email has been successfully verified'}</p>
          </div>
          
          <p>Hello <strong>${data.name}</strong>,</p>
          
          ${data.requiresApproval ? `
            <div class="pending-box">
              <p style="margin: 0; color: #92400e;">
                <strong>Next Step: Admin Approval Required</strong><br>
                Your ${data.role} account registration has been submitted successfully and is now pending admin approval. 
                You will be notified via email once your account is approved and you can access all platform features.
              </p>
            </div>
            
            <p><strong>What happens next?</strong></p>
            <ul>
              <li>Our admin team will review your registration</li>
              <li>You'll receive an approval notification email</li>
              <li>Once approved, you can login and access all features</li>
              <li>This process typically takes 24-48 hours</li>
            </ul>
          ` : `
            <div class="success-box">
              <p style="margin: 0; color: #065f46;">
                <strong>Email Verified Successfully!</strong><br>
                Your ${data.role} account is now active and ready to use.
              </p>
            </div>
            
            <p><strong>Get Started:</strong></p>
            <ul>
              <li>Explore available courses and institutions</li>
              <li>Apply for courses that match your interests</li>
              <li>Upload your academic transcripts</li>
              <li>Get matched with job opportunities</li>
            </ul>
          `}
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/login" class="btn">
              ${data.requiresApproval ? 'Check Approval Status' : 'Login to Your Account'}
            </a>
          </div>
          
          <p><strong>Need Help?</strong></p>
          <ul>
            <li>Email: lesoetsaemmanueljonkomane@gmail.com</li>
            <li>Phone: +266 5871 0997</li>

            <li>Email: kopanolejone7@gmail.com</li>
            <li>Phone: +266 5921 9573</li>

            <li>Email: tsepisomonokoane24@gmail.com</li>
            <li>Phone: +266 6917 5507</li>

            <li>Support Hours: Mon-Fri, 8AM-5PM</li>
          </ul>
          
          <div class="footer">
            <p style="margin: 0; font-size: 12px;">
              Career Guidance Platform Team<br>
              Connecting Students with Opportunities in Lesotho<br>
              <small>This is an automated message, please do not reply to this email.</small>
            </p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),

  accountApproved: (data) => ({
    subject: 'Your Account Has Been Approved!',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; }
          .header { text-align: center; margin-bottom: 30px; background: linear-gradient(135deg, #10b981, #059669); padding: 30px; border-radius: 10px; color: white; }
          .success-box { background: #d1fae5; border: 1px solid #a7f3d0; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .btn { display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #10b981, #059669); color: white; text-decoration: none; border-radius: 8px; font-weight: bold; }
          .footer { border-top: 1px solid #e5e7eb; margin-top: 30px; padding-top: 20px; text-align: center; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Account Approved!</h1>
            <p>You can now access all platform features</p>
          </div>
          
          <p>Hello <strong>${data.userName}</strong>,</p>
          
          <div class="success-box">
            <p style="margin: 0; color: #065f46;">
              <strong>Great news!</strong> Your ${data.userRole} account has been approved by our admin team.
            </p>
          </div>
          
          <p><strong>What you can do now:</strong></p>
          <ul>
            ${data.userRole === 'institute' ? `
              <li>Add and manage courses</li>
              <li>View student applications</li>
              <li>Publish admissions</li>
              <li>Access analytics and reports</li>
            ` : data.userRole === 'company' ? `
              <li>Post job opportunities</li>
              <li>View qualified applicants</li>
              <li>Track application statistics</li>
              <li>Find talented graduates</li>
            ` : ''}
          </ul>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/dashboard" class="btn">
              Access Your Dashboard
            </a>
          </div>
          
          <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
          
          <div class="footer">
            <p style="margin: 0; font-size: 12px;">
              Career Guidance Platform Team<br>
              <small>This is an automated message, please do not reply to this email.</small>
            </p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),

  passwordReset: (data) => ({
    subject: 'Password Reset Request - Career Guidance Platform',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; }
          .header { text-align: center; margin-bottom: 30px; background: linear-gradient(135deg, #ef4444, #dc2626); padding: 30px; border-radius: 10px; color: white; }
          .warning { background: #fee2e2; border: 1px solid #fecaca; padding: 15px; border-radius: 8px; margin: 20px 0; }
          .btn { display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #ef4444, #dc2626); color: white; text-decoration: none; border-radius: 8px; font-weight: bold; }
          .footer { border-top: 1px solid #e5e7eb; margin-top: 30px; padding-top: 20px; text-align: center; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Reset</h1>
            <p>Secure your account</p>
          </div>
          
          <p>Hello <strong>${data.user.name}</strong>,</p>
          <p>We received a request to reset your password for the Career Guidance Platform account associated with this email address.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${data.resetLink}" class="btn">
              Reset Your Password
            </a>
          </div>
          
          <div class="warning">
            <p style="margin: 0; color: #7f1d1d;">
              <strong>Security Notice:</strong><br>
              This password reset link will expire in <strong>1 hour</strong> for security reasons.<br>
              If you didn't request this password reset, please ignore this email.
            </p>
          </div>
          
          <p><strong>Stay Secure:</strong></p>
          <ul>
            <li>Use a strong, unique password</li>
            <li>Never share your password with anyone</li>
            <li>Enable two-factor authentication if available</li>
            <li>Log out from shared devices</li>
          </ul>
          
          <div class="footer">
            <p style="margin: 0; font-size: 12px;">
              Career Guidance Platform Security Team<br>
              <small>This is an automated security message, please do not reply to this email.</small>
            </p>
          </div>
        </div>
      </body>
      </html>
    `,
  }),

  // ... other existing templates (applicationSubmitted, applicationStatusUpdate, jobNotification, etc.)
  applicationSubmitted: (data) => ({
    subject: 'Application Submitted Successfully',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
        <h2 style="color: #2563eb; text-align: center;">Application Submitted! 📚</h2>
        <p>Hello ${data.student.name},</p>
        <p>Your application for <strong>${data.course.name}</strong> has been submitted successfully.</p>
        <p><strong>Application Details:</strong></p>
        <ul>
          <li>Course: ${data.course.name}</li>
          <li>Institution: ${data.course.institutionName}</li>
          <li>Applied on: ${new Date(data.application.appliedAt).toLocaleDateString()}</li>
          <li>Status: <span style="color: #f59e0b;">Pending</span></li>
        </ul>
        <p>You will be notified when the institution reviews your application.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/applications" 
             style="background-color: #2563eb; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 5px; display: inline-block;">
            View Your Applications
          </a>
        </div>
        <p>Best regards,<br>Career Guidance Platform Team</p>
      </div>
    `,
  }),
};

// Main email sending function with enhanced error handling
const sendEmail = async (to, templateName, data) => {
  try {
    if (!transporter) {
      throw new Error('Email service not configured. Please check your .env file and follow the troubleshooting guide above.');
    }

    const template = emailTemplates[templateName];
    if (!template) {
      throw new Error(`Email template '${templateName}' not found`);
    }

    const emailContent = template(data);

    const mailOptions = {
      from: `"Career Guidance Platform" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: emailContent.subject,
      html: emailContent.html,
    };

    const result = await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${to}: ${templateName}`);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('Error sending email:', error.message);
    return { success: false, error: error.message };
  }
};

// Send verification code email
const sendVerificationCode = async (email, name) => {
  try {
    const code = generateVerificationCode();
    
    console.log(`📧 Sending verification code to: ${email}`);
    console.log(`Verification code: ${code}`);
    
    // Store code in Firestore
    const storeResult = await storeVerificationCode(email, code);
    if (!storeResult.success) {
      throw new Error(storeResult.error);
    }
    
    // Send verification email
    const result = await sendEmail(email, 'verification', {
      name: name,
      code: code
    });
    
    if (result.success) {
      console.log(`Verification code sent to: ${email}`);
      return { success: true, code: code }; // Return code for testing purposes
    } else {
      throw new Error(result.error);
    }
  } catch (error) {
    console.error('Error sending verification code:', error);
    return { success: false, error: error.message };
  }
};

// Batch email sending
const sendBulkEmail = async (recipients, templateName, data) => {
  const results = [];
  
  for (const recipient of recipients) {
    const result = await sendEmail(recipient.email, templateName, {
      ...data,
      user: recipient,
    });
    results.push({ email: recipient.email, ...result });
  }
  
  return results;
};

// Resend verification code
const resendVerificationCode = async (email, name) => {
  try {
    // Delete existing verification code if any
    try {
      await db.collection('email_verifications').doc(email.toLowerCase().trim()).delete();
    } catch (error) {
      // Ignore if document doesn't exist
    }

    return await sendVerificationCode(email, name);
  } catch (error) {
    console.error('Error resending verification code:', error);
    return { success: false, error: error.message };
  }
};

// Schedule cleanup of expired codes every hour
setInterval(() => {
  cleanupExpiredCodes().catch(console.error);
}, 60 * 60 * 1000); // Run every hour

// Initial cleanup on startup
cleanupExpiredCodes().catch(console.error);

module.exports = {
  sendEmail,
  sendBulkEmail,
  sendVerificationCode,
  resendVerificationCode,
  verifyCode,
  cleanupExpiredCodes,
  generateVerificationCode,
  emailTemplates,
};