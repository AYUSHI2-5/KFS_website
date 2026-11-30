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

  // Load remembered email if available, otherwise set default demo email
  const savedEmail = localStorage.getItem('kfs_admin_remembered_email');
  if (savedEmail && emailInput) {
    emailInput.value = savedEmail;
    if (rememberMe) rememberMe.checked = true;
    if (passwordInput) passwordInput.focus();
  } else if (emailInput && !emailInput.value) {
    // Helpful prefill for instant convenience
    emailInput.value = 'kfs01@gmail.com';
    if (passwordInput) passwordInput.focus();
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
      showAlert('To reset your credentials, please contact KFS Support at +91 99968 25393 or support@kfsagro.com.', 'success');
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

      // Check credentials (Email: kfs01@gmail.com | Password: admin123)
      setTimeout(() => {
        const normalizedEmail = email.toLowerCase();
        const isValidEmail = normalizedEmail === 'kfs01@gmail.com' ||
                             normalizedEmail === 'admin@kfsagro.com' || 
                             normalizedEmail === 'admin';
        const isValidPassword = password === 'admin123';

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

          // Store temporary admin session flag
          sessionStorage.setItem('kfs_admin_authenticated', 'true');
          sessionStorage.setItem('kfs_admin_email', email);

          // Redirect to the blank dashboard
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

          if (!isValidEmail) {
            showAlert('Invalid email address. Please use kfs01@gmail.com.');
            if (emailInput) emailInput.focus();
          } else {
            showAlert('Incorrect password. Please enter admin123.');
            if (passwordInput) {
              passwordInput.value = '';
              passwordInput.focus();
            }
          }
        }
      }, 500);
    });
  }
});
