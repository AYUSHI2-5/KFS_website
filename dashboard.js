/**
 * KFS Admin Dashboard - Workspace Manager
 * 100% Vanilla JavaScript - Session handling & page section management
 */

document.addEventListener('DOMContentLoaded', () => {
  // Check Authentication Status
  const isAuthenticated = sessionStorage.getItem('kfs_admin_authenticated');
  const userEmail = sessionStorage.getItem('kfs_admin_email') || 'kfs01@gmail.com';
  
  const userEmailDisplay = document.getElementById('userEmailDisplay');
  if (userEmailDisplay) {
    userEmailDisplay.textContent = userEmail;
  }

  // Handle Logout
  const btnLogout = document.getElementById('btnLogout');
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      if (confirm('Are you sure you want to log out of the KFS Admin Dashboard?')) {
        sessionStorage.removeItem('kfs_admin_authenticated');
        sessionStorage.removeItem('kfs_admin_email');
        window.location.href = 'admin.html';
      }
    });
  }

  // Ready hook for adding pages and sections
  window.KFS_CMS = {
    user: userEmail,
    pages: [],
    addPage: function(pageConfig) {
      this.pages.push(pageConfig);
      console.log('Page registered in KFS CMS:', pageConfig.name);
    }
  };
});
