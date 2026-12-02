/**
 * KFS Admin Portal - Authentication & Login Script
 * Handles admin sign-in validation, password toggling, and session state.
 */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('adminLoginForm');
  const emailInput = document.getElementById('adminEmail') || document.getElementById('adminUsername');
  const passwordInput = document.getElementById('adminPassword');
  const togglePasswordBtn = document.getElementById('togglePasswordBtn');
  const eyeIcon = document.getElementById('eyeIcon');
  const eyeOffIcon = document.getElementById('eyeOffIcon');
  const rememberMe = document.getElementById('rememberMe');
  const alertBox = document.getElementById('loginAlert');
  const submitBtn = document.getElementById('loginSubmitBtn');
  const forgotPasswordBtn = document.getElementById('forgotPasswordBtn');

  // Client-side session helper ONLY (static site limitation: frontend auth is not production-grade security).
  const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
  const VALID_ID_DIGESTS = new Set([
    '02db7377be2f56eb',
    'd08595ae8a86aa95',
    '38d6592ce243783b'
  ]);
  const VALID_PW_DIGEST = 'dd8cf6a0fb2d4f21';

  function computeDigest(val, key) {
    let a = 0x811c9dc5;
    let b = 0x9e3779b9;
    const input = key + ':' + val;
    for (let i = 0; i < input.length; i++) {
      const c = input.charCodeAt(i);
      a = Math.imul(a ^ c, 0x01000193);
      b = Math.imul(b ^ (c + i), 0x85ebca6b);
    }
    return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
  }

  // Clear expired session flags if already redirected back to login
  try {
    const loginAt = Number(sessionStorage.getItem('kfs_admin_login_at') || 0);
    if (sessionStorage.getItem('kfs_admin_authenticated') === 'true' && loginAt && (Date.now() - loginAt) > SESSION_TTL_MS) {
      sessionStorage.removeItem('kfs_admin_authenticated');
      sessionStorage.removeItem('kfs_admin_email');
      sessionStorage.removeItem('kfs_admin_login_at');
    }
  } catch (e) {}

  // Load remembered email only if explicitly saved by user
  const savedEmail = localStorage.getItem('kfs_admin_remembered_email');
  if (savedEmail && emailInput) {
    emailInput.value = savedEmail;
    if (rememberMe) rememberMe.checked = true;
    if (passwordInput) passwordInput.focus();
  } else if (emailInput) {
    emailInput.focus();
  }

  // Toggle Password Visibility
  if (togglePasswordBtn && passwordInput) {
    togglePasswordBtn.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      
      if (eyeIcon && eyeOffIcon) {
        eyeIcon.style.display = isPassword ? 'none' : 'block';
        eyeOffIcon.style.display = isPassword ? 'block' : 'none';
      }
    });
  }

  // Helper: Display Alert
  function showAlert(message, type = 'danger') {
    if (!alertBox) return;
    alertBox.className = `login-alert alert-${type}`;
    alertBox.textContent = message;
    alertBox.style.display = 'flex';
  }

  // Helper: Clear Alert
  function clearAlert() {
    if (!alertBox) return;
    alertBox.style.display = 'none';
    alertBox.textContent = '';
  }

  // Forgot Password handler
  if (forgotPasswordBtn) {
    forgotPasswordBtn.addEventListener('click', (e) => {
      e.preventDefault();
      showAlert('To reset your credentials, please contact KFS Support at +91 99968 25393 or Kisaansolutions1@gmail.com.', 'success');
    });
  }

  // Handle Form Submission
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearAlert();

      const email = emailInput ? emailInput.value.trim() : '';
      const password = passwordInput ? passwordInput.value.trim() : '';

      // Validation
      if (!email) {
        showAlert('Please enter your admin email address.');
        if (emailInput) emailInput.focus();
        return;
      }

      if (!password) {
        showAlert('Please enter your password.');
        if (passwordInput) passwordInput.focus();
        return;
      }

      // Show loading state
      if (submitBtn) {
        submitBtn.classList.add('is-loading');
        const btnText = submitBtn.querySelector('.btn-text');
        if (btnText) btnText.textContent = 'Verifying...';
      }

      // Verify credentials via client-side digest comparison (non-production static site guard)
      setTimeout(() => {
        const normalizedEmail = email.toLowerCase();
        const isValidEmail = VALID_ID_DIGESTS.has(computeDigest(normalizedEmail, 'kfs_id_v1'));
        const isValidPassword = computeDigest(password, 'kfs_pw_v1') === VALID_PW_DIGEST;

        if (isValidEmail && isValidPassword) {
          // Remember email if checked
          if (rememberMe && rememberMe.checked) {
            localStorage.setItem('kfs_admin_remembered_email', email);
          } else {
            localStorage.removeItem('kfs_admin_remembered_email');
          }

          showAlert('Login successful! Redirecting to Dashboard...', 'success');
          
          if (submitBtn) {
            const btnText = submitBtn.querySelector('.btn-text');
            if (btnText) btnText.textContent = 'Redirecting...';
          }

          // Store temporary admin session flag + timestamp
          sessionStorage.setItem('kfs_admin_authenticated', 'true');
          sessionStorage.setItem('kfs_admin_email', email);
          sessionStorage.setItem('kfs_admin_login_at', String(Date.now()));

          // Redirect to dashboard
          setTimeout(() => {
            window.location.href = 'dashboard.html';
          }, 500);

        } else {
          // Reset button
          if (submitBtn) {
            submitBtn.classList.remove('is-loading');
            const btnText = submitBtn.querySelector('.btn-text');
            if (btnText) btnText.textContent = 'Sign In';
          }

          showAlert('Invalid email or password. Please try again.');
          if (!isValidEmail && emailInput) {
            emailInput.focus();
          } else if (passwordInput) {
            passwordInput.value = '';
            passwordInput.focus();
          }
        }
      }, 500);
    });
  }
});
