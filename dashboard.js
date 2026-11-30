/**
 * KFS Admin Dashboard - Content Management Script
 * 100% Vanilla JavaScript - Real-time sync with Homepage Hero Section
 */

document.addEventListener('DOMContentLoaded', () => {
  // Session handling
  const userEmail = sessionStorage.getItem('kfs_admin_email') || 'kfs01@gmail.com';
  const userEmailDisplay = document.getElementById('userEmailDisplay');
  if (userEmailDisplay) {
    userEmailDisplay.textContent = userEmail;
  }

  // Logout handling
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

  // Baseline Default Hero Data (matches website verbatim)
  const defaultHero = {
    badge: 'Closed Frame 9ft',
    title: 'Closed Frame 9 Feet High Boundary Fence',
    subtitle: 'Engineered for maximum boundary strength and aesthetic appeal with galvanized chainlink protection.',
    primaryText: 'Get Instant Quote',
    primaryLink: 'quote.html',
    secondaryText: 'Explore Products',
    secondaryLink: 'products.html',
    videoIds: 'hJAe_7YMeRg, gIL5VHYfMAQ, rLYg2Zh5vYA, AmBJi4CBSKg'
  };

  // Form input elements
  const inputBadge = document.getElementById('hero_badge');
  const inputTitle = document.getElementById('hero_title');
  const inputSubtitle = document.getElementById('hero_subtitle');
  const inputBtn1Text = document.getElementById('hero_primary_text');
  const inputBtn1Link = document.getElementById('hero_primary_link');
  const inputBtn2Text = document.getElementById('hero_secondary_text');
  const inputBtn2Link = document.getElementById('hero_secondary_link');
  const inputVideoIds = document.getElementById('hero_video_ids');

  // Preview elements
  const prevBadge = document.getElementById('previewBadgeText');
  const prevTitle = document.getElementById('previewTitle');
  const prevDesc = document.getElementById('previewDesc');
  const prevBtn1 = document.getElementById('previewBtn1');
  const prevBtn2 = document.getElementById('previewBtn2');

  // Toast notification element
  const toast = document.getElementById('dashToast');

  // Helper: Show toast notification
  function showToast(message, isSuccess = true) {
    if (!toast) return;
    toast.textContent = message;
    toast.style.borderLeftColor = isSuccess ? '#15803d' : '#ef4444';
    toast.style.display = 'flex';
    setTimeout(() => {
      toast.style.display = 'none';
    }, 3200);
  }

  // Helper: Update live preview box
  function updateLivePreview() {
    if (prevBadge && inputBadge) prevBadge.textContent = inputBadge.value || defaultHero.badge;
    if (prevTitle && inputTitle) prevTitle.textContent = inputTitle.value || defaultHero.title;
    if (prevDesc && inputSubtitle) prevDesc.textContent = inputSubtitle.value || defaultHero.subtitle;
    if (prevBtn1 && inputBtn1Text) prevBtn1.textContent = inputBtn1Text.value || defaultHero.primaryText;
    if (prevBtn2 && inputBtn2Text) prevBtn2.textContent = inputBtn2Text.value || defaultHero.secondaryText;
  }

  // Load existing data from localStorage
  function loadHeroData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let hero = defaultHero;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.hero) {
          hero = { ...defaultHero, ...parsed.hero };
        }
      }

      if (inputBadge) inputBadge.value = hero.badge || '';
      if (inputTitle) inputTitle.value = hero.title || '';
      if (inputSubtitle) inputSubtitle.value = hero.subtitle || '';
      if (inputBtn1Text) inputBtn1Text.value = hero.primaryText || '';
      if (inputBtn1Link) inputBtn1Link.value = hero.primaryLink || '';
      if (inputBtn2Text) inputBtn2Text.value = hero.secondaryText || '';
      if (inputBtn2Link) inputBtn2Link.value = hero.secondaryLink || '';
      if (inputVideoIds) inputVideoIds.value = hero.videoIds || '';

      updateLivePreview();
    } catch (e) {
      console.error('Error loading hero data:', e);
    }
  }

  // Save Hero Data
  function saveHeroData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let siteData = {};
      if (raw) {
        try { siteData = JSON.parse(raw) || {}; } catch (e) { siteData = {}; }
      }

      siteData.hero = {
        badge: inputBadge ? inputBadge.value.trim() : defaultHero.badge,
        title: inputTitle ? inputTitle.value.trim() : defaultHero.title,
        subtitle: inputSubtitle ? inputSubtitle.value.trim() : defaultHero.subtitle,
        primaryText: inputBtn1Text ? inputBtn1Text.value.trim() : defaultHero.primaryText,
        primaryLink: inputBtn1Link ? inputBtn1Link.value.trim() : defaultHero.primaryLink,
        secondaryText: inputBtn2Text ? inputBtn2Text.value.trim() : defaultHero.secondaryText,
        secondaryLink: inputBtn2Link ? inputBtn2Link.value.trim() : defaultHero.secondaryLink,
        videoIds: inputVideoIds ? inputVideoIds.value.trim() : defaultHero.videoIds
      };

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      updateLivePreview();
      showToast('✓ Hero Section saved! Changes are immediately live on the Homepage.');
    } catch (e) {
      console.error('Error saving hero data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  // Reset to original defaults
  function resetHeroDefaults() {
    if (confirm('Reset the Hero Section back to original website defaults?')) {
      if (inputBadge) inputBadge.value = defaultHero.badge;
      if (inputTitle) inputTitle.value = defaultHero.title;
      if (inputSubtitle) inputSubtitle.value = defaultHero.subtitle;
      if (inputBtn1Text) inputBtn1Text.value = defaultHero.primaryText;
      if (inputBtn1Link) inputBtn1Link.value = defaultHero.primaryLink;
      if (inputBtn2Text) inputBtn2Text.value = defaultHero.secondaryText;
      if (inputBtn2Link) inputBtn2Link.value = defaultHero.secondaryLink;
      if (inputVideoIds) inputVideoIds.value = defaultHero.videoIds;

      saveHeroData();
      showToast('↺ Hero Section reset to original website defaults.');
    }
  }

  // Event Listeners for live typing feedback
  const inputs = [inputBadge, inputTitle, inputSubtitle, inputBtn1Text, inputBtn2Text];
  inputs.forEach(inp => {
    if (inp) {
      inp.addEventListener('input', updateLivePreview);
    }
  });

  // Form submit handler
  const heroForm = document.getElementById('heroEditorForm');
  if (heroForm) {
    heroForm.addEventListener('submit', (e) => {
      e.preventDefault();
      saveHeroData();
    });
  }

  // Top Save Button
  const btnSaveHero = document.getElementById('btnSaveHero');
  if (btnSaveHero) {
    btnSaveHero.addEventListener('click', saveHeroData);
  }

  // Reset Button
  const btnResetHero = document.getElementById('btnResetHero');
  if (btnResetHero) {
    btnResetHero.addEventListener('click', resetHeroDefaults);
  }

  // Initial Load
  loadHeroData();
});
