/**
 * KFS Admin Dashboard - Content Management Script
 * 100% Vanilla JavaScript - Real-time sync with Homepage Sections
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

  // Toast notification element
  const toast = document.getElementById('dashToast');
  function showToast(message, isSuccess = true) {
    if (!toast) return;
    toast.textContent = message;
    toast.style.borderLeftColor = isSuccess ? '#15803d' : '#ef4444';
    toast.style.display = 'flex';
    setTimeout(() => {
      toast.style.display = 'none';
    }, 3200);
  }

  // Sidebar Tab Switching
  const navItems = document.querySelectorAll('.nav-section-item');
  const sections = document.querySelectorAll('.editor-section');

  function switchTab(targetId) {
    navItems.forEach(n => {
      if (n.getAttribute('data-target') === targetId) {
        n.classList.add('active');
      } else {
        n.classList.remove('active');
      }
    });

    sections.forEach(sec => {
      if (sec.id === targetId) {
        sec.style.display = 'flex';
      } else {
        sec.style.display = 'none';
      }
    });
  }

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetId = item.getAttribute('data-target');
      switchTab(targetId);
    });
  });

  // Activate initial active section
  const initialActive = document.querySelector('.nav-section-item.active');
  if (initialActive) {
    switchTab(initialActive.getAttribute('data-target'));
  } else if (navItems.length > 0) {
    switchTab(navItems[0].getAttribute('data-target'));
  }

  // ==========================================================================
  // SECTION 1: HOMEPAGE HERO BANNER
  // ==========================================================================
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

  const inputHeroBadge = document.getElementById('hero_badge');
  const inputHeroTitle = document.getElementById('hero_title');
  const inputHeroSubtitle = document.getElementById('hero_subtitle');
  const inputHeroBtn1Text = document.getElementById('hero_primary_text');
  const inputHeroBtn1Link = document.getElementById('hero_primary_link');
  const inputHeroBtn2Text = document.getElementById('hero_secondary_text');
  const inputHeroBtn2Link = document.getElementById('hero_secondary_link');
  const inputHeroVideoIds = document.getElementById('hero_video_ids');

  const prevHeroBadge = document.getElementById('previewBadgeText');
  const prevHeroTitle = document.getElementById('previewTitle');
  const prevHeroDesc = document.getElementById('previewDesc');
  const prevHeroBtn1 = document.getElementById('previewBtn1');
  const prevHeroBtn2 = document.getElementById('previewBtn2');

  function updateHeroPreview() {
    if (prevHeroBadge && inputHeroBadge) prevHeroBadge.textContent = inputHeroBadge.value || defaultHero.badge;
    if (prevHeroTitle && inputHeroTitle) prevHeroTitle.textContent = inputHeroTitle.value || defaultHero.title;
    if (prevHeroDesc && inputHeroSubtitle) prevHeroDesc.textContent = inputHeroSubtitle.value || defaultHero.subtitle;
    if (prevHeroBtn1 && inputHeroBtn1Text) prevHeroBtn1.textContent = inputHeroBtn1Text.value || defaultHero.primaryText;
    if (prevHeroBtn2 && inputHeroBtn2Text) prevHeroBtn2.textContent = inputHeroBtn2Text.value || defaultHero.secondaryText;
  }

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

      if (inputHeroBadge) inputHeroBadge.value = hero.badge || '';
      if (inputHeroTitle) inputHeroTitle.value = hero.title || '';
      if (inputHeroSubtitle) inputHeroSubtitle.value = hero.subtitle || '';
      if (inputHeroBtn1Text) inputHeroBtn1Text.value = hero.primaryText || '';
      if (inputHeroBtn1Link) inputHeroBtn1Link.value = hero.primaryLink || '';
      if (inputHeroBtn2Text) inputHeroBtn2Text.value = hero.secondaryText || '';
      if (inputHeroBtn2Link) inputHeroBtn2Link.value = hero.secondaryLink || '';
      if (inputHeroVideoIds) inputHeroVideoIds.value = hero.videoIds || '';

      updateHeroPreview();
    } catch (e) {
      console.error('Error loading hero data:', e);
    }
  }

  function saveHeroData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let siteData = {};
      if (raw) {
        try { siteData = JSON.parse(raw) || {}; } catch (e) { siteData = {}; }
      }

      siteData.hero = {
        badge: inputHeroBadge ? inputHeroBadge.value.trim() : defaultHero.badge,
        title: inputHeroTitle ? inputHeroTitle.value.trim() : defaultHero.title,
        subtitle: inputHeroSubtitle ? inputHeroSubtitle.value.trim() : defaultHero.subtitle,
        primaryText: inputHeroBtn1Text ? inputHeroBtn1Text.value.trim() : defaultHero.primaryText,
        primaryLink: inputHeroBtn1Link ? inputHeroBtn1Link.value.trim() : defaultHero.primaryLink,
        secondaryText: inputHeroBtn2Text ? inputHeroBtn2Text.value.trim() : defaultHero.secondaryText,
        secondaryLink: inputHeroBtn2Link ? inputHeroBtn2Link.value.trim() : defaultHero.secondaryLink,
        videoIds: inputHeroVideoIds ? inputHeroVideoIds.value.trim() : defaultHero.videoIds
      };

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      updateHeroPreview();
      showToast('✓ Hero Section saved! Changes are immediately live on the Homepage.');
    } catch (e) {
      console.error('Error saving hero data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetHeroDefaults() {
    if (confirm('Reset the Hero Section back to original website defaults?')) {
      if (inputHeroBadge) inputHeroBadge.value = defaultHero.badge;
      if (inputHeroTitle) inputHeroTitle.value = defaultHero.title;
      if (inputHeroSubtitle) inputHeroSubtitle.value = defaultHero.subtitle;
      if (inputHeroBtn1Text) inputHeroBtn1Text.value = defaultHero.primaryText;
      if (inputHeroBtn1Link) inputHeroBtn1Link.value = defaultHero.primaryLink;
      if (inputHeroBtn2Text) inputHeroBtn2Text.value = defaultHero.secondaryText;
      if (inputHeroBtn2Link) inputHeroBtn2Link.value = defaultHero.secondaryLink;
      if (inputHeroVideoIds) inputHeroVideoIds.value = defaultHero.videoIds;

      saveHeroData();
      showToast('↺ Hero Section reset to original website defaults.');
    }
  }

  const heroInputs = [inputHeroBadge, inputHeroTitle, inputHeroSubtitle, inputHeroBtn1Text, inputHeroBtn2Text];
  heroInputs.forEach(inp => {
    if (inp) inp.addEventListener('input', updateHeroPreview);
  });

  const heroForm = document.getElementById('heroEditorForm');
  if (heroForm) heroForm.addEventListener('submit', (e) => { e.preventDefault(); saveHeroData(); });
  const btnSaveHero = document.getElementById('btnSaveHero');
  if (btnSaveHero) btnSaveHero.addEventListener('click', saveHeroData);
  const btnResetHero = document.getElementById('btnResetHero');
  if (btnResetHero) btnResetHero.addEventListener('click', resetHeroDefaults);

  // ==========================================================================
  // SECTION 2: WHO WE ARE (ABOUT US)
  // ==========================================================================
  const defaultAbout = {
    tag: 'Agro-Perimeter Engineering',
    title: 'Revolutionizing Boundary Protection Solutions',
    taglineLabel: 'Leader in Agro-Fencing',
    taglineText: 'Providing best boundary solutions to Indian farmers at affordable prices.',
    lead: 'Kisaan Fencing Solutions (KFS) foundations were built to revolutionize the agriculture boundary fencing market by providing high quality & innovative perimeter security solutions to farmers at lower prices so every farmer can protect their produce.',
    pillar1_title: '1st Turnkey in India',
    pillar1_desc: 'Pioneered turnkey farm boundary projects',
    pillar2_title: '17 States Network',
    pillar2_desc: 'North, West, South-West & Central India',
    pillar3_title: 'Full-Spectrum Mesh',
    pillar3_desc: 'Chainlink, Barbed, 3D Mesh & Electric',
    mission: 'To provide best Perimeter Security Solutions to Indian consumers at affordable prices.',
    missionBullet: 'Affordable Farmer-First Pricing',
    vision: '5X Growth through entrepreneurial spirit better connect and passion for excellence.',
    visionBullet: 'Pan-India Turnkey Leadership',
    btnText: 'About More',
    btnLink: 'about.html'
  };

  // Form input elements
  const inputAboutTag = document.getElementById('about_tag');
  const inputAboutTitle = document.getElementById('about_title');
  const inputAboutTaglineLabel = document.getElementById('about_tagline_label');
  const inputAboutTaglineText = document.getElementById('about_tagline_text');
  const inputAboutLead = document.getElementById('about_lead');
  const inputAboutPillar1Title = document.getElementById('about_pillar1_title');
  const inputAboutPillar1Desc = document.getElementById('about_pillar1_desc');
  const inputAboutPillar2Title = document.getElementById('about_pillar2_title');
  const inputAboutPillar2Desc = document.getElementById('about_pillar2_desc');
  const inputAboutPillar3Title = document.getElementById('about_pillar3_title');
  const inputAboutPillar3Desc = document.getElementById('about_pillar3_desc');
  const inputAboutMission = document.getElementById('about_mission');
  const inputAboutMissionBullet = document.getElementById('about_mission_bullet');
  const inputAboutVision = document.getElementById('about_vision');
  const inputAboutVisionBullet = document.getElementById('about_vision_bullet');
  const inputAboutBtnText = document.getElementById('about_btn_text');
  const inputAboutBtnLink = document.getElementById('about_btn_link');

  // Preview elements
  const prevAboutBadgeText = document.getElementById('prevAboutBadgeText');
  const prevAboutHeading = document.getElementById('prevAboutHeading');
  const prevTaglineLabel = document.getElementById('prevTaglineLabel');
  const prevTaglineText = document.getElementById('prevTaglineText');
  const prevAboutLead = document.getElementById('prevAboutLead');
  const prevPillar1Title = document.getElementById('prevPillar1Title');
  const prevPillar1Desc = document.getElementById('prevPillar1Desc');
  const prevPillar2Title = document.getElementById('prevPillar2Title');
  const prevPillar2Desc = document.getElementById('prevPillar2Desc');
  const prevPillar3Title = document.getElementById('prevPillar3Title');
  const prevPillar3Desc = document.getElementById('prevPillar3Desc');
  const prevMissionDesc = document.getElementById('prevMissionDesc');
  const prevMissionBullet = document.getElementById('prevMissionBullet');
  const prevVisionDesc = document.getElementById('prevVisionDesc');
  const prevVisionBullet = document.getElementById('prevVisionBullet');
  const prevAboutBtn = document.getElementById('prevAboutBtn');

  function updateAboutPreview() {
    if (prevAboutBadgeText && inputAboutTag) prevAboutBadgeText.textContent = inputAboutTag.value || defaultAbout.tag;
    if (prevAboutHeading && inputAboutTitle) prevAboutHeading.textContent = inputAboutTitle.value || defaultAbout.title;
    if (prevTaglineLabel && inputAboutTaglineLabel) prevTaglineLabel.textContent = inputAboutTaglineLabel.value || defaultAbout.taglineLabel;
    if (prevTaglineText && inputAboutTaglineText) prevTaglineText.textContent = inputAboutTaglineText.value || defaultAbout.taglineText;
    if (prevAboutLead && inputAboutLead) prevAboutLead.textContent = inputAboutLead.value || defaultAbout.lead;
    if (prevPillar1Title && inputAboutPillar1Title) prevPillar1Title.textContent = inputAboutPillar1Title.value || defaultAbout.pillar1_title;
    if (prevPillar1Desc && inputAboutPillar1Desc) prevPillar1Desc.textContent = inputAboutPillar1Desc.value || defaultAbout.pillar1_desc;
    if (prevPillar2Title && inputAboutPillar2Title) prevPillar2Title.textContent = inputAboutPillar2Title.value || defaultAbout.pillar2_title;
    if (prevPillar2Desc && inputAboutPillar2Desc) prevPillar2Desc.textContent = inputAboutPillar2Desc.value || defaultAbout.pillar2_desc;
    if (prevPillar3Title && inputAboutPillar3Title) prevPillar3Title.textContent = inputAboutPillar3Title.value || defaultAbout.pillar3_title;
    if (prevPillar3Desc && inputAboutPillar3Desc) prevPillar3Desc.textContent = inputAboutPillar3Desc.value || defaultAbout.pillar3_desc;
    if (prevMissionDesc && inputAboutMission) prevMissionDesc.textContent = inputAboutMission.value || defaultAbout.mission;
    if (prevMissionBullet && inputAboutMissionBullet) prevMissionBullet.textContent = '• ' + (inputAboutMissionBullet.value || defaultAbout.missionBullet);
    if (prevVisionDesc && inputAboutVision) prevVisionDesc.textContent = inputAboutVision.value || defaultAbout.vision;
    if (prevVisionBullet && inputAboutVisionBullet) prevVisionBullet.textContent = '• ' + (inputAboutVisionBullet.value || defaultAbout.visionBullet);
    if (prevAboutBtn && inputAboutBtnText) prevAboutBtn.textContent = (inputAboutBtnText.value || defaultAbout.btnText) + ' →';
  }

  function loadAboutData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let about = defaultAbout;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.about) {
          about = { ...defaultAbout, ...parsed.about };
        }
      }

      if (inputAboutTag) inputAboutTag.value = about.tag || '';
      if (inputAboutTitle) inputAboutTitle.value = about.title || '';
      if (inputAboutTaglineLabel) inputAboutTaglineLabel.value = about.taglineLabel || '';
      if (inputAboutTaglineText) inputAboutTaglineText.value = about.taglineText || '';
      if (inputAboutLead) inputAboutLead.value = about.lead || '';
      if (inputAboutPillar1Title) inputAboutPillar1Title.value = about.pillar1_title || '';
      if (inputAboutPillar1Desc) inputAboutPillar1Desc.value = about.pillar1_desc || '';
      if (inputAboutPillar2Title) inputAboutPillar2Title.value = about.pillar2_title || '';
      if (inputAboutPillar2Desc) inputAboutPillar2Desc.value = about.pillar2_desc || '';
      if (inputAboutPillar3Title) inputAboutPillar3Title.value = about.pillar3_title || '';
      if (inputAboutPillar3Desc) inputAboutPillar3Desc.value = about.pillar3_desc || '';
      if (inputAboutMission) inputAboutMission.value = about.mission || '';
      if (inputAboutMissionBullet) inputAboutMissionBullet.value = about.missionBullet || '';
      if (inputAboutVision) inputAboutVision.value = about.vision || '';
      if (inputAboutVisionBullet) inputAboutVisionBullet.value = about.visionBullet || '';
      if (inputAboutBtnText) inputAboutBtnText.value = about.btnText || '';
      if (inputAboutBtnLink) inputAboutBtnLink.value = about.btnLink || '';

      updateAboutPreview();
    } catch (e) {
      console.error('Error loading about data:', e);
    }
  }

  function saveAboutData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let siteData = {};
      if (raw) {
        try { siteData = JSON.parse(raw) || {}; } catch (e) { siteData = {}; }
      }

      siteData.about = {
        tag: inputAboutTag ? inputAboutTag.value.trim() : defaultAbout.tag,
        title: inputAboutTitle ? inputAboutTitle.value.trim() : defaultAbout.title,
        taglineLabel: inputAboutTaglineLabel ? inputAboutTaglineLabel.value.trim() : defaultAbout.taglineLabel,
        taglineText: inputAboutTaglineText ? inputAboutTaglineText.value.trim() : defaultAbout.taglineText,
        lead: inputAboutLead ? inputAboutLead.value.trim() : defaultAbout.lead,
        pillar1_title: inputAboutPillar1Title ? inputAboutPillar1Title.value.trim() : defaultAbout.pillar1_title,
        pillar1_desc: inputAboutPillar1Desc ? inputAboutPillar1Desc.value.trim() : defaultAbout.pillar1_desc,
        pillar2_title: inputAboutPillar2Title ? inputAboutPillar2Title.value.trim() : defaultAbout.pillar2_title,
        pillar2_desc: inputAboutPillar2Desc ? inputAboutPillar2Desc.value.trim() : defaultAbout.pillar2_desc,
        pillar3_title: inputAboutPillar3Title ? inputAboutPillar3Title.value.trim() : defaultAbout.pillar3_title,
        pillar3_desc: inputAboutPillar3Desc ? inputAboutPillar3Desc.value.trim() : defaultAbout.pillar3_desc,
        mission: inputAboutMission ? inputAboutMission.value.trim() : defaultAbout.mission,
        missionBullet: inputAboutMissionBullet ? inputAboutMissionBullet.value.trim() : defaultAbout.missionBullet,
        vision: inputAboutVision ? inputAboutVision.value.trim() : defaultAbout.vision,
        visionBullet: inputAboutVisionBullet ? inputAboutVisionBullet.value.trim() : defaultAbout.visionBullet,
        btnText: inputAboutBtnText ? inputAboutBtnText.value.trim() : defaultAbout.btnText,
        btnLink: inputAboutBtnLink ? inputAboutBtnLink.value.trim() : defaultAbout.btnLink
      };

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      updateAboutPreview();
      showToast('✓ About Section saved! Changes are immediately live on the Homepage.');
    } catch (e) {
      console.error('Error saving about data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetAboutDefaults() {
    if (confirm('Reset the About Section back to original website defaults?')) {
      if (inputAboutTag) inputAboutTag.value = defaultAbout.tag;
      if (inputAboutTitle) inputAboutTitle.value = defaultAbout.title;
      if (inputAboutTaglineLabel) inputAboutTaglineLabel.value = defaultAbout.taglineLabel;
      if (inputAboutTaglineText) inputAboutTaglineText.value = defaultAbout.taglineText;
      if (inputAboutLead) inputAboutLead.value = defaultAbout.lead;
      if (inputAboutPillar1Title) inputAboutPillar1Title.value = defaultAbout.pillar1_title;
      if (inputAboutPillar1Desc) inputAboutPillar1Desc.value = defaultAbout.pillar1_desc;
      if (inputAboutPillar2Title) inputAboutPillar2Title.value = defaultAbout.pillar2_title;
      if (inputAboutPillar2Desc) inputAboutPillar2Desc.value = defaultAbout.pillar2_desc;
      if (inputAboutPillar3Title) inputAboutPillar3Title.value = defaultAbout.pillar3_title;
      if (inputAboutPillar3Desc) inputAboutPillar3Desc.value = defaultAbout.pillar3_desc;
      if (inputAboutMission) inputAboutMission.value = defaultAbout.mission;
      if (inputAboutMissionBullet) inputAboutMissionBullet.value = defaultAbout.missionBullet;
      if (inputAboutVision) inputAboutVision.value = defaultAbout.vision;
      if (inputAboutVisionBullet) inputAboutVisionBullet.value = defaultAbout.visionBullet;
      if (inputAboutBtnText) inputAboutBtnText.value = defaultAbout.btnText;
      if (inputAboutBtnLink) inputAboutBtnLink.value = defaultAbout.btnLink;

      saveAboutData();
      showToast('↺ About Section reset to original website defaults.');
    }
  }

  const aboutInputs = [
    inputAboutTag, inputAboutTitle, inputAboutTaglineLabel, inputAboutTaglineText,
    inputAboutLead, inputAboutPillar1Title, inputAboutPillar1Desc,
    inputAboutPillar2Title, inputAboutPillar2Desc, inputAboutPillar3Title,
    inputAboutPillar3Desc, inputAboutMission, inputAboutMissionBullet,
    inputAboutVision, inputAboutVisionBullet, inputAboutBtnText
  ];
  aboutInputs.forEach(inp => {
    if (inp) inp.addEventListener('input', updateAboutPreview);
  });

  const aboutForm = document.getElementById('aboutEditorForm');
  if (aboutForm) aboutForm.addEventListener('submit', (e) => { e.preventDefault(); saveAboutData(); });
  const btnSaveAbout = document.getElementById('btnSaveAbout');
  if (btnSaveAbout) btnSaveAbout.addEventListener('click', saveAboutData);
  const btnResetAbout = document.getElementById('btnResetAbout');
  if (btnResetAbout) btnResetAbout.addEventListener('click', resetAboutDefaults);

  // Initial Load of both sections
  loadHeroData();
  loadAboutData();
});
