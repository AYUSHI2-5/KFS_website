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

  // Shared client-side image compression & upload helper (fits comfortably inside localStorage)
  function compressAndReadImageFile(file, onComplete, maxDim = 900, quality = 0.82) {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, or WebP).', false);
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const rawDataUrl = ev.target.result;
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext ? canvas.getContext('2d') : null;
          if (!ctx) {
            onComplete(rawDataUrl);
            return;
          }
          let width = img.width;
          let height = img.height;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);
          const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          let compressed = canvas.toDataURL(outputMime, quality);
          if (outputMime === 'image/png' && compressed.length > 260000) {
            compressed = canvas.toDataURL('image/jpeg', quality);
          }
          onComplete(compressed);
        } catch (err) {
          onComplete(rawDataUrl);
        }
      };
      img.onerror = () => onComplete(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.onerror = () => {
      showToast('Failed to read the selected image file.', false);
    };
    reader.readAsDataURL(file);
  }

  function updateUploadBoxDisplay(box, srcValue, fallbackSrc) {
    if (!box) return;
    const prev = box.querySelector('.image-upload-preview');
    const status = box.querySelector('.image-upload-status');
    const defSrc = fallbackSrc || box.getAttribute('data-default-src') || '';
    const finalSrc = srcValue || defSrc;

    if (prev && finalSrc) {
      prev.src = finalSrc;
    }
    if (status) {
      if (finalSrc && finalSrc.startsWith('data:image')) {
        status.textContent = '✓ Custom uploaded photo ready (click Save to apply)';
      } else {
        const cleanName = (finalSrc || 'default.jpg').split('/').pop().split('?')[0];
        status.textContent = `Default: ${cleanName}`;
      }
    }
  }

  function setStaticUploadInput(inputId, srcValue) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.value = srcValue || '';
    const box = inp.closest('[data-upload-widget]');
    if (box) {
      updateUploadBoxDisplay(box, inp.value);
    }
  }

  function initStaticImageUploadWidgets() {
    const widgets = document.querySelectorAll('[data-upload-widget]');
    widgets.forEach(box => {
      const targetId = box.getAttribute('data-target-input');
      const defSrc = box.getAttribute('data-default-src') || '';
      const hiddenInp = targetId ? document.getElementById(targetId) : null;
      const fileInp = box.querySelector('input[type="file"]');
      const resetBtn = box.querySelector('.btn-reset-photo');

      if (fileInp && hiddenInp) {
        fileInp.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          compressAndReadImageFile(file, (dataUrl) => {
            hiddenInp.value = dataUrl;
            updateUploadBoxDisplay(box, dataUrl, defSrc);
            showToast(`✓ Image "${file.name}" uploaded! Click Save to update live site.`);
          });
        });
      }

      if (resetBtn && hiddenInp) {
        resetBtn.addEventListener('click', () => {
          hiddenInp.value = defSrc;
          if (fileInp) fileInp.value = '';
          updateUploadBoxDisplay(box, defSrc, defSrc);
          showToast('↺ Image restored to default. Click Save to apply.');
        });
      }
    });
  }

  // Sidebar Tab Switching
  const navItems = document.querySelectorAll('.nav-section-item');
  const sections = document.querySelectorAll('.editor-section');
  let isDashboardInitialized = false;

  function switchTab(targetId) {
    if (isDashboardInitialized) {
      if (typeof collectCurrentTeamInputs === 'function') {
        collectCurrentTeamInputs();
      }
      if (typeof collectAboutOfferInputs === 'function') {
        collectAboutOfferInputs();
      }
    }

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

    if (typeof populateSidebarSections === 'function') {
      populateSidebarSections(targetId);
    }

    if (isDashboardInitialized) {
      if (typeof renderTeamCards === 'function') {
        renderTeamCards();
      }
      if (typeof renderAboutOfferCards === 'function') {
        renderAboutOfferCards();
      }
      if (window && typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }

  function populateSidebarSections(pageId) {
    const jumpList = document.getElementById('sidebarSectionJumpList');
    const pageEl = pageId ? document.getElementById(pageId) : null;
    if (!jumpList || !pageEl) return;

    const pills = pageEl.querySelectorAll('.sec-pill');
    jumpList.innerHTML = '';
    pills.forEach(pill => {
      const href = pill.getAttribute('href');
      const link = document.createElement('a');
      link.href = href || '#';
      link.className = 'sidebar-section-link' + (pill.classList.contains('active') ? ' active' : '');
      link.textContent = pill.textContent;
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetEl = href ? document.querySelector(href) : null;
        if (targetEl) {
          syncActiveSectionHighlight(pageEl, href);
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
      jumpList.appendChild(link);
    });
  }

  function syncActiveSectionHighlight(pageEl, hashHref) {
    if (pageEl) {
      pageEl.querySelectorAll('.sec-pill').forEach(p => {
        p.classList.toggle('active', p.getAttribute('href') === hashHref);
      });
    }
    const jumpList = document.getElementById('sidebarSectionJumpList');
    if (jumpList) {
      jumpList.querySelectorAll('.sidebar-section-link').forEach(l => {
        l.classList.toggle('active', l.getAttribute('href') === hashHref);
      });
    }
  }

  // Add compact "↑ Top" button cleanly to every sticky section jump bar
  document.querySelectorAll('.page-top-nav-bar').forEach(bar => {
    const topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.className = 'sec-pill-top';
    topBtn.textContent = '↑ Top';
    topBtn.title = 'Scroll back to top of page';
    topBtn.addEventListener('click', () => {
      if (window && typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    bar.appendChild(topBtn);
  });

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

  // Quick-Jump Section Pills Smooth Scrolling & Active State (scoped per page)
  const secPills = document.querySelectorAll('.sec-pill');
  secPills.forEach(pill => {
    pill.addEventListener('click', (e) => {
      e.preventDefault();
      const targetHash = pill.getAttribute('href');
      const targetEl = document.querySelector(targetHash);
      if (targetEl) {
        const parentPage = pill.closest('.editor-section');
        syncActiveSectionHighlight(parentPage, targetHash);
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Auto-highlight the active quick-jump pill & sidebar link on scroll (scoped per page)
  if ('IntersectionObserver' in window) {
    const sectionBlocks = document.querySelectorAll('.home-section-block');
    const pillObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          const parentPage = entry.target.closest('.editor-section');
          if (parentPage && parentPage.style.display !== 'none') {
            syncActiveSectionHighlight(parentPage, `#${id}`);
          }
        }
      });
    }, {
      root: null,
      rootMargin: '-18% 0px -68% 0px',
      threshold: 0
    });

    sectionBlocks.forEach(sec => pillObserver.observe(sec));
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

  const aboutForm = document.getElementById('aboutEditorForm');
  if (aboutForm) aboutForm.addEventListener('submit', (e) => { e.preventDefault(); saveAboutData(); });
  const btnSaveAbout = document.getElementById('btnSaveAbout');
  if (btnSaveAbout) btnSaveAbout.addEventListener('click', saveAboutData);
  const btnResetAbout = document.getElementById('btnResetAbout');
  if (btnResetAbout) btnResetAbout.addEventListener('click', resetAboutDefaults);

  // ==========================================================================
  // SECTION 3: STEP-BY-STEP PROJECT PATHWAY (8 STEPS)
  // ==========================================================================
  const defaultProcess = {
    badge: 'Turnkey Project Roadmap',
    title: 'Step-by-Step Guide for Your Boundary Project',
    desc: 'From initial site consultation and precision factory fabrication to complete on-site installation and certified boundary handover.',
    steps: [
      {
        title: 'Submit Requirement',
        desc: 'Submit your requirement with details like perimeter length, location, and type of property (industry, farmhouse, or agricultural land).'
      },
      {
        title: 'Expert Consultation',
        desc: 'Our experts analyze your site needs and suggest the best suitable structures at affordable prices (boundary height, pole-to-pole gap, fence model).'
      },
      {
        title: 'Detailed Price Quotes',
        desc: 'Transparent itemized quotation detailing technical specifications for all materials, structural components, and clear terms & conditions.'
      },
      {
        title: 'Advance Token Deposit',
        desc: '20% to 30% advance token deposited with the company to initiate fabrication work, as all fencing components are uniquely customized.'
      },
      {
        title: 'Factory Fabrication',
        desc: 'High-precision manufacturing of posts, custom frames, wire mesh, and boundary components commences at our dedicated factory.'
      },
      {
        title: 'Site Installation',
        desc: 'Material dispatched to customer site. Turnkey installation commences upon staged delivery payment (60% on material arrival).'
      },
      {
        title: 'Joint Inspection & Handover',
        desc: 'Joint on-site perimeter inspection carried out. Remaining 20% final payment cleared upon customer verification and review.'
      },
      {
        title: 'Project Complete!',
        desc: 'Your boundary is fully protected! Dedicated pan-India helpline number provided for ongoing support, warranty, and assistance.'
      }
    ]
  };

  const inputProcessBadge = document.getElementById('process_badge');
  const inputProcessTitle = document.getElementById('process_title');
  const inputProcessDesc = document.getElementById('process_desc');

  function loadProcessData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let procHeader = { badge: defaultProcess.badge, title: defaultProcess.title, desc: defaultProcess.desc };
      let steps = defaultProcess.steps;

      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          if (parsed.processHeader) {
            procHeader = { ...procHeader, ...parsed.processHeader };
          }
          if (Array.isArray(parsed.process) && parsed.process.length > 0) {
            steps = parsed.process;
          }
        }
      }

      if (inputProcessBadge) inputProcessBadge.value = procHeader.badge || '';
      if (inputProcessTitle) inputProcessTitle.value = procHeader.title || '';
      if (inputProcessDesc) inputProcessDesc.value = procHeader.desc || '';

      for (let i = 1; i <= 8; i++) {
        const titleInp = document.getElementById(`step${i}_title`);
        const descInp = document.getElementById(`step${i}_desc`);
        const stepData = steps[i - 1] || defaultProcess.steps[i - 1];

        if (titleInp && stepData) titleInp.value = stepData.title || '';
        if (descInp && stepData) descInp.value = stepData.desc || '';
      }
    } catch (e) {
      console.error('Error loading process data:', e);
    }
  }

  function saveProcessData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let siteData = {};
      if (raw) {
        try { siteData = JSON.parse(raw) || {}; } catch (e) { siteData = {}; }
      }

      siteData.processHeader = {
        badge: inputProcessBadge ? inputProcessBadge.value.trim() : defaultProcess.badge,
        title: inputProcessTitle ? inputProcessTitle.value.trim() : defaultProcess.title,
        desc: inputProcessDesc ? inputProcessDesc.value.trim() : defaultProcess.desc
      };

      const steps = [];
      for (let i = 1; i <= 8; i++) {
        const titleInp = document.getElementById(`step${i}_title`);
        const descInp = document.getElementById(`step${i}_desc`);
        const def = defaultProcess.steps[i - 1];
        steps.push({
          title: titleInp ? titleInp.value.trim() : def.title,
          desc: descInp ? descInp.value.trim() : def.desc
        });
      }
      siteData.process = steps;

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ 8-Step Project Pathway saved! Changes are immediately live on the Homepage.');
    } catch (e) {
      console.error('Error saving process data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetProcessDefaults() {
    if (confirm('Reset the 8-Step Project Pathway back to original website defaults?')) {
      if (inputProcessBadge) inputProcessBadge.value = defaultProcess.badge;
      if (inputProcessTitle) inputProcessTitle.value = defaultProcess.title;
      if (inputProcessDesc) inputProcessDesc.value = defaultProcess.desc;

      for (let i = 1; i <= 8; i++) {
        const titleInp = document.getElementById(`step${i}_title`);
        const descInp = document.getElementById(`step${i}_desc`);
        const def = defaultProcess.steps[i - 1];
        if (titleInp) titleInp.value = def.title;
        if (descInp) descInp.value = def.desc;
      }

      saveProcessData();
      showToast('↺ 8-Step Project Pathway reset to original website defaults.');
    }
  }

  const processForm = document.getElementById('processEditorForm');
  if (processForm) processForm.addEventListener('submit', (e) => { e.preventDefault(); saveProcessData(); });
  const btnSaveProcess = document.getElementById('btnSaveProcess');
  if (btnSaveProcess) btnSaveProcess.addEventListener('click', saveProcessData);
  const btnResetProcess = document.getElementById('btnResetProcess');
  if (btnResetProcess) btnResetProcess.addEventListener('click', resetProcessDefaults);

  // ==========================================================================
  // SECTION 4: PRODUCTS KFS OFFERS (9 PRODUCTS)
  // ==========================================================================
  const defaultProductsHeader = {
    badge: 'Your Property Safety is our Priority',
    title: 'Products <span class="kfs-text-gradient">KFS Offers</span>',
    desc: 'Engineered perimeter security solutions for agricultural fields, solar power plants, farmhouses, and industrial boundaries.'
  };

  const defaultHomeProducts = [
    {
      name: 'KFS EstateShield | Premium Farmhouse Fence',
      cat: 'Premium Security',
      tag: 'EstateShield',
      spec: '🛡️ 3D Weld Mesh',
      desc: 'Architectural anti-climb welded boundary panels engineered with modern aesthetics for farmhouses and private estates.',
      img: 'https://images.unsplash.com/photo-1555091886-abb1c8c58aaa?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Hybrid Fence for Solar Power Plant',
      cat: 'Industrial Grade',
      tag: 'Solar Utility',
      spec: '☀️ Solar Plant Spec',
      desc: 'Heavy reinforced concrete posts paired with high-tensile mesh & top barbed strands for solar farm perimeters.',
      img: 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'PVC Coated Chainlink Fence',
      cat: 'Anti-Corrosion',
      tag: 'Weatherproof',
      spec: '🌿 Green Polymer',
      desc: 'Hot-dip galvanized wire core enveloped in durable green PVC polymer for maximum weather, UV, and rust resistance.',
      img: 'https://images.unsplash.com/photo-1692647674670-8f5403faab6e?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Swing Gates Manufacturer',
      cat: 'Fabricated Gates',
      tag: 'Access Control',
      spec: '🚪 Heavy Frame',
      desc: 'Precision-fabricated steel frame swing gates with integrated lock mechanisms for tractors, trucks, and farm entries.',
      img: 'https://images.unsplash.com/photo-1567278678253-aa086bdd5419?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Cantilever Sliding Gate',
      cat: 'Industrial Access',
      tag: 'Trackless Entry',
      spec: '⚙️ Cantilever Slide',
      desc: 'Trackless cantilever security sliding gate engineered for smooth, obstruction-free industrial and farmhouse access.',
      img: 'https://images.unsplash.com/photo-1674064030307-17089301fa6f?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Solar Electric Fence System',
      cat: 'Active Protection',
      tag: 'Crop Guard',
      spec: '⚡ Safe Energizer',
      desc: 'Pulsed high-voltage, non-lethal energizer barrier system deterring wild boars, nilgai, and crop-damaging intruders.',
      img: 'https://images.unsplash.com/photo-1561114073-e034c2f14db9?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Hybrid Fencing System',
      cat: 'Dual Tier',
      tag: 'Multi-Barrier',
      spec: '🧱 Reinforced Post',
      desc: 'Dual-layer configuration combining concrete posts, heavy chainlink fabric, and top Y-arm barbed wire tiers.',
      img: 'https://images.unsplash.com/photo-1530328881134-8c525cc57036?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Barbed Wire Fencing',
      cat: 'Heavy Galvanized',
      tag: 'Deterrent',
      spec: '🔗 4-Point Barbed',
      desc: 'High-tensile 4-point galvanized barbed wire and razor coil reinforcement for long-distance farmland borders.',
      img: 'https://images.unsplash.com/photo-1543455088-0bb678c9dcd7?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Galvanized Chain Link Fence',
      cat: 'Time-Tested',
      tag: 'Agro Classic',
      spec: '💎 Diamond Mesh',
      desc: 'Traditional interlocking diamond steel mesh delivering cost-effective, time-tested perimeter containment across India.',
      img: 'https://images.unsplash.com/photo-1566847936715-5e147ef9caec?auto=format&fit=crop&w=600&q=80'
    }
  ];

  const inputProductsBadge = document.getElementById('products_badge');
  const inputProductsTitle = document.getElementById('products_title');
  const inputProductsDesc = document.getElementById('products_desc');

  function loadProductsData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let prodHeader = { ...defaultProductsHeader };
      let prods = defaultHomeProducts;

      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          if (parsed.productsHeader) {
            prodHeader = { ...prodHeader, ...parsed.productsHeader };
          }
          if (Array.isArray(parsed.homeProducts) && parsed.homeProducts.length > 0) {
            prods = parsed.homeProducts;
          }
        }
      }

      if (inputProductsBadge) inputProductsBadge.value = prodHeader.badge || '';
      if (inputProductsTitle) inputProductsTitle.value = prodHeader.title || '';
      if (inputProductsDesc) inputProductsDesc.value = prodHeader.desc || '';

      for (let i = 1; i <= 9; i++) {
        const nameInp = document.getElementById(`prod${i}_name`);
        const catInp = document.getElementById(`prod${i}_cat`);
        const tagInp = document.getElementById(`prod${i}_tag`);
        const specInp = document.getElementById(`prod${i}_spec`);
        const descInp = document.getElementById(`prod${i}_desc`);
        const imgInp = document.getElementById(`prod${i}_img`);
        const itemData = prods[i - 1] || defaultHomeProducts[i - 1];

        if (nameInp && itemData) nameInp.value = itemData.name || '';
        if (catInp && itemData) catInp.value = itemData.cat || '';
        if (tagInp && itemData) tagInp.value = itemData.tag || '';
        if (specInp && itemData) specInp.value = itemData.spec || '';
        if (descInp && itemData) descInp.value = itemData.desc || '';
        if (imgInp && itemData) imgInp.value = itemData.img || '';
      }
    } catch (e) {
      console.error('Error loading products data:', e);
    }
  }

  function saveProductsData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let siteData = {};
      if (raw) {
        try { siteData = JSON.parse(raw) || {}; } catch (e) { siteData = {}; }
      }

      siteData.productsHeader = {
        badge: inputProductsBadge ? inputProductsBadge.value.trim() : defaultProductsHeader.badge,
        title: inputProductsTitle ? inputProductsTitle.value.trim() : defaultProductsHeader.title,
        desc: inputProductsDesc ? inputProductsDesc.value.trim() : defaultProductsHeader.desc
      };

      const prods = [];
      for (let i = 1; i <= 9; i++) {
        const nameInp = document.getElementById(`prod${i}_name`);
        const catInp = document.getElementById(`prod${i}_cat`);
        const tagInp = document.getElementById(`prod${i}_tag`);
        const specInp = document.getElementById(`prod${i}_spec`);
        const descInp = document.getElementById(`prod${i}_desc`);
        const imgInp = document.getElementById(`prod${i}_img`);
        const def = defaultHomeProducts[i - 1];

        prods.push({
          name: nameInp ? nameInp.value.trim() : def.name,
          cat: catInp ? catInp.value.trim() : def.cat,
          tag: tagInp ? tagInp.value.trim() : def.tag,
          spec: specInp ? specInp.value.trim() : def.spec,
          desc: descInp ? descInp.value.trim() : def.desc,
          img: imgInp ? imgInp.value.trim() : def.img
        });
      }
      siteData.homeProducts = prods;

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ 9 Products saved! Changes are immediately live on the Homepage.');
    } catch (e) {
      console.error('Error saving products data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetProductsDefaults() {
    if (confirm('Reset Products Section back to original website defaults?')) {
      if (inputProductsBadge) inputProductsBadge.value = defaultProductsHeader.badge;
      if (inputProductsTitle) inputProductsTitle.value = defaultProductsHeader.title;
      if (inputProductsDesc) inputProductsDesc.value = defaultProductsHeader.desc;

      for (let i = 1; i <= 9; i++) {
        const nameInp = document.getElementById(`prod${i}_name`);
        const catInp = document.getElementById(`prod${i}_cat`);
        const tagInp = document.getElementById(`prod${i}_tag`);
        const specInp = document.getElementById(`prod${i}_spec`);
        const descInp = document.getElementById(`prod${i}_desc`);
        const imgInp = document.getElementById(`prod${i}_img`);
        const def = defaultHomeProducts[i - 1];

        if (nameInp) nameInp.value = def.name;
        if (catInp) catInp.value = def.cat;
        if (tagInp) tagInp.value = def.tag;
        if (specInp) specInp.value = def.spec;
        if (descInp) descInp.value = def.desc;
        if (imgInp) imgInp.value = def.img;
      }

      saveProductsData();
      showToast('↺ Products Section reset to original website defaults.');
    }
  }

  const productsForm = document.getElementById('productsEditorForm');
  if (productsForm) productsForm.addEventListener('submit', (e) => { e.preventDefault(); saveProductsData(); });
  const btnSaveProducts = document.getElementById('btnSaveProducts');
  if (btnSaveProducts) btnSaveProducts.addEventListener('click', saveProductsData);
  const btnSaveProductsTop = document.getElementById('btnSaveProductsTop');
  if (btnSaveProductsTop) btnSaveProductsTop.addEventListener('click', saveProductsData);
  const btnResetProducts = document.getElementById('btnResetProducts');
  if (btnResetProducts) btnResetProducts.addEventListener('click', resetProductsDefaults);

  // ==========================================================================
  // SECTION 5: RECENTLY COMPLETED PROJECTS & IMPACT STATS
  // ==========================================================================
  const defaultProjectsHeader = {
    badge: 'Our Latest Projects',
    title: 'Recently Completed <span class="kfs-text-gradient">Projects</span>',
    desc: 'Direct on-site footage from our turnkey installations. Click any project card to watch the full field video on YouTube.'
  };

  const defaultVideoProjects = [
    {
      title: 'Closed Frame 9 Feet High Boundary Fence Installation',
      cat: 'Closed Frame Model',
      url: 'https://www.youtube.com/watch?v=hJAe_7YMeRg',
      thumb: 'https://img.youtube.com/vi/hJAe_7YMeRg/hqdefault.jpg'
    },
    {
      title: '10-Foot L-Shape Boundary Fence Installation',
      cat: 'Anti-Climb Security',
      url: 'https://www.youtube.com/watch?v=gIL5VHYfMAQ',
      thumb: 'https://img.youtube.com/vi/gIL5VHYfMAQ/hqdefault.jpg'
    },
    {
      title: '7 Feet Hybrid Boundary & Cost Breakdown',
      cat: 'Cost & Quality Analysis',
      url: 'https://www.youtube.com/watch?v=rLYg2Zh5vYA',
      thumb: 'https://img.youtube.com/vi/rLYg2Zh5vYA/hqdefault.jpg'
    },
    {
      title: '3D Weld Mesh Panel Boundary Revolution',
      cat: 'Modern Agricultural Mesh',
      url: 'https://www.youtube.com/watch?v=AmBJi4CBSKg',
      thumb: 'https://img.youtube.com/vi/AmBJi4CBSKg/hqdefault.jpg'
    }
  ];

  const defaultStats = [
    { num: '1295+', label: 'Happy Farmers Across 17 States' },
    { num: '1279+', label: 'Farms Secured by Fencing' },
    { num: '7286+', label: 'Ekad (Acres) Protected Land' }
  ];

  const inputProjectsBadge = document.getElementById('projects_badge');
  const inputProjectsTitle = document.getElementById('projects_title');
  const inputProjectsDesc = document.getElementById('projects_desc');

  function loadProjectsData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let pHeader = { ...defaultProjectsHeader };
      let vProjs = defaultVideoProjects;
      let stats = defaultStats;

      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          if (parsed.projectsHeader) pHeader = { ...pHeader, ...parsed.projectsHeader };
          if (Array.isArray(parsed.videoProjects) && parsed.videoProjects.length > 0) vProjs = parsed.videoProjects;
          if (Array.isArray(parsed.impactStats) && parsed.impactStats.length > 0) stats = parsed.impactStats;
        }
      }

      if (inputProjectsBadge) inputProjectsBadge.value = pHeader.badge || '';
      if (inputProjectsTitle) inputProjectsTitle.value = pHeader.title || '';
      if (inputProjectsDesc) inputProjectsDesc.value = pHeader.desc || '';

      // 4 Videos
      for (let i = 1; i <= 4; i++) {
        const titleInp = document.getElementById(`proj${i}_title`);
        const catInp = document.getElementById(`proj${i}_cat`);
        const urlInp = document.getElementById(`proj${i}_url`);
        const thumbInp = document.getElementById(`proj${i}_thumb`);
        const vData = vProjs[i - 1] || defaultVideoProjects[i - 1];

        if (titleInp && vData) titleInp.value = vData.title || '';
        if (catInp && vData) catInp.value = vData.cat || '';
        if (urlInp && vData) urlInp.value = vData.url || '';
        if (thumbInp && vData) thumbInp.value = vData.thumb || '';
      }

      // 3 Stats
      for (let i = 1; i <= 3; i++) {
        const numInp = document.getElementById(`stat${i}_num`);
        const labelInp = document.getElementById(`stat${i}_label`);
        const sData = stats[i - 1] || defaultStats[i - 1];

        if (numInp && sData) numInp.value = sData.num || '';
        if (labelInp && sData) labelInp.value = sData.label || '';
      }
    } catch (e) {
      console.error('Error loading projects data:', e);
    }
  }

  function saveProjectsData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let siteData = {};
      if (raw) {
        try { siteData = JSON.parse(raw) || {}; } catch (e) { siteData = {}; }
      }

      siteData.projectsHeader = {
        badge: inputProjectsBadge ? inputProjectsBadge.value.trim() : defaultProjectsHeader.badge,
        title: inputProjectsTitle ? inputProjectsTitle.value.trim() : defaultProjectsHeader.title,
        desc: inputProjectsDesc ? inputProjectsDesc.value.trim() : defaultProjectsHeader.desc
      };

      const vProjs = [];
      for (let i = 1; i <= 4; i++) {
        const titleInp = document.getElementById(`proj${i}_title`);
        const catInp = document.getElementById(`proj${i}_cat`);
        const urlInp = document.getElementById(`proj${i}_url`);
        const thumbInp = document.getElementById(`proj${i}_thumb`);
        const def = defaultVideoProjects[i - 1];

        vProjs.push({
          title: titleInp ? titleInp.value.trim() : def.title,
          cat: catInp ? catInp.value.trim() : def.cat,
          url: urlInp ? urlInp.value.trim() : def.url,
          thumb: thumbInp ? thumbInp.value.trim() : def.thumb
        });
      }
      siteData.videoProjects = vProjs;

      const stats = [];
      for (let i = 1; i <= 3; i++) {
        const numInp = document.getElementById(`stat${i}_num`);
        const labelInp = document.getElementById(`stat${i}_label`);
        const def = defaultStats[i - 1];

        stats.push({
          num: numInp ? numInp.value.trim() : def.num,
          label: labelInp ? labelInp.value.trim() : def.label
        });
      }
      siteData.impactStats = stats;

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ Section 5 (Projects & Stats) saved! Changes are immediately live on the Homepage.');
    } catch (e) {
      console.error('Error saving projects data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetProjectsDefaults() {
    if (confirm('Reset Section 5 (Projects & Stats) back to original website defaults?')) {
      if (inputProjectsBadge) inputProjectsBadge.value = defaultProjectsHeader.badge;
      if (inputProjectsTitle) inputProjectsTitle.value = defaultProjectsHeader.title;
      if (inputProjectsDesc) inputProjectsDesc.value = defaultProjectsHeader.desc;

      for (let i = 1; i <= 4; i++) {
        const titleInp = document.getElementById(`proj${i}_title`);
        const catInp = document.getElementById(`proj${i}_cat`);
        const urlInp = document.getElementById(`proj${i}_url`);
        const thumbInp = document.getElementById(`proj${i}_thumb`);
        const def = defaultVideoProjects[i - 1];

        if (titleInp) titleInp.value = def.title;
        if (catInp) catInp.value = def.cat;
        if (urlInp) urlInp.value = def.url;
        if (thumbInp) thumbInp.value = def.thumb;
      }

      for (let i = 1; i <= 3; i++) {
        const numInp = document.getElementById(`stat${i}_num`);
        const labelInp = document.getElementById(`stat${i}_label`);
        const def = defaultStats[i - 1];

        if (numInp) numInp.value = def.num;
        if (labelInp) labelInp.value = def.label;
      }

      saveProjectsData();
      showToast('↺ Section 5 reset to original website defaults.');
    }
  }

  const projectsForm = document.getElementById('projectsEditorForm');
  if (projectsForm) projectsForm.addEventListener('submit', (e) => { e.preventDefault(); saveProjectsData(); });
  const btnSaveProjects = document.getElementById('btnSaveProjects');
  if (btnSaveProjects) btnSaveProjects.addEventListener('click', saveProjectsData);
  const btnSaveProjectsTop = document.getElementById('btnSaveProjectsTop');
  if (btnSaveProjectsTop) btnSaveProjectsTop.addEventListener('click', saveProjectsData);
  const btnResetProjects = document.getElementById('btnResetProjects');
  if (btnResetProjects) btnResetProjects.addEventListener('click', resetProjectsDefaults);

  // ==========================================================================
  // SECTION 6: UNBEATABLE PRICE BANNER CTA
  // ==========================================================================
  const defaultCta = {
    tag: 'We are designing the Products which suits best to your requirement.',
    title: 'Best Boundary Protection Services at <span class="kfs-cta-gold">Unbeatable Price</span>',
    subtitle: 'Direct factory manufacturing and pan-India turnkey installation. Engineered for extreme boundary durability against livestock, wildlife, and land trespassers.',
    feat1: '100% Factory Direct Pricing',
    feat2: 'Custom Tailored Heights & Mesh',
    feat3: 'Pan-India Turnkey Installation',
    btn1Text: 'About More',
    btn1Link: 'about.html',
    btn2Text: 'Call +91 99968 25393',
    btn2Link: 'tel:+919996825393'
  };

  const inputCtaTag = document.getElementById('cta_tag');
  const inputCtaTitle = document.getElementById('cta_title');
  const inputCtaDesc = document.getElementById('cta_desc');
  const inputCtaFeat1 = document.getElementById('cta_feat1');
  const inputCtaFeat2 = document.getElementById('cta_feat2');
  const inputCtaFeat3 = document.getElementById('cta_feat3');
  const inputCtaBtn1Text = document.getElementById('cta_btn1_text');
  const inputCtaBtn1Link = document.getElementById('cta_btn1_link');
  const inputCtaBtn2Text = document.getElementById('cta_btn2_text');
  const inputCtaBtn2Link = document.getElementById('cta_btn2_link');

  function loadCtaData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let cta = { ...defaultCta };

      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.cta) {
          cta = { ...defaultCta, ...parsed.cta };
        }
      }

      if (inputCtaTag) inputCtaTag.value = cta.tag || '';
      if (inputCtaTitle) inputCtaTitle.value = cta.title || '';
      if (inputCtaDesc) inputCtaDesc.value = cta.subtitle || '';
      if (inputCtaFeat1) inputCtaFeat1.value = cta.feat1 || '';
      if (inputCtaFeat2) inputCtaFeat2.value = cta.feat2 || '';
      if (inputCtaFeat3) inputCtaFeat3.value = cta.feat3 || '';
      if (inputCtaBtn1Text) inputCtaBtn1Text.value = cta.btn1Text || '';
      if (inputCtaBtn1Link) inputCtaBtn1Link.value = cta.btn1Link || '';
      if (inputCtaBtn2Text) inputCtaBtn2Text.value = cta.btn2Text || '';
      if (inputCtaBtn2Link) inputCtaBtn2Link.value = cta.btn2Link || '';
    } catch (e) {
      console.error('Error loading CTA data:', e);
    }
  }

  function saveCtaData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let siteData = {};
      if (raw) {
        try { siteData = JSON.parse(raw) || {}; } catch (e) { siteData = {}; }
      }

      siteData.cta = {
        tag: inputCtaTag ? inputCtaTag.value.trim() : defaultCta.tag,
        title: inputCtaTitle ? inputCtaTitle.value.trim() : defaultCta.title,
        subtitle: inputCtaDesc ? inputCtaDesc.value.trim() : defaultCta.subtitle,
        feat1: inputCtaFeat1 ? inputCtaFeat1.value.trim() : defaultCta.feat1,
        feat2: inputCtaFeat2 ? inputCtaFeat2.value.trim() : defaultCta.feat2,
        feat3: inputCtaFeat3 ? inputCtaFeat3.value.trim() : defaultCta.feat3,
        btn1Text: inputCtaBtn1Text ? inputCtaBtn1Text.value.trim() : defaultCta.btn1Text,
        btn1Link: inputCtaBtn1Link ? inputCtaBtn1Link.value.trim() : defaultCta.btn1Link,
        btn2Text: inputCtaBtn2Text ? inputCtaBtn2Text.value.trim() : defaultCta.btn2Text,
        btn2Link: inputCtaBtn2Link ? inputCtaBtn2Link.value.trim() : defaultCta.btn2Link
      };

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ Section 6 (Banner CTA) saved! Changes are immediately live on the Homepage.');
    } catch (e) {
      console.error('Error saving CTA data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetCtaDefaults() {
    if (confirm('Reset Section 6 (Banner CTA) back to original website defaults?')) {
      if (inputCtaTag) inputCtaTag.value = defaultCta.tag;
      if (inputCtaTitle) inputCtaTitle.value = defaultCta.title;
      if (inputCtaDesc) inputCtaDesc.value = defaultCta.subtitle;
      if (inputCtaFeat1) inputCtaFeat1.value = defaultCta.feat1;
      if (inputCtaFeat2) inputCtaFeat2.value = defaultCta.feat2;
      if (inputCtaFeat3) inputCtaFeat3.value = defaultCta.feat3;
      if (inputCtaBtn1Text) inputCtaBtn1Text.value = defaultCta.btn1Text;
      if (inputCtaBtn1Link) inputCtaBtn1Link.value = defaultCta.btn1Link;
      if (inputCtaBtn2Text) inputCtaBtn2Text.value = defaultCta.btn2Text;
      if (inputCtaBtn2Link) inputCtaBtn2Link.value = defaultCta.btn2Link;

      saveCtaData();
      showToast('↺ Section 6 reset to original website defaults.');
    }
  }

  const ctaForm = document.getElementById('ctaEditorForm');
  if (ctaForm) ctaForm.addEventListener('submit', (e) => { e.preventDefault(); saveCtaData(); });
  const btnSaveCta = document.getElementById('btnSaveCta');
  if (btnSaveCta) btnSaveCta.addEventListener('click', saveCtaData);
  const btnSaveCtaTop = document.getElementById('btnSaveCtaTop');
  if (btnSaveCtaTop) btnSaveCtaTop.addEventListener('click', saveCtaData);
  const btnResetCta = document.getElementById('btnResetCta');
  if (btnResetCta) btnResetCta.addEventListener('click', resetCtaDefaults);

  // ==========================================================================
  // SECTION 7 & ABOUT SECTION 4: TALK TO OUR GROUP MEMBERS (DYNAMIC LEADERSHIP)
  // ==========================================================================
  const defaultTeamHeader = {
    badge: 'A Young Team Powered by Passion, Driven by Purpose',
    title: 'Talk To Our <span class="kfs-text-forest">Group Members</span>',
    subtitle: 'Meet the leadership, fabrication heads, and field operations managers securing perimeter projects pan-India.'
  };

  const defaultTeamPhotos = {
    'mr. kp sihag': 'assets/images/team/kp-sihag.jpg?v=4',
    'kp sihag': 'assets/images/team/kp-sihag.jpg?v=4',
    'mr. deepak kumar': 'assets/images/team/deepak-kumar.jpg?v=4',
    'deepak kumar': 'assets/images/team/deepak-kumar.jpg?v=4',
    'mr. ankit singh': 'assets/images/team/ankit-singh.jpg?v=4',
    'ankit singh': 'assets/images/team/ankit-singh.jpg?v=4',
    'mr. deepak singh': 'assets/images/team/deepak-singh.jpg?v=4',
    'deepak singh': 'assets/images/team/deepak-singh.jpg?v=4',
    'mr. bijender kumar': 'assets/images/team/bijender-kumar.jpg?v=4',
    'bijender kumar': 'assets/images/team/bijender-kumar.jpg?v=4',
    'mr. arvind sangwan': 'assets/images/team/arvind-sangwan.jpg?v=4',
    'arvind sangwan': 'assets/images/team/arvind-sangwan.jpg?v=4',
    'mr. pankaj singh': 'assets/images/team/pankaj-singh.jpg?v=4',
    'pankaj singh': 'assets/images/team/pankaj-singh.jpg?v=4',
    'team kfs': 'assets/images/team/team-kfs.jpg?v=4'
  };

  const defaultTeamMembers = [
    {
      name: 'Mr. KP Sihag',
      role: 'Founder and CEO',
      img: 'assets/images/team/kp-sihag.jpg?v=4'
    },
    {
      name: 'Mr. Deepak Kumar',
      role: 'Co-founder',
      img: 'assets/images/team/deepak-kumar.jpg?v=4'
    },
    {
      name: 'Mr. Ankit Singh',
      role: 'Digital Marketing Head',
      img: 'assets/images/team/ankit-singh.jpg?v=4'
    },
    {
      name: 'Mr. Deepak Singh',
      role: 'Operation Manager',
      img: 'assets/images/team/deepak-singh.jpg?v=4'
    },
    {
      name: 'Mr. Bijender Kumar',
      role: 'Machine Shop Head',
      img: 'assets/images/team/bijender-kumar.jpg?v=4'
    },
    {
      name: 'Mr. Arvind Sangwan',
      role: 'Operation Head North India',
      img: 'assets/images/team/arvind-sangwan.jpg?v=4'
    },
    {
      name: 'Mr. Pankaj Singh',
      role: 'Logistics Manager',
      img: 'assets/images/team/pankaj-singh.jpg?v=4'
    },
    {
      name: 'Team KFS',
      role: 'Team KFS',
      img: 'assets/images/team/team-kfs.jpg?v=4'
    }
  ];

  let currentTeamMembers = [];

  function resolveMemberPhoto(name, currentImg) {
    const cleanName = (name || '').trim().toLowerCase();
    let img = currentImg && currentImg.trim();
    if (!img || (img.includes('team-kfs.jpg') && cleanName !== 'team kfs')) {
      if (defaultTeamPhotos[cleanName]) {
        return defaultTeamPhotos[cleanName];
      }
    }
    return img || 'assets/images/team/team-kfs.jpg?v=4';
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderTeamCards() {
    const listContainers = [
      document.getElementById('teamMembersList'),
      document.getElementById('aboutTeamMembersList')
    ].filter(Boolean);

    if (listContainers.length === 0) return;

    listContainers.forEach(container => {
      container.innerHTML = '';

      currentTeamMembers.forEach((member, index) => {
        const card = document.createElement('div');
        card.className = 'form-sub-card step-card-item team-member-card';
        card.dataset.index = index;

        const photoSrc = resolveMemberPhoto(member.name, member.img);

        const containerPrefix = container.id || 'team';
        const fileId = `upload_${containerPrefix}_${index}`;
        const isCustomUpload = photoSrc && photoSrc.startsWith('data:image');
        const photoLabel = isCustomUpload ? '✓ Custom uploaded photo' : `Default: ${photoSrc.split('/').pop().split('?')[0]}`;

        card.innerHTML = `
          <div class="step-card-header">
            <span class="step-badge-pill">Leader #${String(index + 1).padStart(2, '0')}</span>
            <button type="button" class="btn-remove-member" data-index="${index}" title="Remove this team leader">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
              <span>Remove</span>
            </button>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Full Name &amp; Title</label>
              <input type="text" class="form-input member-name" value="${escapeHtml(member.name || '')}" placeholder="e.g. Mr. Rajesh Sharma" required>
            </div>
            <div class="form-group">
              <label class="form-label">Role / Designation</label>
              <input type="text" class="form-input member-role" value="${escapeHtml(member.role || '')}" placeholder="e.g. Operations Manager" required>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Leader Photo</label>
            <div class="image-upload-box">
              <img src="${escapeHtml(photoSrc)}" alt="Photo preview" class="image-upload-preview member-img-preview" onerror="this.src='assets/images/team/team-kfs.jpg?v=4'">
              <div class="image-upload-meta">
                <input type="hidden" class="member-img" value="${escapeHtml(photoSrc)}">
                <input type="file" id="${fileId}" class="image-file-input-hidden member-img-file" accept="image/*">
                <div class="image-upload-actions">
                  <label for="${fileId}" class="btn-upload-photo">📁 Upload Photo</label>
                  <button type="button" class="btn-reset-photo member-img-reset">Reset Default</button>
                </div>
                <span class="image-upload-status member-img-status">${escapeHtml(photoLabel)}</span>
              </div>
            </div>
          </div>
        `;

        const imgInput = card.querySelector('.member-img');
        const imgPrev = card.querySelector('.member-img-preview');
        const imgFile = card.querySelector('.member-img-file');
        const imgReset = card.querySelector('.member-img-reset');
        const imgStatus = card.querySelector('.member-img-status');

        if (imgFile && imgInput && imgPrev) {
          imgFile.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            compressAndReadImageFile(file, (dataUrl) => {
              imgInput.value = dataUrl;
              imgPrev.src = dataUrl;
              if (imgStatus) imgStatus.textContent = `✓ Uploaded: ${file.name}`;
              showToast(`✓ Photo uploaded for "${member.name || 'Leader'}"! Click Save Team Members to apply.`);
            });
          });
        }

        if (imgReset && imgInput && imgPrev) {
          imgReset.addEventListener('click', () => {
            const nameInput = card.querySelector('.member-name');
            const nameVal = nameInput ? nameInput.value : member.name;
            const defaultSrc = defaultTeamPhotos[(nameVal || '').trim().toLowerCase()] || 'assets/images/team/team-kfs.jpg?v=4';
            imgInput.value = defaultSrc;
            imgPrev.src = defaultSrc;
            if (imgFile) imgFile.value = '';
            if (imgStatus) imgStatus.textContent = `Default: ${defaultSrc.split('/').pop().split('?')[0]}`;
            showToast('↺ Photo restored to default. Click Save Team Members to apply.');
          });
        }

        container.appendChild(card);
      });

      const removeBtns = container.querySelectorAll('.btn-remove-member');
      removeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.index, 10);
          removeTeamMember(idx);
        });
      });
    });
  }

  function collectCurrentTeamInputs(preferredContainerId) {
    let container = preferredContainerId ? document.getElementById(preferredContainerId) : null;
    if (!container) {
      const pageAbout = document.getElementById('page-about');
      const aboutContainer = document.getElementById('aboutTeamMembersList');
      const homeContainer = document.getElementById('teamMembersList');
      if (pageAbout && pageAbout.style.display !== 'none' && aboutContainer && aboutContainer.children.length > 0) {
        container = aboutContainer;
      } else if (homeContainer && homeContainer.children.length > 0) {
        container = homeContainer;
      } else {
        container = aboutContainer || homeContainer;
      }
    }
    if (!container) return;

    const cards = container.querySelectorAll('.team-member-card');
    if (cards.length === 0) return;

    const updated = [];
    cards.forEach(card => {
      const nameInp = card.querySelector('.member-name');
      const roleInp = card.querySelector('.member-role');
      const imgInp = card.querySelector('.member-img');
      const name = nameInp ? nameInp.value.trim() : '';
      const role = roleInp ? roleInp.value.trim() : '';
      let img = imgInp ? imgInp.value.trim() : '';
      img = resolveMemberPhoto(name, img);
      updated.push({ name, role, img });
    });
    if (updated.length > 0) currentTeamMembers = updated;
  }

  function addTeamMember(type) {
    collectCurrentTeamInputs(type === 'about' ? 'aboutTeamMembersList' : 'teamMembersList');
    currentTeamMembers.push({
      name: 'New Team Leader',
      role: 'Project Head',
      img: 'assets/images/team/team-kfs.jpg?v=4'
    });
    renderTeamCards();
    showToast('+ New Team Leader added! Fill in their name, role & photo, then click Save.');

    const targetId = type === 'about' ? 'aboutTeamMembersList' : 'teamMembersList';
    const target = document.getElementById(targetId) || document.getElementById('aboutTeamMembersList') || document.getElementById('teamMembersList');
    if (target && target.lastElementChild) {
      target.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      const nameInput = target.lastElementChild.querySelector('.member-name');
      if (nameInput) { nameInput.focus(); nameInput.select(); }
    }
  }

  function removeTeamMember(index) {
    collectCurrentTeamInputs();
    const name = currentTeamMembers[index]?.name || 'this member';
    if (confirm(`Remove "${name}" from team leaders?`)) {
      currentTeamMembers.splice(index, 1);
      renderTeamCards();
      showToast('✓ Team leader removed. Remember to click "Save Team Members".');
    }
  }

  function loadTeamData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let header = { ...defaultTeamHeader };
      let members = defaultTeamMembers.map(m => ({ ...m }));

      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          if (parsed.teamHeader) header = { ...header, ...parsed.teamHeader };
          if (Array.isArray(parsed.team) && parsed.team.length > 0) {
            members = parsed.team.map(m => {
              const photo = resolveMemberPhoto(m.name, m.img);
              return {
                name: m.name || '',
                role: m.role || '',
                img: photo
              };
            });
          }
        }
      }

      // Populate Home Page Section 7 inputs
      const inBadge = document.getElementById('team_badge');
      const inTitle = document.getElementById('team_title');
      const inSubtitle = document.getElementById('team_subtitle');
      if (inBadge) inBadge.value = header.badge || '';
      if (inTitle) inTitle.value = header.title || '';
      if (inSubtitle) inSubtitle.value = header.subtitle || '';

      // Populate About Page Section 4 inputs
      const aboutBadge = document.getElementById('about_team_badge');
      const aboutTitle = document.getElementById('about_team_title');
      const aboutSubtitle = document.getElementById('about_team_subtitle');
      if (aboutBadge) aboutBadge.value = header.badge || '';
      if (aboutTitle) aboutTitle.value = header.title || '';
      if (aboutSubtitle) aboutSubtitle.value = header.subtitle || '';

      currentTeamMembers = members;
      renderTeamCards();
    } catch (e) {
      console.error('Error loading team data:', e);
    }
  }

  function saveTeamData(source) {
    try {
      const isAbout = source === 'about';
      collectCurrentTeamInputs(isAbout ? 'aboutTeamMembersList' : 'teamMembersList');

      const raw = localStorage.getItem('kfs_site_data');
      let siteData = {};
      if (raw) {
        try { siteData = JSON.parse(raw) || {}; } catch (e) { siteData = {}; }
      }

      const activeBadge = isAbout ? document.getElementById('about_team_badge') : document.getElementById('team_badge');
      const activeTitle = isAbout ? document.getElementById('about_team_title') : document.getElementById('team_title');
      const activeSubtitle = isAbout ? document.getElementById('about_team_subtitle') : document.getElementById('team_subtitle');

      siteData.teamHeader = {
        badge: activeBadge ? activeBadge.value.trim() : defaultTeamHeader.badge,
        title: activeTitle ? activeTitle.value.trim() : defaultTeamHeader.title,
        subtitle: activeSubtitle ? activeSubtitle.value.trim() : defaultTeamHeader.subtitle
      };

      siteData.team = currentTeamMembers;

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));

      // Sync the inputs across both pages
      const allBadges = [document.getElementById('team_badge'), document.getElementById('about_team_badge')];
      allBadges.forEach(b => { if (b) b.value = siteData.teamHeader.badge; });
      const allTitles = [document.getElementById('team_title'), document.getElementById('about_team_title')];
      allTitles.forEach(t => { if (t) t.value = siteData.teamHeader.title; });
      const allSubs = [document.getElementById('team_subtitle'), document.getElementById('about_team_subtitle')];
      allSubs.forEach(s => { if (s) s.value = siteData.teamHeader.subtitle; });

      renderTeamCards();

      const pageMsg = isAbout ? 'About Us Page and Homepage' : 'Homepage and About Us Page';
      showToast(`✓ ${currentTeamMembers.length} Team Leaders saved! Live sync updated across ${pageMsg}.`);
    } catch (e) {
      console.error('Error saving team data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetTeamDefaults() {
    if (confirm('Reset Team Members back to original website defaults?')) {
      const allBadges = [document.getElementById('team_badge'), document.getElementById('about_team_badge')];
      allBadges.forEach(b => { if (b) b.value = defaultTeamHeader.badge; });
      const allTitles = [document.getElementById('team_title'), document.getElementById('about_team_title')];
      allTitles.forEach(t => { if (t) t.value = defaultTeamHeader.title; });
      const allSubs = [document.getElementById('team_subtitle'), document.getElementById('about_team_subtitle')];
      allSubs.forEach(s => { if (s) s.value = defaultTeamHeader.subtitle; });

      currentTeamMembers = defaultTeamMembers.map(m => ({ ...m }));
      renderTeamCards();
      saveTeamData();
      showToast('↺ Team members reset to original website defaults.');
    }
  }

  // Home Page Section 7 buttons
  const teamForm = document.getElementById('teamEditorForm');
  if (teamForm) teamForm.addEventListener('submit', (e) => { e.preventDefault(); saveTeamData('home'); });
  const btnSaveTeam = document.getElementById('btnSaveTeam');
  if (btnSaveTeam) btnSaveTeam.addEventListener('click', () => saveTeamData('home'));
  const btnSaveTeamTop = document.getElementById('btnSaveTeamTop');
  if (btnSaveTeamTop) btnSaveTeamTop.addEventListener('click', () => saveTeamData('home'));
  const btnResetTeam = document.getElementById('btnResetTeam');
  if (btnResetTeam) btnResetTeam.addEventListener('click', resetTeamDefaults);

  const btnAddTeamMember = document.getElementById('btnAddTeamMember');
  if (btnAddTeamMember) btnAddTeamMember.addEventListener('click', () => addTeamMember('home'));
  const btnAddNewTeamTop = document.getElementById('btnAddNewTeamTop');
  if (btnAddNewTeamTop) btnAddNewTeamTop.addEventListener('click', () => addTeamMember('home'));
  const btnAddTeamMemberBottom = document.getElementById('btnAddTeamMemberBottom');
  if (btnAddTeamMemberBottom) btnAddTeamMemberBottom.addEventListener('click', () => addTeamMember('home'));

  // About Page Section 4 buttons
  const aboutTeamForm = document.getElementById('aboutTeamEditorForm');
  if (aboutTeamForm) aboutTeamForm.addEventListener('submit', (e) => { e.preventDefault(); saveTeamData('about'); });
  const btnSaveAboutTeamTop = document.getElementById('btnSaveAboutTeamTop');
  if (btnSaveAboutTeamTop) btnSaveAboutTeamTop.addEventListener('click', () => saveTeamData('about'));
  const btnResetAboutTeam = document.getElementById('btnResetAboutTeam');
  if (btnResetAboutTeam) btnResetAboutTeam.addEventListener('click', resetTeamDefaults);

  const btnAboutAddNewTeam = document.getElementById('btnAboutAddNewTeam');
  if (btnAboutAddNewTeam) btnAboutAddNewTeam.addEventListener('click', () => addTeamMember('about'));
  const btnAboutAddNewTeamTop = document.getElementById('btnAboutAddNewTeamTop');
  if (btnAboutAddNewTeamTop) btnAboutAddNewTeamTop.addEventListener('click', () => addTeamMember('about'));
  const btnAboutAddNewTeamBottom = document.getElementById('btnAboutAddNewTeamBottom');
  if (btnAboutAddNewTeamBottom) btnAboutAddNewTeamBottom.addEventListener('click', () => addTeamMember('about'));

  // ==========================================================================
  // SECTION 8: CLIENT TESTIMONIALS (DYNAMIC REVIEWS)
  // ==========================================================================
  const defaultTestimonialsHeader = {
    badge: 'Client Testimonials',
    title: 'What They\'re <span class="kfs-text-forest">Talking?</span>',
    desc: 'Direct feedback from verified farmers and property owners who protected their lands with KFS Turnkey Fencing.'
  };

  const defaultTestimonials = [
    {
      name: 'Jasbir Singh',
      role: '🌾 Farmer (Punjab)',
      avatar: 'assets/images/testimonials/jasbir-singh.png',
      stars: 5,
      quote: 'Kisaan Fencing Solutions is very professional company which first understand your boundary requirement and give you best suggestions at very less price as compared to market. Best thing they come with full preparation and install the boundary structure very fast and you don\'t need to do anything.',
      tag: 'Fast Turnkey Installation • Unbeatable Rates'
    },
    {
      name: 'Kuldeep Singh',
      role: '🚜 Farmer (Haryana)',
      avatar: 'assets/images/testimonials/kuldeep-singh.png',
      stars: 5,
      quote: 'Kisaan Fencing Solutions is the only company which truly understand the requirement of farmers and provide the strong Chain Link Fence or Barbed Wire structure as per the requirement. I am very happy by their professionalism and their boundary solutions services. The rates are also very less as compared to other service providers. Best thing also provide support in case you need in future which no other company provide in India. Visit their factory where all the boundary models are installed for the better understanding of customers.',
      tag: 'Strong Chain Link & Barbed Wire • Long-term Support'
    }
  ];

  let currentTestimonials = [];

  const inputTestiBadge = document.getElementById('testi_badge');
  const inputTestiTitle = document.getElementById('testi_title');
  const inputTestiDesc = document.getElementById('testi_desc');
  const testimonialsContainer = document.getElementById('testimonialsList');

  function renderTestimonialCards() {
    if (!testimonialsContainer) return;
    testimonialsContainer.innerHTML = '';

    currentTestimonials.forEach((testi, index) => {
      const card = document.createElement('div');
      card.className = 'form-sub-card step-card-item testimonial-card-item';
      card.dataset.index = index;

      card.innerHTML = `
        <div class="step-card-header">
          <span class="step-badge-pill">Review #${String(index + 1).padStart(2, '0')}</span>
          <button type="button" class="btn-remove-member btn-remove-testi" data-index="${index}" title="Remove this review">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
            <span>Remove</span>
          </button>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Client Name</label>
            <input type="text" class="form-input testi-name" value="${escapeHtml(testi.name || '')}" placeholder="e.g. Jasbir Singh" required>
          </div>
          <div class="form-group">
            <label class="form-label">Role &amp; Location</label>
            <input type="text" class="form-input testi-role" value="${escapeHtml(testi.role || '')}" placeholder="e.g. 🌾 Farmer (Punjab)" required>
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Avatar Image URL or Path</label>
            <input type="text" class="form-input testi-avatar" value="${escapeHtml(testi.avatar || '')}" placeholder="assets/images/testimonials/name.png" required>
          </div>
          <div class="form-group">
            <label class="form-label">Rating (Stars)</label>
            <select class="form-input testi-stars">
              <option value="5" ${Number(testi.stars || 5) === 5 ? 'selected' : ''}>⭐⭐⭐⭐⭐ (5 Stars)</option>
              <option value="4" ${Number(testi.stars) === 4 ? 'selected' : ''}>⭐⭐⭐⭐ (4 Stars)</option>
              <option value="3" ${Number(testi.stars) === 3 ? 'selected' : ''}>⭐⭐⭐ (3 Stars)</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Client Testimonial Quote</label>
          <textarea class="form-textarea testi-quote" rows="4" placeholder="Client feedback text..." required>${escapeHtml(testi.quote || '')}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">Bottom Tagline / Highlight Pill</label>
          <input type="text" class="form-input testi-tag" value="${escapeHtml(testi.tag || '')}" placeholder="e.g. Fast Turnkey Installation • Unbeatable Rates" required>
        </div>
      `;

      testimonialsContainer.appendChild(card);
    });

    // Wire remove buttons
    const removeBtns = testimonialsContainer.querySelectorAll('.btn-remove-testi');
    removeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index, 10);
        removeTestimonial(idx);
      });
    });
  }

  function collectCurrentTestimonialInputs() {
    if (!testimonialsContainer) return;
    const cards = testimonialsContainer.querySelectorAll('.testimonial-card-item');
    const updated = [];
    cards.forEach(card => {
      const nameInp = card.querySelector('.testi-name');
      const roleInp = card.querySelector('.testi-role');
      const avatarInp = card.querySelector('.testi-avatar');
      const starsInp = card.querySelector('.testi-stars');
      const quoteInp = card.querySelector('.testi-quote');
      const tagInp = card.querySelector('.testi-tag');
      updated.push({
        name: nameInp ? nameInp.value.trim() : '',
        role: roleInp ? roleInp.value.trim() : '',
        avatar: avatarInp ? avatarInp.value.trim() : '',
        stars: starsInp ? parseInt(starsInp.value, 10) || 5 : 5,
        quote: quoteInp ? quoteInp.value.trim() : '',
        tag: tagInp ? tagInp.value.trim() : ''
      });
    });
    if (updated.length > 0) currentTestimonials = updated;
  }

  function addTestimonial() {
    collectCurrentTestimonialInputs();
    currentTestimonials.push({
      name: 'New Client Name',
      role: '🌾 Farmer (Rajasthan)',
      avatar: 'assets/images/testimonials/jasbir-singh.png',
      stars: 5,
      quote: 'Great turnkey fencing service by Kisaan Fencing Solutions. High quality wire mesh and fast on-site execution.',
      tag: 'Excellent Quality • Pan-India Installation'
    });
    renderTestimonialCards();
    showToast('+ New Testimonial added! Fill in their details and click Save.');

    const lastCard = testimonialsContainer.lastElementChild;
    if (lastCard) {
      lastCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      const nameInput = lastCard.querySelector('.testi-name');
      if (nameInput) { nameInput.focus(); nameInput.select(); }
    }
  }

  function removeTestimonial(index) {
    collectCurrentTestimonialInputs();
    const name = currentTestimonials[index]?.name || 'this review';
    if (confirm(`Remove testimonial from "${name}"?`)) {
      currentTestimonials.splice(index, 1);
      renderTestimonialCards();
      showToast('✓ Testimonial removed. Remember to click "Save Testimonials".');
    }
  }

  function loadTestimonialsData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let header = { ...defaultTestimonialsHeader };
      let list = defaultTestimonials.map(t => ({ ...t }));

      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          if (parsed.testimonialsHeader) header = { ...header, ...parsed.testimonialsHeader };
          if (Array.isArray(parsed.testimonials) && parsed.testimonials.length > 0) {
            list = parsed.testimonials.map(t => ({ ...t }));
          }
        }
      }

      if (inputTestiBadge) inputTestiBadge.value = header.badge || '';
      if (inputTestiTitle) inputTestiTitle.value = header.title || '';
      if (inputTestiDesc) inputTestiDesc.value = header.desc || '';

      currentTestimonials = list;
      renderTestimonialCards();
    } catch (e) {
      console.error('Error loading testimonials data:', e);
    }
  }

  function saveTestimonialsData() {
    try {
      collectCurrentTestimonialInputs();
      const raw = localStorage.getItem('kfs_site_data');
      let siteData = {};
      if (raw) {
        try { siteData = JSON.parse(raw) || {}; } catch (e) { siteData = {}; }
      }

      siteData.testimonialsHeader = {
        badge: inputTestiBadge ? inputTestiBadge.value.trim() : defaultTestimonialsHeader.badge,
        title: inputTestiTitle ? inputTestiTitle.value.trim() : defaultTestimonialsHeader.title,
        desc: inputTestiDesc ? inputTestiDesc.value.trim() : defaultTestimonialsHeader.desc
      };

      siteData.testimonials = currentTestimonials;

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast(`✓ ${currentTestimonials.length} Testimonials saved! Changes are immediately live on the Homepage.`);
    } catch (e) {
      console.error('Error saving testimonials data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetTestimonialsDefaults() {
    if (confirm('Reset Section 8 (Testimonials) back to original website defaults?')) {
      if (inputTestiBadge) inputTestiBadge.value = defaultTestimonialsHeader.badge;
      if (inputTestiTitle) inputTestiTitle.value = defaultTestimonialsHeader.title;
      if (inputTestiDesc) inputTestiDesc.value = defaultTestimonialsHeader.desc;

      currentTestimonials = defaultTestimonials.map(t => ({ ...t }));
      renderTestimonialCards();
      saveTestimonialsData();
      showToast('↺ Section 8 reset to original website defaults.');
    }
  }

  const testiForm = document.getElementById('testimonialsEditorForm');
  if (testiForm) testiForm.addEventListener('submit', (e) => { e.preventDefault(); saveTestimonialsData(); });
  const btnSaveTestimonials = document.getElementById('btnSaveTestimonials');
  if (btnSaveTestimonials) btnSaveTestimonials.addEventListener('click', saveTestimonialsData);
  const btnSaveTestimonialsTop = document.getElementById('btnSaveTestimonialsTop');
  if (btnSaveTestimonialsTop) btnSaveTestimonialsTop.addEventListener('click', saveTestimonialsData);
  const btnResetTestimonials = document.getElementById('btnResetTestimonials');
  if (btnResetTestimonials) btnResetTestimonials.addEventListener('click', resetTestimonialsDefaults);

  const btnAddTestimonial = document.getElementById('btnAddTestimonial');
  if (btnAddTestimonial) btnAddTestimonial.addEventListener('click', addTestimonial);
  const btnAddTestimonialTop = document.getElementById('btnAddTestimonialTop');
  if (btnAddTestimonialTop) btnAddTestimonialTop.addEventListener('click', addTestimonial);
  const btnAddTestimonialBottom = document.getElementById('btnAddTestimonialBottom');
  if (btnAddTestimonialBottom) btnAddTestimonialBottom.addEventListener('click', addTestimonial);

  // ==========================================================================
  // SECTION 9: NEWS & ARTICLES (DYNAMIC CASE STUDIES)
  // ==========================================================================
  const defaultArticlesHeader = {
    badge: 'What\'s Happening',
    title: 'News & <span class="kfs-text-forest">Articles</span>',
    subtitle: 'Research case studies, agricultural insights, and perimeter protection guidelines.'
  };

  const defaultArticles = [
    {
      cat: 'Agriculture',
      author: 'By Admin_KP',
      comments: '0 Comments',
      readTime: '5 Min Read',
      title: 'Extent of Animal Menace and its impact on the Economic losses of Crops:',
      excerpt: 'A study was done to assess the extent of animal menace, the species responsible, and resulting economic losses on crop production. The net and total cropped area in affected regions suffered sharp declines of 12.66% and 17.35% due to wildlife and stray animal incursions, highlighting the critical necessity of permanent boundary fencing.',
      stat1_num: '12.66%',
      stat1_lbl: 'Net Area Reduced',
      stat2_num: '17.35%',
      stat2_lbl: 'Cropped Land Lost',
      stat3_num: '54.69%',
      stat3_lbl: 'Wild Animal Threat',
      img: 'assets/images/news/animal-menace.jpg?v=5',
      btnText: 'Read Full Case Study',
      btnLink: 'https://kisaansolutions.in/fresh-poultary-farm/',
      source: 'Source: kisaansolutions.in'
    }
  ];

  let currentArticles = [];

  const inputArticlesBadge = document.getElementById('articles_badge');
  const inputArticlesTitle = document.getElementById('articles_title');
  const inputArticlesSubtitle = document.getElementById('articles_subtitle');
  const articlesContainer = document.getElementById('articlesList');

  function renderArticleCards() {
    if (!articlesContainer) return;
    articlesContainer.innerHTML = '';

    currentArticles.forEach((art, index) => {
      const card = document.createElement('div');
      card.className = 'form-sub-card step-card-item article-card-item';
      card.dataset.index = index;

      card.innerHTML = `
        <div class="step-card-header">
          <span class="step-badge-pill">Article #${String(index + 1).padStart(2, '0')}</span>
          <button type="button" class="btn-remove-member btn-remove-article" data-index="${index}" title="Remove this article">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
            <span>Remove</span>
          </button>
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Article Heading / Title</label>
            <input type="text" class="form-input art-title" value="${escapeHtml(art.title || '')}" placeholder="Article title..." required>
          </div>
          <div class="form-group">
            <label class="form-label">Category Pill Tag</label>
            <input type="text" class="form-input art-cat" value="${escapeHtml(art.cat || '')}" placeholder="e.g. Agriculture" required>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Author Tag</label>
            <input type="text" class="form-input art-author" value="${escapeHtml(art.author || '')}" placeholder="e.g. By Admin_KP" required>
          </div>
          <div class="form-group">
            <label class="form-label">Read Time</label>
            <input type="text" class="form-input art-read" value="${escapeHtml(art.readTime || '')}" placeholder="e.g. 5 Min Read" required>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Article Narrative Summary / Excerpt</label>
          <textarea class="form-textarea art-excerpt" rows="4" placeholder="Enter article summary text..." required>${escapeHtml(art.excerpt || '')}</textarea>
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Photo Image URL or Local Path</label>
            <input type="text" class="form-input art-img" value="${escapeHtml(art.img || '')}" placeholder="assets/images/news/photo.jpg or https://..." required>
          </div>
          <div class="form-group">
            <label class="form-label">Source Credit</label>
            <input type="text" class="form-input art-source" value="${escapeHtml(art.source || '')}" placeholder="e.g. Source: kisaansolutions.in" required>
          </div>
        </div>

        <!-- 3 Research Metrics Strip -->
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px; margin-top:4px;">
          <span style="font-size:12px; font-weight:700; color:#334155; display:block; margin-bottom:8px;">📊 3 Research Highlight Metrics:</span>
          <div class="art-stats-grid">
            <div class="form-group">
              <label class="form-label" style="font-size:11px;">Stat 1 Num</label>
              <input type="text" class="form-input art-s1-num" value="${escapeHtml(art.stat1_num || '')}" placeholder="12.66%">
              <label class="form-label" style="font-size:11px; margin-top:4px;">Stat 1 Label</label>
              <input type="text" class="form-input art-s1-lbl" value="${escapeHtml(art.stat1_lbl || '')}" placeholder="Net Area Reduced">
            </div>
            <div class="form-group">
              <label class="form-label" style="font-size:11px;">Stat 2 Num</label>
              <input type="text" class="form-input art-s2-num" value="${escapeHtml(art.stat2_num || '')}" placeholder="17.35%">
              <label class="form-label" style="font-size:11px; margin-top:4px;">Stat 2 Label</label>
              <input type="text" class="form-input art-s2-lbl" value="${escapeHtml(art.stat2_lbl || '')}" placeholder="Cropped Land Lost">
            </div>
            <div class="form-group">
              <label class="form-label" style="font-size:11px;">Stat 3 Num</label>
              <input type="text" class="form-input art-s3-num" value="${escapeHtml(art.stat3_num || '')}" placeholder="54.69%">
              <label class="form-label" style="font-size:11px; margin-top:4px;">Stat 3 Label</label>
              <input type="text" class="form-input art-s3-lbl" value="${escapeHtml(art.stat3_lbl || '')}" placeholder="Wild Animal Threat">
            </div>
          </div>
        </div>

        <div class="form-grid-2" style="margin-top:10px;">
          <div class="form-group">
            <label class="form-label">Button Label</label>
            <input type="text" class="form-input art-btn-text" value="${escapeHtml(art.btnText || '')}" placeholder="Read Full Case Study" required>
          </div>
          <div class="form-group">
            <label class="form-label">Button Target Link</label>
            <input type="text" class="form-input art-btn-link" value="${escapeHtml(art.btnLink || '')}" placeholder="https://..." required>
          </div>
        </div>
      `;

      articlesContainer.appendChild(card);
    });

    // Wire remove buttons
    const removeBtns = articlesContainer.querySelectorAll('.btn-remove-article');
    removeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index, 10);
        removeArticle(idx);
      });
    });
  }

  function collectCurrentArticleInputs() {
    if (!articlesContainer) return;
    const cards = articlesContainer.querySelectorAll('.article-card-item');
    const updated = [];
    cards.forEach(card => {
      updated.push({
        title: card.querySelector('.art-title')?.value.trim() || '',
        cat: card.querySelector('.art-cat')?.value.trim() || '',
        author: card.querySelector('.art-author')?.value.trim() || '',
        readTime: card.querySelector('.art-read')?.value.trim() || '',
        excerpt: card.querySelector('.art-excerpt')?.value.trim() || '',
        img: card.querySelector('.art-img')?.value.trim() || '',
        source: card.querySelector('.art-source')?.value.trim() || '',
        stat1_num: card.querySelector('.art-s1-num')?.value.trim() || '',
        stat1_lbl: card.querySelector('.art-s1-lbl')?.value.trim() || '',
        stat2_num: card.querySelector('.art-s2-num')?.value.trim() || '',
        stat2_lbl: card.querySelector('.art-s2-lbl')?.value.trim() || '',
        stat3_num: card.querySelector('.art-s3-num')?.value.trim() || '',
        stat3_lbl: card.querySelector('.art-s3-lbl')?.value.trim() || '',
        btnText: card.querySelector('.art-btn-text')?.value.trim() || '',
        btnLink: card.querySelector('.art-btn-link')?.value.trim() || ''
      });
    });
    if (updated.length > 0) currentArticles = updated;
  }

  function addArticle() {
    collectCurrentArticleInputs();
    currentArticles.push({
      cat: 'Perimeter Security',
      author: 'By Admin_KP',
      comments: '0 Comments',
      readTime: '4 Min Read',
      title: 'Solar Fencing Innovations for Large Agricultural Estates',
      excerpt: 'Comprehensive field analysis demonstrating 98% reduction in unauthorized animal crossings following active solar perimeter installation.',
      stat1_num: '98.4%',
      stat1_lbl: 'Incursion Deterred',
      stat2_num: '35%',
      stat2_lbl: 'Higher Yield',
      stat3_num: 'Zero',
      stat3_lbl: 'Lethal Hazard',
      img: 'assets/images/news/animal-menace.jpg?v=5',
      btnText: 'Read Full Case Study',
      btnLink: 'quote.html',
      source: 'Source: kisaansolutions.in'
    });
    renderArticleCards();
    showToast('+ New Article added! Fill in their details and click Save.');

    const lastCard = articlesContainer.lastElementChild;
    if (lastCard) {
      lastCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      const titleInput = lastCard.querySelector('.art-title');
      if (titleInput) { titleInput.focus(); titleInput.select(); }
    }
  }

  function removeArticle(index) {
    collectCurrentArticleInputs();
    const title = currentArticles[index]?.title || 'this article';
    if (confirm(`Remove article: "${title}"?`)) {
      currentArticles.splice(index, 1);
      renderArticleCards();
      showToast('✓ Article removed. Remember to click "Save Articles".');
    }
  }

  function loadArticlesData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let header = { ...defaultArticlesHeader };
      let list = defaultArticles.map(a => ({ ...a }));

      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          if (parsed.articlesHeader) header = { ...header, ...parsed.articlesHeader };
          if (Array.isArray(parsed.articlesList) && parsed.articlesList.length > 0) {
            list = parsed.articlesList.map(a => ({ ...a }));
          } else if (parsed.articles && !Array.isArray(parsed.articles)) {
            list = [{ ...defaultArticles[0], ...parsed.articles }];
          }
        }
      }

      if (inputArticlesBadge) inputArticlesBadge.value = header.badge || '';
      if (inputArticlesTitle) inputArticlesTitle.value = header.title || '';
      if (inputArticlesSubtitle) inputArticlesSubtitle.value = header.subtitle || '';

      currentArticles = list;
      renderArticleCards();
    } catch (e) {
      console.error('Error loading articles data:', e);
    }
  }

  function saveArticlesData() {
    try {
      collectCurrentArticleInputs();
      const raw = localStorage.getItem('kfs_site_data');
      let siteData = {};
      if (raw) {
        try { siteData = JSON.parse(raw) || {}; } catch (e) { siteData = {}; }
      }

      siteData.articlesHeader = {
        badge: inputArticlesBadge ? inputArticlesBadge.value.trim() : defaultArticlesHeader.badge,
        title: inputArticlesTitle ? inputArticlesTitle.value.trim() : defaultArticlesHeader.title,
        subtitle: inputArticlesSubtitle ? inputArticlesSubtitle.value.trim() : defaultArticlesHeader.subtitle
      };

      siteData.articlesList = currentArticles;
      if (currentArticles.length > 0) {
        siteData.articles = {
          title: currentArticles[0].title,
          excerpt: currentArticles[0].excerpt
        };
      }

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast(`✓ ${currentArticles.length} Article(s) saved! Changes are immediately live on the Homepage.`);
    } catch (e) {
      console.error('Error saving articles data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetArticlesDefaults() {
    if (confirm('Reset Section 9 (Articles) back to original website defaults?')) {
      if (inputArticlesBadge) inputArticlesBadge.value = defaultArticlesHeader.badge;
      if (inputArticlesTitle) inputArticlesTitle.value = defaultArticlesHeader.title;
      if (inputArticlesSubtitle) inputArticlesSubtitle.value = defaultArticlesHeader.subtitle;

      currentArticles = defaultArticles.map(a => ({ ...a }));
      renderArticleCards();
      saveArticlesData();
      showToast('↺ Section 9 reset to original website defaults.');
    }
  }

  const artForm = document.getElementById('articlesEditorForm');
  if (artForm) artForm.addEventListener('submit', (e) => { e.preventDefault(); saveArticlesData(); });
  const btnSaveArticles = document.getElementById('btnSaveArticles');
  if (btnSaveArticles) btnSaveArticles.addEventListener('click', saveArticlesData);
  const btnSaveArticlesTop = document.getElementById('btnSaveArticlesTop');
  if (btnSaveArticlesTop) btnSaveArticlesTop.addEventListener('click', saveArticlesData);
  const btnResetArticles = document.getElementById('btnResetArticles');
  if (btnResetArticles) btnResetArticles.addEventListener('click', resetArticlesDefaults);

  const btnAddArticle = document.getElementById('btnAddArticle');
  if (btnAddArticle) btnAddArticle.addEventListener('click', addArticle);
  const btnAddArticleTop = document.getElementById('btnAddArticleTop');
  if (btnAddArticleTop) btnAddArticleTop.addEventListener('click', addArticle);
  const btnAddArticleBottom = document.getElementById('btnAddArticleBottom');
  if (btnAddArticleBottom) btnAddArticleBottom.addEventListener('click', addArticle);

  // ==========================================================================
  // PAGE 2: ABOUT US PAGE (about.html)
  // ==========================================================================
  const defaultAboutPage = {
    heroTitle: 'About Kisaan Fencing Solutions',
    heroSubtitle: 'Revolutionizing boundary security with world-class engineering, farmer-first pricing, and turnkey installation across India.',
    eyebrow: 'ABOUT COMPANY',
    heading: 'High Quality & Innovative <span class="kfs-text-forest">Perimeter Security Solutions</span>',
    lead: 'Kisaan Fencing Solutions (KFS) foundations were built to revolutionize the agriculture boundary fencing market by providing high quality & innovative perimeter security solutions to the farmers at lower price so that every one can afford and farmers can protect their produce. KFS started its turn key projects for farmers (1st time in India) with persistence & commitment towards customer satisfaction. With this, KFS experienced exponential growth in 14 states of North, West and Central India.',
    body: 'Further KFS extended its services in Pan - India for Farmhouse and Industrial boundary / perimeter protection with complete focus on Quality and Service. We strive hard to provide best solutions in perimeter security (products like Chain link Fence, Barbed wire fence, 3D weld mesh fence, Electric fence etc) for Agriculture land, Farmhouse, Industry etc. and demarcation of property.',
    imgTag1: 'Turnkey Agro Fence',
    imgTag2: 'Industrial 3D Mesh',
    imgPrimary: 'assets/images/about/y-pole-boundary.jpg?v=3',
    imgSecondary: 'assets/images/about/weld-mesh-kfs.jpg?v=3',
    founderImg: 'assets/images/team/kp-sihag.jpg',
    trustNum: '14+',
    trustLbl: 'States Covered',
    founderName: 'KP Sihag',
    founderTitle: 'Founder and CEO',
    perk1Title: '1st Time Turnkey in India',
    perk1Desc: 'End-to-end foundation, poles & mesh erection',
    perk2Title: 'Unbeatable Factory Price',
    perk2Desc: 'Direct manufacturing savings passed to farmers',
    perk3Title: 'Multi-Sector Security',
    perk3Desc: 'Agriculture, Farmhouses, Solar & Industry',
    btn1Text: 'Explore Products',
    btn2Text: 'Get Instant Quote',
    phone: '+91 99968 25393'
  };

  const inpAboutHeroTitle = document.getElementById('about_hero_title');
  const inpAboutHeroSubtitle = document.getElementById('about_hero_subtitle');
  const inpAboutSecEyebrow = document.getElementById('about_sec_eyebrow');
  const inpAboutSecHeading = document.getElementById('about_sec_heading');
  const inpAboutLeadText = document.getElementById('about_lead_text');
  const inpAboutBodyText = document.getElementById('about_body_text');
  const inpAboutImgTag1 = document.getElementById('about_img_tag1');
  const inpAboutImgTag2 = document.getElementById('about_img_tag2');
  const inpAboutTrustNum = document.getElementById('about_trust_num');
  const inpAboutTrustLbl = document.getElementById('about_trust_lbl');
  const inpAboutFounderName = document.getElementById('about_founder_name');
  const inpAboutFounderTitle = document.getElementById('about_founder_title');
  const inpAboutPerk1Title = document.getElementById('about_perk1_title');
  const inpAboutPerk1Desc = document.getElementById('about_perk1_desc');
  const inpAboutPerk2Title = document.getElementById('about_perk2_title');
  const inpAboutPerk2Desc = document.getElementById('about_perk2_desc');
  const inpAboutPerk3Title = document.getElementById('about_perk3_title');
  const inpAboutPerk3Desc = document.getElementById('about_perk3_desc');
  const inpAboutBtn1Text = document.getElementById('about_btn1_text');
  const inpAboutBtn2Text = document.getElementById('about_btn2_text');
  const inpAboutPhoneText = document.getElementById('about_phone_text');
  const inpAboutImgPrimary = document.getElementById('about_img_primary');
  const inpAboutImgSecondary = document.getElementById('about_img_secondary');
  const inpAboutFounderImg = document.getElementById('about_founder_img');

  function loadAboutPageData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let ap = { ...defaultAboutPage };
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.aboutPage) {
          ap = { ...ap, ...parsed.aboutPage };
        }
      }

      if (inpAboutHeroTitle) inpAboutHeroTitle.value = ap.heroTitle || '';
      if (inpAboutHeroSubtitle) inpAboutHeroSubtitle.value = ap.heroSubtitle || '';
      if (inpAboutSecEyebrow) inpAboutSecEyebrow.value = ap.eyebrow || '';
      if (inpAboutSecHeading) inpAboutSecHeading.value = ap.heading || '';
      if (inpAboutLeadText) inpAboutLeadText.value = ap.lead || '';
      if (inpAboutBodyText) inpAboutBodyText.value = ap.body || '';
      if (inpAboutImgTag1) inpAboutImgTag1.value = ap.imgTag1 || '';
      if (inpAboutImgTag2) inpAboutImgTag2.value = ap.imgTag2 || '';
      if (inpAboutTrustNum) inpAboutTrustNum.value = ap.trustNum || '';
      if (inpAboutTrustLbl) inpAboutTrustLbl.value = ap.trustLbl || '';
      if (inpAboutFounderName) inpAboutFounderName.value = ap.founderName || '';
      if (inpAboutFounderTitle) inpAboutFounderTitle.value = ap.founderTitle || '';
      if (inpAboutPerk1Title) inpAboutPerk1Title.value = ap.perk1Title || '';
      if (inpAboutPerk1Desc) inpAboutPerk1Desc.value = ap.perk1Desc || '';
      if (inpAboutPerk2Title) inpAboutPerk2Title.value = ap.perk2Title || '';
      if (inpAboutPerk2Desc) inpAboutPerk2Desc.value = ap.perk2Desc || '';
      if (inpAboutPerk3Title) inpAboutPerk3Title.value = ap.perk3Title || '';
      if (inpAboutPerk3Desc) inpAboutPerk3Desc.value = ap.perk3Desc || '';
      if (inpAboutBtn1Text) inpAboutBtn1Text.value = ap.btn1Text || '';
      if (inpAboutBtn2Text) inpAboutBtn2Text.value = ap.btn2Text || '';
      if (inpAboutPhoneText) inpAboutPhoneText.value = ap.phone || '';
      setStaticUploadInput('about_img_primary', ap.imgPrimary || defaultAboutPage.imgPrimary);
      setStaticUploadInput('about_img_secondary', ap.imgSecondary || defaultAboutPage.imgSecondary);
      setStaticUploadInput('about_founder_img', ap.founderImg || defaultAboutPage.founderImg);
    } catch (e) {
      console.error('Error loading about page data:', e);
    }
  }

  function saveAboutPageData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};

      siteData.aboutPage = {
        heroTitle: inpAboutHeroTitle ? inpAboutHeroTitle.value.trim() : defaultAboutPage.heroTitle,
        heroSubtitle: inpAboutHeroSubtitle ? inpAboutHeroSubtitle.value.trim() : defaultAboutPage.heroSubtitle,
        eyebrow: inpAboutSecEyebrow ? inpAboutSecEyebrow.value.trim() : defaultAboutPage.eyebrow,
        heading: inpAboutSecHeading ? inpAboutSecHeading.value.trim() : defaultAboutPage.heading,
        lead: inpAboutLeadText ? inpAboutLeadText.value.trim() : defaultAboutPage.lead,
        body: inpAboutBodyText ? inpAboutBodyText.value.trim() : defaultAboutPage.body,
        imgTag1: inpAboutImgTag1 ? inpAboutImgTag1.value.trim() : defaultAboutPage.imgTag1,
        imgTag2: inpAboutImgTag2 ? inpAboutImgTag2.value.trim() : defaultAboutPage.imgTag2,
        imgPrimary: (inpAboutImgPrimary && inpAboutImgPrimary.value.trim()) ? inpAboutImgPrimary.value.trim() : defaultAboutPage.imgPrimary,
        imgSecondary: (inpAboutImgSecondary && inpAboutImgSecondary.value.trim()) ? inpAboutImgSecondary.value.trim() : defaultAboutPage.imgSecondary,
        founderImg: (inpAboutFounderImg && inpAboutFounderImg.value.trim()) ? inpAboutFounderImg.value.trim() : defaultAboutPage.founderImg,
        trustNum: inpAboutTrustNum ? inpAboutTrustNum.value.trim() : defaultAboutPage.trustNum,
        trustLbl: inpAboutTrustLbl ? inpAboutTrustLbl.value.trim() : defaultAboutPage.trustLbl,
        founderName: inpAboutFounderName ? inpAboutFounderName.value.trim() : defaultAboutPage.founderName,
        founderTitle: inpAboutFounderTitle ? inpAboutFounderTitle.value.trim() : defaultAboutPage.founderTitle,
        perk1Title: inpAboutPerk1Title ? inpAboutPerk1Title.value.trim() : defaultAboutPage.perk1Title,
        perk1Desc: inpAboutPerk1Desc ? inpAboutPerk1Desc.value.trim() : defaultAboutPage.perk1Desc,
        perk2Title: inpAboutPerk2Title ? inpAboutPerk2Title.value.trim() : defaultAboutPage.perk2Title,
        perk2Desc: inpAboutPerk2Desc ? inpAboutPerk2Desc.value.trim() : defaultAboutPage.perk2Desc,
        perk3Title: inpAboutPerk3Title ? inpAboutPerk3Title.value.trim() : defaultAboutPage.perk3Title,
        perk3Desc: inpAboutPerk3Desc ? inpAboutPerk3Desc.value.trim() : defaultAboutPage.perk3Desc,
        btn1Text: inpAboutBtn1Text ? inpAboutBtn1Text.value.trim() : defaultAboutPage.btn1Text,
        btn2Text: inpAboutBtn2Text ? inpAboutBtn2Text.value.trim() : defaultAboutPage.btn2Text,
        phone: inpAboutPhoneText ? inpAboutPhoneText.value.trim() : defaultAboutPage.phone
      };

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ About Us Page saved! Changes are immediately live on about.html.');
    } catch (e) {
      console.error('Error saving about page data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetAboutPageDefaults() {
    if (confirm('Reset About Us Page back to original website defaults?')) {
      if (inpAboutHeroTitle) inpAboutHeroTitle.value = defaultAboutPage.heroTitle;
      if (inpAboutHeroSubtitle) inpAboutHeroSubtitle.value = defaultAboutPage.heroSubtitle;
      if (inpAboutSecEyebrow) inpAboutSecEyebrow.value = defaultAboutPage.eyebrow;
      if (inpAboutSecHeading) inpAboutSecHeading.value = defaultAboutPage.heading;
      if (inpAboutLeadText) inpAboutLeadText.value = defaultAboutPage.lead;
      if (inpAboutBodyText) inpAboutBodyText.value = defaultAboutPage.body;
      if (inpAboutImgTag1) inpAboutImgTag1.value = defaultAboutPage.imgTag1;
      if (inpAboutImgTag2) inpAboutImgTag2.value = defaultAboutPage.imgTag2;
      setStaticUploadInput('about_img_primary', defaultAboutPage.imgPrimary);
      setStaticUploadInput('about_img_secondary', defaultAboutPage.imgSecondary);
      setStaticUploadInput('about_founder_img', defaultAboutPage.founderImg);
      if (inpAboutTrustNum) inpAboutTrustNum.value = defaultAboutPage.trustNum;
      if (inpAboutTrustLbl) inpAboutTrustLbl.value = defaultAboutPage.trustLbl;
      if (inpAboutFounderName) inpAboutFounderName.value = defaultAboutPage.founderName;
      if (inpAboutFounderTitle) inpAboutFounderTitle.value = defaultAboutPage.founderTitle;
      if (inpAboutPerk1Title) inpAboutPerk1Title.value = defaultAboutPage.perk1Title;
      if (inpAboutPerk1Desc) inpAboutPerk1Desc.value = defaultAboutPage.perk1Desc;
      if (inpAboutPerk2Title) inpAboutPerk2Title.value = defaultAboutPage.perk2Title;
      if (inpAboutPerk2Desc) inpAboutPerk2Desc.value = defaultAboutPage.perk2Desc;
      if (inpAboutPerk3Title) inpAboutPerk3Title.value = defaultAboutPage.perk3Title;
      if (inpAboutPerk3Desc) inpAboutPerk3Desc.value = defaultAboutPage.perk3Desc;
      if (inpAboutBtn1Text) inpAboutBtn1Text.value = defaultAboutPage.btn1Text;
      if (inpAboutBtn2Text) inpAboutBtn2Text.value = defaultAboutPage.btn2Text;
      if (inpAboutPhoneText) inpAboutPhoneText.value = defaultAboutPage.phone;

      saveAboutPageData();
      showToast('↺ About Us Page reset to original website defaults.');
    }
  }

  const aboutPageForm = document.getElementById('aboutPageForm');
  if (aboutPageForm) aboutPageForm.addEventListener('submit', (e) => { e.preventDefault(); saveAboutPageData(); });
  const btnSaveAboutPageTop = document.getElementById('btnSaveAboutPageTop');
  if (btnSaveAboutPageTop) btnSaveAboutPageTop.addEventListener('click', () => {
    saveAboutPageData();
    if (typeof saveMissionVisionData === 'function') saveMissionVisionData();
    if (typeof saveTestingLabData === 'function') saveTestingLabData();
    if (typeof saveTeamData === 'function') saveTeamData('about');
    if (typeof saveAboutOfferData === 'function') saveAboutOfferData();
    showToast('✓ All 5 sections of About Us Page saved & synced to about.html!');
  });
  const btnResetAboutPage = document.getElementById('btnResetAboutPage');
  if (btnResetAboutPage) btnResetAboutPage.addEventListener('click', resetAboutPageDefaults);

  // ==========================================================================
  // PAGE 2, SECTION 2: MISSION & VISION (about.html)
  // ==========================================================================
  const defaultMissionVision = {
    bannerTagline: 'To provide Indian Consumers world class products at Indian Prices.',
    bannerHeading: 'KFS foundations were built to revolutionize the Indian Perimeter Security market by introducing world class products at affordable prices.',
    missionBadge: 'Our Core Mission',
    missionTitle: 'Mission',
    missionStatement: 'To provide best Perimeter Security Solutions to Indian consumers at affordable prices.',
    missionP1Title: 'Affordable Access:',
    missionP1Desc: 'Eliminating distributor markups with 100% factory-direct pricing for every farmer.',
    missionP2Title: 'Zero Hassle Turnkey:',
    missionP2Desc: 'End-to-end site measurement, material delivery, and professional installation.',
    missionP3Title: 'Reliable Durability:',
    missionP3Desc: 'High-tensile galvanized wire engineered specifically to withstand heavy livestock pressure.',
    visionBadge: 'Our Future Horizon',
    visionTitle: 'Vision',
    visionStatement: '5X Growth through entrepreneurial spirit better connect and passion for excellence.',
    visionP1Title: '5X Pan-India Scale:',
    visionP1Desc: 'Expanding perimeter infrastructure coverage across all 28 states and union territories.',
    visionP2Title: 'Deep Farmer Connect:',
    visionP2Desc: 'Building enduring customer relationships with dedicated field service support.',
    visionP3Title: 'Benchmarked Excellence:',
    visionP3Desc: 'Setting new industry standards in UTM tensile testing and accelerated corrosion resistance.'
  };

  const inpMvBannerTagline = document.getElementById('mv_banner_tagline');
  const inpMvBannerHeading = document.getElementById('mv_banner_heading');
  const inpMvMissionBadge = document.getElementById('mv_mission_badge');
  const inpMvMissionTitle = document.getElementById('mv_mission_title');
  const inpMvMissionStatement = document.getElementById('mv_mission_statement');
  const inpMvMissionP1Title = document.getElementById('mv_mission_p1_title');
  const inpMvMissionP1Desc = document.getElementById('mv_mission_p1_desc');
  const inpMvMissionP2Title = document.getElementById('mv_mission_p2_title');
  const inpMvMissionP2Desc = document.getElementById('mv_mission_p2_desc');
  const inpMvMissionP3Title = document.getElementById('mv_mission_p3_title');
  const inpMvMissionP3Desc = document.getElementById('mv_mission_p3_desc');
  const inpMvVisionBadge = document.getElementById('mv_vision_badge');
  const inpMvVisionTitle = document.getElementById('mv_vision_title');
  const inpMvVisionStatement = document.getElementById('mv_vision_statement');
  const inpMvVisionP1Title = document.getElementById('mv_vision_p1_title');
  const inpMvVisionP1Desc = document.getElementById('mv_vision_p1_desc');
  const inpMvVisionP2Title = document.getElementById('mv_vision_p2_title');
  const inpMvVisionP2Desc = document.getElementById('mv_vision_p2_desc');
  const inpMvVisionP3Title = document.getElementById('mv_vision_p3_title');
  const inpMvVisionP3Desc = document.getElementById('mv_vision_p3_desc');

  function loadMissionVisionData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let mv = { ...defaultMissionVision };
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.missionVision) {
          mv = { ...mv, ...parsed.missionVision };
        }
      }

      if (inpMvBannerTagline) inpMvBannerTagline.value = mv.bannerTagline || '';
      if (inpMvBannerHeading) inpMvBannerHeading.value = mv.bannerHeading || '';
      if (inpMvMissionBadge) inpMvMissionBadge.value = mv.missionBadge || '';
      if (inpMvMissionTitle) inpMvMissionTitle.value = mv.missionTitle || '';
      if (inpMvMissionStatement) inpMvMissionStatement.value = mv.missionStatement || '';
      if (inpMvMissionP1Title) inpMvMissionP1Title.value = mv.missionP1Title || '';
      if (inpMvMissionP1Desc) inpMvMissionP1Desc.value = mv.missionP1Desc || '';
      if (inpMvMissionP2Title) inpMvMissionP2Title.value = mv.missionP2Title || '';
      if (inpMvMissionP2Desc) inpMvMissionP2Desc.value = mv.missionP2Desc || '';
      if (inpMvMissionP3Title) inpMvMissionP3Title.value = mv.missionP3Title || '';
      if (inpMvMissionP3Desc) inpMvMissionP3Desc.value = mv.missionP3Desc || '';
      if (inpMvVisionBadge) inpMvVisionBadge.value = mv.visionBadge || '';
      if (inpMvVisionTitle) inpMvVisionTitle.value = mv.visionTitle || '';
      if (inpMvVisionStatement) inpMvVisionStatement.value = mv.visionStatement || '';
      if (inpMvVisionP1Title) inpMvVisionP1Title.value = mv.visionP1Title || '';
      if (inpMvVisionP1Desc) inpMvVisionP1Desc.value = mv.visionP1Desc || '';
      if (inpMvVisionP2Title) inpMvVisionP2Title.value = mv.visionP2Title || '';
      if (inpMvVisionP2Desc) inpMvVisionP2Desc.value = mv.visionP2Desc || '';
      if (inpMvVisionP3Title) inpMvVisionP3Title.value = mv.visionP3Title || '';
      if (inpMvVisionP3Desc) inpMvVisionP3Desc.value = mv.visionP3Desc || '';
    } catch (e) {
      console.error('Error loading mission & vision data:', e);
    }
  }

  function saveMissionVisionData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};

      siteData.missionVision = {
        bannerTagline: inpMvBannerTagline ? inpMvBannerTagline.value.trim() : defaultMissionVision.bannerTagline,
        bannerHeading: inpMvBannerHeading ? inpMvBannerHeading.value.trim() : defaultMissionVision.bannerHeading,
        missionBadge: inpMvMissionBadge ? inpMvMissionBadge.value.trim() : defaultMissionVision.missionBadge,
        missionTitle: inpMvMissionTitle ? inpMvMissionTitle.value.trim() : defaultMissionVision.missionTitle,
        missionStatement: inpMvMissionStatement ? inpMvMissionStatement.value.trim() : defaultMissionVision.missionStatement,
        missionP1Title: inpMvMissionP1Title ? inpMvMissionP1Title.value.trim() : defaultMissionVision.missionP1Title,
        missionP1Desc: inpMvMissionP1Desc ? inpMvMissionP1Desc.value.trim() : defaultMissionVision.missionP1Desc,
        missionP2Title: inpMvMissionP2Title ? inpMvMissionP2Title.value.trim() : defaultMissionVision.missionP2Title,
        missionP2Desc: inpMvMissionP2Desc ? inpMvMissionP2Desc.value.trim() : defaultMissionVision.missionP2Desc,
        missionP3Title: inpMvMissionP3Title ? inpMvMissionP3Title.value.trim() : defaultMissionVision.missionP3Title,
        missionP3Desc: inpMvMissionP3Desc ? inpMvMissionP3Desc.value.trim() : defaultMissionVision.missionP3Desc,
        visionBadge: inpMvVisionBadge ? inpMvVisionBadge.value.trim() : defaultMissionVision.visionBadge,
        visionTitle: inpMvVisionTitle ? inpMvVisionTitle.value.trim() : defaultMissionVision.visionTitle,
        visionStatement: inpMvVisionStatement ? inpMvVisionStatement.value.trim() : defaultMissionVision.visionStatement,
        visionP1Title: inpMvVisionP1Title ? inpMvVisionP1Title.value.trim() : defaultMissionVision.visionP1Title,
        visionP1Desc: inpMvVisionP1Desc ? inpMvVisionP1Desc.value.trim() : defaultMissionVision.visionP1Desc,
        visionP2Title: inpMvVisionP2Title ? inpMvVisionP2Title.value.trim() : defaultMissionVision.visionP2Title,
        visionP2Desc: inpMvVisionP2Desc ? inpMvVisionP2Desc.value.trim() : defaultMissionVision.visionP2Desc,
        visionP3Title: inpMvVisionP3Title ? inpMvVisionP3Title.value.trim() : defaultMissionVision.visionP3Title,
        visionP3Desc: inpMvVisionP3Desc ? inpMvVisionP3Desc.value.trim() : defaultMissionVision.visionP3Desc
      };

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ Mission & Vision saved! Changes are immediately live on about.html.');
    } catch (e) {
      console.error('Error saving mission & vision data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetMissionVisionDefaults() {
    if (confirm('Reset Mission & Vision back to original website defaults?')) {
      if (inpMvBannerTagline) inpMvBannerTagline.value = defaultMissionVision.bannerTagline;
      if (inpMvBannerHeading) inpMvBannerHeading.value = defaultMissionVision.bannerHeading;
      if (inpMvMissionBadge) inpMvMissionBadge.value = defaultMissionVision.missionBadge;
      if (inpMvMissionTitle) inpMvMissionTitle.value = defaultMissionVision.missionTitle;
      if (inpMvMissionStatement) inpMvMissionStatement.value = defaultMissionVision.missionStatement;
      if (inpMvMissionP1Title) inpMvMissionP1Title.value = defaultMissionVision.missionP1Title;
      if (inpMvMissionP1Desc) inpMvMissionP1Desc.value = defaultMissionVision.missionP1Desc;
      if (inpMvMissionP2Title) inpMvMissionP2Title.value = defaultMissionVision.missionP2Title;
      if (inpMvMissionP2Desc) inpMvMissionP2Desc.value = defaultMissionVision.missionP2Desc;
      if (inpMvMissionP3Title) inpMvMissionP3Title.value = defaultMissionVision.missionP3Title;
      if (inpMvMissionP3Desc) inpMvMissionP3Desc.value = defaultMissionVision.missionP3Desc;
      if (inpMvVisionBadge) inpMvVisionBadge.value = defaultMissionVision.visionBadge;
      if (inpMvVisionTitle) inpMvVisionTitle.value = defaultMissionVision.visionTitle;
      if (inpMvVisionStatement) inpMvVisionStatement.value = defaultMissionVision.visionStatement;
      if (inpMvVisionP1Title) inpMvVisionP1Title.value = defaultMissionVision.visionP1Title;
      if (inpMvVisionP1Desc) inpMvVisionP1Desc.value = defaultMissionVision.visionP1Desc;
      if (inpMvVisionP2Title) inpMvVisionP2Title.value = defaultMissionVision.visionP2Title;
      if (inpMvVisionP2Desc) inpMvVisionP2Desc.value = defaultMissionVision.visionP2Desc;
      if (inpMvVisionP3Title) inpMvVisionP3Title.value = defaultMissionVision.visionP3Title;
      if (inpMvVisionP3Desc) inpMvVisionP3Desc.value = defaultMissionVision.visionP3Desc;

      saveMissionVisionData();
      showToast('↺ Mission & Vision reset to original website defaults.');
    }
  }

  const mvForm = document.getElementById('mvEditorForm');
  if (mvForm) mvForm.addEventListener('submit', (e) => { e.preventDefault(); saveMissionVisionData(); });
  const btnSaveMvTop = document.getElementById('btnSaveMvTop');
  if (btnSaveMvTop) btnSaveMvTop.addEventListener('click', saveMissionVisionData);
  const btnResetMv = document.getElementById('btnResetMv');
  if (btnResetMv) btnResetMv.addEventListener('click', resetMissionVisionDefaults);

  // ==========================================================================
  // PAGE 2, SECTION 3: WORLD-CLASS TESTING LABORATORY (about.html)
  // ==========================================================================
  const defaultTestingLab = {
    badge: 'Engineering Trust. Testing Strength.',
    title: 'KFS World-Class <span class="kfs-text-forest">Testing Laboratory</span>',
    subtitle: 'Every coil of high-tensile wire, every galvanized post, and every security clamp undergoes rigorous metallurgical and tensile testing in our in-house lab before dispatch.',
    c1Tag: 'Lab Facility 01',
    c1Img: 'assets/images/lab/hardness-testing.jpg?v=2',
    c1Caption: 'Hardness Testing at KFS Lab',
    c1Name: 'Material Hardness Testing:',
    c1Measure: 'Structural integrity, structural density, and resistance to deformation.',
    c1Benefit: 'Ensures KFS posts, gates, and couplers do not bend, crack, or warp under heavy tension or physical pressure.',
    c1Cert: '✓ BIS Standard Verified',
    c2Tag: 'Lab Facility 02',
    c2Img: 'assets/images/lab/tensile-testing.jpg?v=2',
    c2Caption: 'Tensile Strenght Testing by UTM at KFS',
    c2Name: 'Tensile Strength Testing:',
    c2Measure: 'Ultimate load capacity, breaking points, and wire elasticity',
    c2Benefit: 'Ensures that our high-tensile wire absorbs impact from heavy cattle or intruders without sagging or snapping.',
    c2Cert: '✓ Heavy Cattle Impact Certified',
    c3Tag: 'Lab Facility 03',
    c3Img: 'assets/images/lab/salt-spray-testing.jpg?v=2',
    c3Caption: 'KFS : Salt Spray Testing Facility',
    c3Name: 'Accelerated Salt Spray Testing:',
    c3Measure: 'Long-term corrosion resistance, zinc-coating lifespan, and rust proofing.',
    c3Benefit: 'Replicates years of harsh monsoons, high coastal humidity, and farm chemical exposure to ensure decades of rust-free life.',
    c3Cert: '✓ Multi-Decade Anti-Rust Guarantee',
    guarantee: 'Every dispatch includes certified test reports for tensile yield strength and heavy zinc coating consistency.'
  };

  const inpLabBadge = document.getElementById('lab_badge');
  const inpLabTitle = document.getElementById('lab_title');
  const inpLabSubtitle = document.getElementById('lab_subtitle');
  const inpLabC1Tag = document.getElementById('lab_c1_tag');
  const inpLabC1Caption = document.getElementById('lab_c1_caption');
  const inpLabC1Name = document.getElementById('lab_c1_name');
  const inpLabC1Measure = document.getElementById('lab_c1_measure');
  const inpLabC1Benefit = document.getElementById('lab_c1_benefit');
  const inpLabC1Cert = document.getElementById('lab_c1_cert');
  const inpLabC2Tag = document.getElementById('lab_c2_tag');
  const inpLabC2Caption = document.getElementById('lab_c2_caption');
  const inpLabC2Name = document.getElementById('lab_c2_name');
  const inpLabC2Measure = document.getElementById('lab_c2_measure');
  const inpLabC2Benefit = document.getElementById('lab_c2_benefit');
  const inpLabC2Cert = document.getElementById('lab_c2_cert');
  const inpLabC3Tag = document.getElementById('lab_c3_tag');
  const inpLabC3Caption = document.getElementById('lab_c3_caption');
  const inpLabC3Name = document.getElementById('lab_c3_name');
  const inpLabC3Measure = document.getElementById('lab_c3_measure');
  const inpLabC3Benefit = document.getElementById('lab_c3_benefit');
  const inpLabC3Cert = document.getElementById('lab_c3_cert');
  const inpLabGuarantee = document.getElementById('lab_guarantee_text');
  const inpLabC1Img = document.getElementById('lab_c1_img');
  const inpLabC2Img = document.getElementById('lab_c2_img');
  const inpLabC3Img = document.getElementById('lab_c3_img');

  function loadTestingLabData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let lab = { ...defaultTestingLab };
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.testingLab) {
          lab = { ...lab, ...parsed.testingLab };
        }
      }

      if (inpLabBadge) inpLabBadge.value = lab.badge || '';
      if (inpLabTitle) inpLabTitle.value = lab.title || '';
      if (inpLabSubtitle) inpLabSubtitle.value = lab.subtitle || '';

      setStaticUploadInput('lab_c1_img', lab.c1Img || defaultTestingLab.c1Img);
      if (inpLabC1Tag) inpLabC1Tag.value = lab.c1Tag || '';
      if (inpLabC1Caption) inpLabC1Caption.value = lab.c1Caption || '';
      if (inpLabC1Name) inpLabC1Name.value = lab.c1Name || '';
      if (inpLabC1Measure) inpLabC1Measure.value = lab.c1Measure || '';
      if (inpLabC1Benefit) inpLabC1Benefit.value = lab.c1Benefit || '';
      if (inpLabC1Cert) inpLabC1Cert.value = lab.c1Cert || '';

      setStaticUploadInput('lab_c2_img', lab.c2Img || defaultTestingLab.c2Img);
      if (inpLabC2Tag) inpLabC2Tag.value = lab.c2Tag || '';
      if (inpLabC2Caption) inpLabC2Caption.value = lab.c2Caption || '';
      if (inpLabC2Name) inpLabC2Name.value = lab.c2Name || '';
      if (inpLabC2Measure) inpLabC2Measure.value = lab.c2Measure || '';
      if (inpLabC2Benefit) inpLabC2Benefit.value = lab.c2Benefit || '';
      if (inpLabC2Cert) inpLabC2Cert.value = lab.c2Cert || '';

      setStaticUploadInput('lab_c3_img', lab.c3Img || defaultTestingLab.c3Img);
      if (inpLabC3Tag) inpLabC3Tag.value = lab.c3Tag || '';
      if (inpLabC3Caption) inpLabC3Caption.value = lab.c3Caption || '';
      if (inpLabC3Name) inpLabC3Name.value = lab.c3Name || '';
      if (inpLabC3Measure) inpLabC3Measure.value = lab.c3Measure || '';
      if (inpLabC3Benefit) inpLabC3Benefit.value = lab.c3Benefit || '';
      if (inpLabC3Cert) inpLabC3Cert.value = lab.c3Cert || '';

      if (inpLabGuarantee) inpLabGuarantee.value = lab.guarantee || '';
    } catch (e) {
      console.error('Error loading testing lab data:', e);
    }
  }

  function saveTestingLabData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};

      siteData.testingLab = {
        badge: inpLabBadge ? inpLabBadge.value.trim() : defaultTestingLab.badge,
        title: inpLabTitle ? inpLabTitle.value.trim() : defaultTestingLab.title,
        subtitle: inpLabSubtitle ? inpLabSubtitle.value.trim() : defaultTestingLab.subtitle,
        c1Img: (inpLabC1Img && inpLabC1Img.value.trim()) ? inpLabC1Img.value.trim() : defaultTestingLab.c1Img,
        c1Tag: inpLabC1Tag ? inpLabC1Tag.value.trim() : defaultTestingLab.c1Tag,
        c1Caption: inpLabC1Caption ? inpLabC1Caption.value.trim() : defaultTestingLab.c1Caption,
        c1Name: inpLabC1Name ? inpLabC1Name.value.trim() : defaultTestingLab.c1Name,
        c1Measure: inpLabC1Measure ? inpLabC1Measure.value.trim() : defaultTestingLab.c1Measure,
        c1Benefit: inpLabC1Benefit ? inpLabC1Benefit.value.trim() : defaultTestingLab.c1Benefit,
        c1Cert: inpLabC1Cert ? inpLabC1Cert.value.trim() : defaultTestingLab.c1Cert,
        c2Img: (inpLabC2Img && inpLabC2Img.value.trim()) ? inpLabC2Img.value.trim() : defaultTestingLab.c2Img,
        c2Tag: inpLabC2Tag ? inpLabC2Tag.value.trim() : defaultTestingLab.c2Tag,
        c2Caption: inpLabC2Caption ? inpLabC2Caption.value.trim() : defaultTestingLab.c2Caption,
        c2Name: inpLabC2Name ? inpLabC2Name.value.trim() : defaultTestingLab.c2Name,
        c2Measure: inpLabC2Measure ? inpLabC2Measure.value.trim() : defaultTestingLab.c2Measure,
        c2Benefit: inpLabC2Benefit ? inpLabC2Benefit.value.trim() : defaultTestingLab.c2Benefit,
        c2Cert: inpLabC2Cert ? inpLabC2Cert.value.trim() : defaultTestingLab.c2Cert,
        c3Img: (inpLabC3Img && inpLabC3Img.value.trim()) ? inpLabC3Img.value.trim() : defaultTestingLab.c3Img,
        c3Tag: inpLabC3Tag ? inpLabC3Tag.value.trim() : defaultTestingLab.c3Tag,
        c3Caption: inpLabC3Caption ? inpLabC3Caption.value.trim() : defaultTestingLab.c3Caption,
        c3Name: inpLabC3Name ? inpLabC3Name.value.trim() : defaultTestingLab.c3Name,
        c3Measure: inpLabC3Measure ? inpLabC3Measure.value.trim() : defaultTestingLab.c3Measure,
        c3Benefit: inpLabC3Benefit ? inpLabC3Benefit.value.trim() : defaultTestingLab.c3Benefit,
        c3Cert: inpLabC3Cert ? inpLabC3Cert.value.trim() : defaultTestingLab.c3Cert,
        guarantee: inpLabGuarantee ? inpLabGuarantee.value.trim() : defaultTestingLab.guarantee
      };

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ Testing Laboratory saved! Changes are immediately live on about.html.');
    } catch (e) {
      console.error('Error saving testing lab data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetTestingLabDefaults() {
    if (confirm('Reset Testing Laboratory back to original website defaults?')) {
      if (inpLabBadge) inpLabBadge.value = defaultTestingLab.badge;
      if (inpLabTitle) inpLabTitle.value = defaultTestingLab.title;
      if (inpLabSubtitle) inpLabSubtitle.value = defaultTestingLab.subtitle;
      setStaticUploadInput('lab_c1_img', defaultTestingLab.c1Img);
      if (inpLabC1Tag) inpLabC1Tag.value = defaultTestingLab.c1Tag;
      if (inpLabC1Caption) inpLabC1Caption.value = defaultTestingLab.c1Caption;
      if (inpLabC1Name) inpLabC1Name.value = defaultTestingLab.c1Name;
      if (inpLabC1Measure) inpLabC1Measure.value = defaultTestingLab.c1Measure;
      if (inpLabC1Benefit) inpLabC1Benefit.value = defaultTestingLab.c1Benefit;
      if (inpLabC1Cert) inpLabC1Cert.value = defaultTestingLab.c1Cert;
      setStaticUploadInput('lab_c2_img', defaultTestingLab.c2Img);
      if (inpLabC2Tag) inpLabC2Tag.value = defaultTestingLab.c2Tag;
      if (inpLabC2Caption) inpLabC2Caption.value = defaultTestingLab.c2Caption;
      if (inpLabC2Name) inpLabC2Name.value = defaultTestingLab.c2Name;
      if (inpLabC2Measure) inpLabC2Measure.value = defaultTestingLab.c2Measure;
      if (inpLabC2Benefit) inpLabC2Benefit.value = defaultTestingLab.c2Benefit;
      if (inpLabC2Cert) inpLabC2Cert.value = defaultTestingLab.c2Cert;
      setStaticUploadInput('lab_c3_img', defaultTestingLab.c3Img);
      if (inpLabC3Tag) inpLabC3Tag.value = defaultTestingLab.c3Tag;
      if (inpLabC3Caption) inpLabC3Caption.value = defaultTestingLab.c3Caption;
      if (inpLabC3Name) inpLabC3Name.value = defaultTestingLab.c3Name;
      if (inpLabC3Measure) inpLabC3Measure.value = defaultTestingLab.c3Measure;
      if (inpLabC3Benefit) inpLabC3Benefit.value = defaultTestingLab.c3Benefit;
      if (inpLabC3Cert) inpLabC3Cert.value = defaultTestingLab.c3Cert;
      if (inpLabGuarantee) inpLabGuarantee.value = defaultTestingLab.guarantee;

      saveTestingLabData();
      showToast('↺ Testing Laboratory reset to original website defaults.');
    }
  }

  const labForm = document.getElementById('labEditorForm');
  if (labForm) labForm.addEventListener('submit', (e) => { e.preventDefault(); saveTestingLabData(); });
  const btnSaveLabTop = document.getElementById('btnSaveLabTop');
  if (btnSaveLabTop) btnSaveLabTop.addEventListener('click', saveTestingLabData);
  const btnResetLab = document.getElementById('btnResetLab');
  if (btnResetLab) btnResetLab.addEventListener('click', resetTestingLabDefaults);

  // ==========================================================================
  // ABOUT PAGE SECTION 5: PRODUCTS WE'RE OFFERING (DYNAMIC PRODUCT CARDS)
  // ==========================================================================
  const defaultAboutOfferHeader = {
    badge: 'What We Offer',
    title: 'Products <span class="kfs-text-forest">We\'re offering</span>',
    subtitle: 'Engineered boundary solutions designed for extreme perimeter protection, durability, and economical turnkey execution.'
  };

  const defaultAboutOfferCards = [
    {
      title: 'Welded Mesh',
      desc: 'Weld Mesh, also known as Mesh Fencing primarily used for farmhouses, industrial parks, solar power plants, and high-security borders.',
      spec: '3D V-Bend Ribs',
      linkText: 'View Details',
      linkUrl: 'products.html',
      iconType: 'mesh'
    },
    {
      title: 'Chain Link Fence',
      desc: 'A chain-link is a type of woven fence usually made from galvanized or LLDPE-coated steel wire, delivering durable boundary security.',
      spec: 'Galvanized & PVC',
      linkText: 'View Details',
      linkUrl: 'products.html',
      iconType: 'chainlink'
    },
    {
      title: 'Barbed Wire...',
      desc: 'Barbed wire, also known as barb wire, is constructed with sharp edges or points arranged at intervals along strands for maximum deterrence.',
      spec: '4-Point High-Tensile',
      linkText: 'View Details',
      linkUrl: 'products.html',
      iconType: 'barbed'
    },
    {
      title: 'Hybrid Fencing',
      desc: 'This is the technique where more than one fencing system is combined—such as concrete poles, chainlink, and top barbed wire tiers.',
      spec: 'Dual-Layer Protection',
      linkText: 'View Details',
      linkUrl: 'products.html',
      iconType: 'hybrid'
    }
  ];

  let currentAboutOfferCards = [];

  const inpAboutOfferBadge = document.getElementById('about_offer_badge');
  const inpAboutOfferTitle = document.getElementById('about_offer_title');
  const inpAboutOfferSubtitle = document.getElementById('about_offer_subtitle');
  const aboutOfferContainer = document.getElementById('aboutOfferCardsList');

  function renderAboutOfferCards() {
    if (!aboutOfferContainer) return;
    aboutOfferContainer.innerHTML = '';

    currentAboutOfferCards.forEach((card, index) => {
      const cardEl = document.createElement('div');
      cardEl.className = 'form-sub-card step-card-item offer-card-item';
      cardEl.dataset.index = index;

      const selectedIcon = card.iconType || 'mesh';

      cardEl.innerHTML = `
        <div class="step-card-header">
          <span class="step-badge-pill">Product #${String(index + 1).padStart(2, '0')}</span>
          <button type="button" class="btn-remove-member btn-remove-offer" data-index="${index}" title="Remove this product offer">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
            <span>Remove</span>
          </button>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Product Name / Title</label>
            <input type="text" class="form-input offer-title" value="${escapeHtml(card.title || '')}" placeholder="e.g. Welded Mesh" required>
          </div>
          <div class="form-group">
            <label class="form-label">Feature Badge / Spec Pill</label>
            <input type="text" class="form-input offer-spec" value="${escapeHtml(card.spec || '')}" placeholder="e.g. 3D V-Bend Ribs" required>
          </div>
        </div>
        <div class="form-grid-3" style="margin-top: 12px;">
          <div class="form-group">
            <label class="form-label">Link Button Text</label>
            <input type="text" class="form-input offer-link-text" value="${escapeHtml(card.linkText || 'View Details')}" placeholder="View Details" required>
          </div>
          <div class="form-group">
            <label class="form-label">Target Page URL</label>
            <input type="text" class="form-input offer-link-url" value="${escapeHtml(card.linkUrl || 'products.html')}" placeholder="products.html or quote.html" required>
          </div>
          <div class="form-group">
            <label class="form-label">Card Icon Style</label>
            <select class="form-input offer-icon-type">
              <option value="mesh" ${selectedIcon === 'mesh' ? 'selected' : ''}>Grid Mesh Icon</option>
              <option value="chainlink" ${selectedIcon === 'chainlink' ? 'selected' : ''}>Diamond Chainlink Icon</option>
              <option value="barbed" ${selectedIcon === 'barbed' ? 'selected' : ''}>Barbed Wire Icon</option>
              <option value="hybrid" ${selectedIcon === 'hybrid' ? 'selected' : ''}>Layered Hybrid Icon</option>
            </select>
          </div>
        </div>
        <div class="form-group" style="margin-top: 12px;">
          <label class="form-label">Product Description</label>
          <textarea class="form-textarea offer-desc" rows="3" placeholder="Brief technical summary and typical use-cases for this fencing product." required>${escapeHtml(card.desc || '')}</textarea>
        </div>
      `;

      aboutOfferContainer.appendChild(cardEl);
    });

    // Wire remove buttons
    const removeBtns = aboutOfferContainer.querySelectorAll('.btn-remove-offer');
    removeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index, 10);
        removeAboutOfferCard(idx);
      });
    });
  }

  function collectAboutOfferInputs() {
    if (!aboutOfferContainer) return;
    const cards = aboutOfferContainer.querySelectorAll('.offer-card-item');
    const updated = [];
    cards.forEach(card => {
      const titleInp = card.querySelector('.offer-title');
      const specInp = card.querySelector('.offer-spec');
      const linkTextInp = card.querySelector('.offer-link-text');
      const linkUrlInp = card.querySelector('.offer-link-url');
      const iconSelect = card.querySelector('.offer-icon-type');
      const descInp = card.querySelector('.offer-desc');

      updated.push({
        title: titleInp ? titleInp.value.trim() : '',
        spec: specInp ? specInp.value.trim() : '',
        linkText: linkTextInp ? linkTextInp.value.trim() : 'View Details',
        linkUrl: linkUrlInp ? linkUrlInp.value.trim() : 'products.html',
        iconType: iconSelect ? iconSelect.value : 'mesh',
        desc: descInp ? descInp.value.trim() : ''
      });
    });
    if (updated.length > 0) currentAboutOfferCards = updated;
  }

  function addAboutOfferCard() {
    collectAboutOfferInputs();
    currentAboutOfferCards.push({
      title: 'New Fencing Product',
      spec: 'Turnkey Solution',
      linkText: 'View Details',
      linkUrl: 'products.html',
      iconType: 'mesh',
      desc: 'High-durability perimeter security engineered for farmlands, commercial properties, and industrial boundaries across India.'
    });
    renderAboutOfferCards();
    showToast('+ New Product Offer added! Fill in the specifications and click Save.');

    if (aboutOfferContainer && aboutOfferContainer.lastElementChild) {
      aboutOfferContainer.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      const titleInput = aboutOfferContainer.lastElementChild.querySelector('.offer-title');
      if (titleInput) { titleInput.focus(); titleInput.select(); }
    }
  }

  function removeAboutOfferCard(index) {
    collectAboutOfferInputs();
    const title = currentAboutOfferCards[index]?.title || 'this product';
    if (confirm(`Remove "${title}" from Products We\'re Offering?`)) {
      currentAboutOfferCards.splice(index, 1);
      renderAboutOfferCards();
      showToast('✓ Product offer removed. Remember to click "Save Product Offers".');
    }
  }

  function loadAboutOfferData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let header = { ...defaultAboutOfferHeader };
      let cards = defaultAboutOfferCards.map(c => ({ ...c }));

      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          if (parsed.aboutOfferHeader) header = { ...header, ...parsed.aboutOfferHeader };
          if (Array.isArray(parsed.aboutOfferCards) && parsed.aboutOfferCards.length > 0) {
            cards = parsed.aboutOfferCards.map(c => ({ ...c }));
          }
        }
      }

      if (inpAboutOfferBadge) inpAboutOfferBadge.value = header.badge || '';
      if (inpAboutOfferTitle) inpAboutOfferTitle.value = header.title || '';
      if (inpAboutOfferSubtitle) inpAboutOfferSubtitle.value = header.subtitle || '';

      currentAboutOfferCards = cards;
      renderAboutOfferCards();
    } catch (e) {
      console.error('Error loading about offer data:', e);
    }
  }

  function saveAboutOfferData() {
    try {
      collectAboutOfferInputs();
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};

      siteData.aboutOfferHeader = {
        badge: inpAboutOfferBadge ? inpAboutOfferBadge.value.trim() : defaultAboutOfferHeader.badge,
        title: inpAboutOfferTitle ? inpAboutOfferTitle.value.trim() : defaultAboutOfferHeader.title,
        subtitle: inpAboutOfferSubtitle ? inpAboutOfferSubtitle.value.trim() : defaultAboutOfferHeader.subtitle
      };

      siteData.aboutOfferCards = currentAboutOfferCards;

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast(`✓ ${currentAboutOfferCards.length} Product Offers saved! Changes are immediately live on about.html.`);
    } catch (e) {
      console.error('Error saving about offer data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetAboutOfferDefaults() {
    if (confirm('Reset Section 5 (Products We\'re Offering) back to original website defaults?')) {
      if (inpAboutOfferBadge) inpAboutOfferBadge.value = defaultAboutOfferHeader.badge;
      if (inpAboutOfferTitle) inpAboutOfferTitle.value = defaultAboutOfferHeader.title;
      if (inpAboutOfferSubtitle) inpAboutOfferSubtitle.value = defaultAboutOfferHeader.subtitle;

      currentAboutOfferCards = defaultAboutOfferCards.map(c => ({ ...c }));
      renderAboutOfferCards();
      saveAboutOfferData();
      showToast('↺ Section 5 reset to original website defaults.');
    }
  }

  const offerForm = document.getElementById('aboutOfferEditorForm');
  if (offerForm) offerForm.addEventListener('submit', (e) => { e.preventDefault(); saveAboutOfferData(); });
  const btnSaveAboutOfferTop = document.getElementById('btnSaveAboutOfferTop');
  if (btnSaveAboutOfferTop) btnSaveAboutOfferTop.addEventListener('click', saveAboutOfferData);
  const btnResetAboutOffer = document.getElementById('btnResetAboutOffer');
  if (btnResetAboutOffer) btnResetAboutOffer.addEventListener('click', resetAboutOfferDefaults);

  const btnAboutAddNewOffer = document.getElementById('btnAboutAddNewOffer');
  if (btnAboutAddNewOffer) btnAboutAddNewOffer.addEventListener('click', addAboutOfferCard);
  const btnAboutAddNewOfferTop = document.getElementById('btnAboutAddNewOfferTop');
  if (btnAboutAddNewOfferTop) btnAboutAddNewOfferTop.addEventListener('click', addAboutOfferCard);
  const btnAboutAddNewOfferBottom = document.getElementById('btnAboutAddNewOfferBottom');
  if (btnAboutAddNewOfferBottom) btnAboutAddNewOfferBottom.addEventListener('click', addAboutOfferCard);

  // ==========================================================================
  // PAGE 3: PRODUCTS PAGE (products.html) - ALL 4 SECTIONS
  // ==========================================================================
  const defaultProductsPageHero = {
    heroTitle: 'KFS Fencing Solutions & Perimeter Products',
    heroSubtitle: 'High-tensile hot-dip galvanized steel, zero-sag mechanical tensioning, and Pan-India turnkey boundary installation for farms, solar parks, farmhouses, and industrial campuses.',
    catBadge: 'ENGINEERED PERIMETER PROTECTION',
    catTitle: 'Products <span class="kfs-text-gradient">KFS Offers</span>',
    catDesc: 'Direct factory manufacturing with laboratory-certified zinc coatings, multi-decade corrosion immunity, and complete turnkey erection services across India.'
  };

  const defaultProductsCatalog = [
    {
      tag: '3D Rigid Panel',
      pill: 'EstateShield™',
      img: 'assets/images/about/weld-mesh-kfs.jpg?v=3',
      catLabel: 'Farmhouse & Industrial',
      categories: ['mesh', 'solar', 'farm'],
      title: 'KFS EstateShield™ 3D Welded Security Mesh',
      desc: 'Architectural boundary panels with longitudinal V-bends delivering high lateral rigidity and anti-climb security. Half the cost of brick walls with 20+ years rust immunity.',
      specs: [
        { lbl: 'Wire Gauge:', val: '4.0mm – 5.0mm High Tensile' },
        { lbl: 'Mesh Aperture:', val: '50 × 200 mm with 3D V-Ribs' },
        { lbl: 'Coating:', val: '275 GSM Hot-Dip Galv + Polyester' },
        { lbl: 'Height Options:', val: '4ft, 5ft, 6ft, 7ft, 8ft, 10ft' }
      ],
      quoteUrl: 'quote.html?product=estateshield'
    },
    {
      tag: 'Turnkey Flagship',
      pill: 'Closed Frame',
      img: 'assets/images/about/y-pole-boundary.jpg',
      catLabel: 'Agricultural Boundary',
      categories: ['farm', 'solar'],
      title: 'Closed Frame 9-Foot High Boundary Fence',
      desc: 'All-in-one boundary system with heavy welded structural frame, zero-sag galvanized chainlink infill, and top anti-intrusion strands. Full turnkey civil foundation & erection included.',
      specs: [
        { lbl: 'Enclosure Height:', val: '9 Feet Full Perimeter Security' },
        { lbl: 'Structural Frame:', val: 'Reinforced Concrete / Box Section' },
        { lbl: 'Infill Fabric:', val: 'Hot-Dip Galv Heavy Chainlink' },
        { lbl: 'Top Protection:', val: '3 Strands High-Tensile Barbed Wire' }
      ],
      quoteUrl: 'quote.html?product=closed-frame-9ft'
    },
    {
      tag: 'MNRE Compliant',
      pill: 'Solar Utility',
      img: 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=700&q=80',
      catLabel: 'Solar & Renewable',
      categories: ['solar'],
      title: 'Solar Power Plant Hybrid Security Fence',
      desc: 'Engineered specifically for utility-scale solar parks, substations, and wind farms. Prevents cattle and unauthorized human intrusion while withstanding heavy winds and open terrain.',
      specs: [
        { lbl: 'Standards:', val: 'MNRE & DISCOM Guidelines' },
        { lbl: 'Posts:', val: 'Pre-Stressed Concrete (PCC) Poles' },
        { lbl: 'Mesh:', val: '10-Gauge High-Zinc Chainlink Fabric' },
        { lbl: 'Top Guard:', val: 'Y-Arm with 3 Barbed Wire Lines' }
      ],
      quoteUrl: 'quote.html?product=solar-hybrid'
    },
    {
      tag: 'Anti-Climb Crank',
      pill: 'L-Shape Fence',
      img: 'assets/images/about-fencing.jpg',
      catLabel: 'Intrusion Prevention',
      categories: ['farm', 'solar'],
      title: '10-Foot L-Shape Boundary Fence',
      desc: 'Features an angled 45-degree cranked overhang arm carrying razor concertina coil or 3-tier barbed wire strands, making unauthorized ladder climbing and trespassing physically impossible.',
      specs: [
        { lbl: 'Total Height:', val: '10ft (8ft Vertical + 2ft Cranked)' },
        { lbl: 'Post Profile:', val: 'Reinforced L-Cranked Concrete' },
        { lbl: 'Overhang Guard:', val: 'Razor Concertina / 3-Tier Barbed' },
        { lbl: 'Fastening:', val: 'Stainless Steel Tensioning Wire' }
      ],
      quoteUrl: 'quote.html?product=l-shape-10ft'
    },
    {
      tag: 'Polymer Coated',
      pill: 'Zero Rusting',
      img: 'https://images.unsplash.com/photo-1692647674670-8f5403faab6e?auto=format&fit=crop&w=700&q=80',
      catLabel: 'Extreme Climate Proof',
      categories: ['mesh', 'farm'],
      title: 'PVC Coated Weatherproof Chainlink Fence',
      desc: 'Hot-dip galvanized steel wire core extruded with a virgin LLDPE / PVC polymer jacket. Ideal for regions with saline groundwater, heavy monsoons, and agricultural fertilizer contact.',
      specs: [
        { lbl: 'Core Wire:', val: 'High-Tensile Galvanized Steel' },
        { lbl: 'Jacket:', val: 'Virgin UV-Stabilized Green PVC' },
        { lbl: 'Mesh Aperture:', val: '50 × 50mm to 75 × 75mm Diamonds' },
        { lbl: 'Durability:', val: '15 - 20 Years Rust-Free Lifespan' }
      ],
      quoteUrl: 'quote.html?product=pvc-chainlink'
    },
    {
      tag: 'Heavy Impact',
      pill: '4-Point Barb',
      img: 'https://images.unsplash.com/photo-1543455088-0bb678c9dcd7?auto=format&fit=crop&w=700&q=80',
      catLabel: 'Boundary Demarcation',
      categories: ['mesh', 'farm'],
      title: 'High-Tensile 4-Point Barbed Wire & Razor Coil',
      desc: 'Continuous double-twisted high-tensile wire with sharp 4-point barbs arranged at uniform intervals. Absorbs violent cattle and wild boar impacts without stretching, sagging, or snapping.',
      specs: [
        { lbl: 'Wire Standard:', val: '12×12 or 12×14 SWG High Tensile' },
        { lbl: 'Zinc Coating:', val: '240+ GSM Heavy Hot-Dip Galv' },
        { lbl: 'Barb Pitch:', val: '75mm – 100mm (3–4 Inch) Uniform' },
        { lbl: 'Breaking Load:', val: 'Exceeds 450 kgf Breaking Strength' }
      ],
      quoteUrl: 'quote.html?product=barbed-wire'
    },
    {
      tag: 'Anti-Sag Hinges',
      pill: 'Tractor Access',
      img: 'https://images.unsplash.com/photo-1567278678253-aa086bdd5419?auto=format&fit=crop&w=700&q=80',
      catLabel: 'Gates & Entryways',
      categories: ['gates'],
      title: 'Fabricated Farm & Industrial Swing Gates',
      desc: 'Engineered steel frame swing gates built for heavy passage of tractors, harvesters, and commercial cargo trucks. Fitted with anti-sag ball bearing hinges and heavy lock receptacles.',
      specs: [
        { lbl: 'Framework:', val: 'Heavy Steel Box Pipe (SHS / RHS)' },
        { lbl: 'Protection:', val: 'Red Oxide Zinc Primer + Dual Enamel' },
        { lbl: 'Width Range:', val: '10ft to 24ft Double Leaf Spans' },
        { lbl: 'Locking:', val: 'Deep Ground Drop Bolts & Padlock Latch' }
      ],
      quoteUrl: 'quote.html?product=swing-gates'
    },
    {
      tag: 'Trackless Glide',
      pill: 'Cantilever Gate',
      img: 'https://images.unsplash.com/photo-1674064030307-17089301fa6f?auto=format&fit=crop&w=700&q=80',
      catLabel: 'Industrial Automation',
      categories: ['gates', 'solar'],
      title: 'Trackless Cantilever Sliding Security Gates',
      desc: 'Suspended sliding gate with no bottom ground track, making it immune to mud, gravel, and unpaved farmland roads. Compatible with automated heavy-duty electric gate motors.',
      specs: [
        { lbl: 'Drive System:', val: 'Counter-Balanced Roller Carriage' },
        { lbl: 'Clear Span:', val: 'Up to 30 Feet Clear Opening' },
        { lbl: 'Maintenance:', val: 'Zero Track Cleaning or Mud Jams' },
        { lbl: 'Automation:', val: 'Compatible with Remote Motors' }
      ],
      quoteUrl: 'quote.html?product=cantilever-gates'
    },
    {
      tag: 'Safe Energizer',
      pill: 'Crop Guard',
      img: 'https://images.unsplash.com/photo-1561114073-e034c2f14db9?auto=format&fit=crop&w=700&q=80',
      catLabel: 'Active Crop Protection',
      categories: ['gates', 'farm'],
      title: 'Solar Powered Electric Energizer Fence',
      desc: 'Delivers brief, safe 8,000V–10,000V micro-pulse shocks that deter wild boars, nilgai, and crop-damaging wildlife without injury. Operates 24/7 on dedicated solar PV and battery.',
      specs: [
        { lbl: 'Energizer Pulse:', val: '8,000V – 10,000V Micro-Pulse' },
        { lbl: 'Animal Safety:', val: 'Safe & Non-Lethal (BIS Approved)' },
        { lbl: 'Power:', val: 'Solar PV Module + 12V Battery' },
        { lbl: 'Alarm Siren:', val: 'Integrated Cut-Wire Siren Alert' }
      ],
      quoteUrl: 'quote.html?product=electric-fence'
    }
  ];

  const defaultProductsStandards = {
    badge: 'KFS Engineering Quality Guarantee',
    title: 'Why KFS Perimeter Products Outlast Alternatives',
    desc: 'Every batch of wire and mesh manufactured in our Haryana factory undergoes rigorous in-house laboratory testing before dispatch.',
    p1Title: '240+ GSM Heavy Zinc',
    p1Desc: 'Tested via accelerated salt spray chamber to ensure rust resistance under continuous monsoon humidity and farm chemical spray.',
    p2Title: 'High-Tensile Core Steel',
    p2Desc: 'UTM tested for high breaking strength so wire boundaries absorb heavy cattle impacts without snapping or stretching out of shape.',
    p3Title: 'Zero-Sag Tensioning',
    p3Desc: 'Reinforced concrete posts and specialized tension couplers ensure tight, unbendable alignment for decades without manual re-tightening.',
    p4Title: 'Pan-India Turnkey',
    p4Desc: 'From initial boundary survey and foundation digging to final mesh erection, our trained civil squads deliver complete turnkey projects.'
  };

  const defaultProductsCta = {
    badge: 'Direct Factory Customization',
    title: 'Need Custom Height, Mesh Aperture, or Turnkey Erection?',
    desc: 'We fabricate custom fencing panels, double-leaf swing gates, and turnkey hybrid perimeters to meet your property’s exact slope, soil type, and budget requirements.',
    btn1Text: 'Calculate Instant Cost',
    btn1Link: 'quote.html',
    btn2Text: 'Talk to Engineer (+91 99968 25393)',
    btn2Link: 'tel:+919996825393'
  };

  let currentProductsCatalog = [];

  // Section 1 Inputs
  const inpProdPageHeroTitle = document.getElementById('prod_page_hero_title');
  const inpProdPageHeroSubtitle = document.getElementById('prod_page_hero_subtitle');
  const inpProdPageCatBadge = document.getElementById('prod_page_cat_badge');
  const inpProdPageCatTitle = document.getElementById('prod_page_cat_title');
  const inpProdPageCatDesc = document.getElementById('prod_page_cat_desc');

  // Section 2 Container
  const prodCatalogContainer = document.getElementById('prodCatalogCardsList');

  // Section 3 Inputs
  const inpProdStdBadge = document.getElementById('prod_std_badge');
  const inpProdStdTitle = document.getElementById('prod_std_title');
  const inpProdStdDesc = document.getElementById('prod_std_desc');
  const inpProdStd1Title = document.getElementById('prod_std_1_title');
  const inpProdStd1Desc = document.getElementById('prod_std_1_desc');
  const inpProdStd2Title = document.getElementById('prod_std_2_title');
  const inpProdStd2Desc = document.getElementById('prod_std_2_desc');
  const inpProdStd3Title = document.getElementById('prod_std_3_title');
  const inpProdStd3Desc = document.getElementById('prod_std_3_desc');
  const inpProdStd4Title = document.getElementById('prod_std_4_title');
  const inpProdStd4Desc = document.getElementById('prod_std_4_desc');

  // Section 4 Inputs
  const inpProdCustomBadge = document.getElementById('prod_custom_badge');
  const inpProdCustomTitle = document.getElementById('prod_custom_title');
  const inpProdCustomDesc = document.getElementById('prod_custom_desc');
  const inpProdCustomBtn1Text = document.getElementById('prod_custom_btn1_text');
  const inpProdCustomBtn1Link = document.getElementById('prod_custom_btn1_link');
  const inpProdCustomBtn2Text = document.getElementById('prod_custom_btn2_text');
  const inpProdCustomBtn2Link = document.getElementById('prod_custom_btn2_link');

  function loadProdPageHeroData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let hero = { ...defaultProductsPageHero };
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.productsPageHero) hero = { ...hero, ...parsed.productsPageHero };
      }
      if (inpProdPageHeroTitle) inpProdPageHeroTitle.value = hero.heroTitle || '';
      if (inpProdPageHeroSubtitle) inpProdPageHeroSubtitle.value = hero.heroSubtitle || '';
      if (inpProdPageCatBadge) inpProdPageCatBadge.value = hero.catBadge || '';
      if (inpProdPageCatTitle) inpProdPageCatTitle.value = hero.catTitle || '';
      if (inpProdPageCatDesc) inpProdPageCatDesc.value = hero.catDesc || '';
    } catch (e) {
      console.error('Error loading products page hero:', e);
    }
  }

  function saveProdPageHeroData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};
      siteData.productsPageHero = {
        heroTitle: inpProdPageHeroTitle ? inpProdPageHeroTitle.value.trim() : defaultProductsPageHero.heroTitle,
        heroSubtitle: inpProdPageHeroSubtitle ? inpProdPageHeroSubtitle.value.trim() : defaultProductsPageHero.heroSubtitle,
        catBadge: inpProdPageCatBadge ? inpProdPageCatBadge.value.trim() : defaultProductsPageHero.catBadge,
        catTitle: inpProdPageCatTitle ? inpProdPageCatTitle.value.trim() : defaultProductsPageHero.catTitle,
        catDesc: inpProdPageCatDesc ? inpProdPageCatDesc.value.trim() : defaultProductsPageHero.catDesc
      };
      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ Products Hero & Header saved! Live on products.html.');
    } catch (e) {
      console.error('Error saving products page hero:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetProdPageHeroDefaults() {
    if (confirm('Reset Products Page Hero & Header back to defaults?')) {
      if (inpProdPageHeroTitle) inpProdPageHeroTitle.value = defaultProductsPageHero.heroTitle;
      if (inpProdPageHeroSubtitle) inpProdPageHeroSubtitle.value = defaultProductsPageHero.heroSubtitle;
      if (inpProdPageCatBadge) inpProdPageCatBadge.value = defaultProductsPageHero.catBadge;
      if (inpProdPageCatTitle) inpProdPageCatTitle.value = defaultProductsPageHero.catTitle;
      if (inpProdPageCatDesc) inpProdPageCatDesc.value = defaultProductsPageHero.catDesc;
      saveProdPageHeroData();
      showToast('↺ Products Page Hero & Header reset to defaults.');
    }
  }

  function renderProdCatalogCards() {
    if (!prodCatalogContainer) return;
    prodCatalogContainer.innerHTML = '';

    currentProductsCatalog.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'form-sub-card step-card-item prodcat-card-item';
      card.dataset.index = index;

      const cats = Array.isArray(item.categories) ? item.categories : ['farm'];
      const specs = Array.isArray(item.specs) ? item.specs : [
        { lbl: 'Specification 1:', val: '' },
        { lbl: 'Specification 2:', val: '' },
        { lbl: 'Specification 3:', val: '' },
        { lbl: 'Specification 4:', val: '' }
      ];
      while (specs.length < 4) specs.push({ lbl: `Spec ${specs.length + 1}:`, val: '' });

      const imgSrc = item.img || 'assets/images/about/weld-mesh-kfs.jpg?v=3';
      const defaultRef = (defaultProductsCatalog[index] && defaultProductsCatalog[index].img) || 'assets/images/about/weld-mesh-kfs.jpg?v=3';
      const isUploaded = imgSrc.startsWith('data:image');
      const imgStatus = isUploaded ? '✓ Custom uploaded product photo' : `Default: ${imgSrc.split('/').pop().split('?')[0]}`;
      const fileId = `prodcat_upload_${index}`;

      card.innerHTML = `
        <div class="step-card-header">
          <span class="step-badge-pill">Product #${String(index + 1).padStart(2, '0')}</span>
          <button type="button" class="btn-remove-member btn-remove-prodcat" data-index="${index}" title="Remove this product">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
            <span>Remove</span>
          </button>
        </div>

        <div class="form-group">
          <label class="form-label">Product Showcase Photo</label>
          <div class="image-upload-box">
            <img src="${escapeHtml(imgSrc)}" alt="Product preview" class="image-upload-preview prodcat-img-preview" onerror="this.src='assets/images/about/weld-mesh-kfs.jpg?v=3'">
            <div class="image-upload-meta">
              <input type="hidden" class="prodcat-img" value="${escapeHtml(imgSrc)}" data-default-src="${escapeHtml(defaultRef)}">
              <input type="file" id="${fileId}" class="image-file-input-hidden prodcat-img-file" accept="image/*">
              <div class="image-upload-actions">
                <label for="${fileId}" class="btn-upload-photo">📁 Upload Image</label>
                <button type="button" class="btn-reset-photo prodcat-img-reset">Reset Default</button>
              </div>
              <span class="image-upload-status prodcat-img-status">${escapeHtml(imgStatus)}</span>
            </div>
          </div>
        </div>

        <div class="form-grid-2" style="margin-top: 10px;">
          <div class="form-group">
            <label class="form-label">Product Full Title</label>
            <input type="text" class="form-input prodcat-title" value="${escapeHtml(item.title || '')}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Category Sub-Label</label>
            <input type="text" class="form-input prodcat-catlabel" value="${escapeHtml(item.catLabel || '')}" placeholder="e.g. Agricultural Boundary" required>
          </div>
        </div>

        <div class="form-grid-3" style="margin-top: 10px;">
          <div class="form-group">
            <label class="form-label">Top-Left Tag</label>
            <input type="text" class="form-input prodcat-tag" value="${escapeHtml(item.tag || '')}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Top-Right Badge Pill</label>
            <input type="text" class="form-input prodcat-pill" value="${escapeHtml(item.pill || '')}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Quote Button URL</label>
            <input type="text" class="form-input prodcat-quoteurl" value="${escapeHtml(item.quoteUrl || 'quote.html')}" required>
          </div>
        </div>

        <div class="form-group" style="margin-top: 10px;">
          <label class="form-label">Filter Tabs Membership</label>
          <div class="cat-checkbox-group">
            <label class="cat-checkbox-pill"><input type="checkbox" class="prodcat-filter-cb" value="farm" ${cats.includes('farm') ? 'checked' : ''}> 🌾 Farm &amp; Agriculture</label>
            <label class="cat-checkbox-pill"><input type="checkbox" class="prodcat-filter-cb" value="solar" ${cats.includes('solar') ? 'checked' : ''}> ☀️ Solar &amp; Commercial</label>
            <label class="cat-checkbox-pill"><input type="checkbox" class="prodcat-filter-cb" value="mesh" ${cats.includes('mesh') ? 'checked' : ''}> 🛡️ 3D Weld Mesh &amp; Wire</label>
            <label class="cat-checkbox-pill"><input type="checkbox" class="prodcat-filter-cb" value="gates" ${cats.includes('gates') ? 'checked' : ''}> 🚪 Heavy Gates &amp; Systems</label>
          </div>
        </div>

        <div class="form-group" style="margin-top: 10px;">
          <label class="form-label">Product Description</label>
          <textarea class="form-textarea prodcat-desc" rows="2" required>${escapeHtml(item.desc || '')}</textarea>
        </div>

        <div class="form-group" style="margin-top: 10px;">
          <label class="form-label">Technical Specifications (4 Rows)</label>
          <div class="spec-pair-row">
            <input type="text" class="form-input prodcat-s1-lbl" value="${escapeHtml(specs[0].lbl || '')}" placeholder="Spec 1 Label">
            <input type="text" class="form-input prodcat-s1-val" value="${escapeHtml(specs[0].val || '')}" placeholder="Spec 1 Value">
          </div>
          <div class="spec-pair-row">
            <input type="text" class="form-input prodcat-s2-lbl" value="${escapeHtml(specs[1].lbl || '')}" placeholder="Spec 2 Label">
            <input type="text" class="form-input prodcat-s2-val" value="${escapeHtml(specs[1].val || '')}" placeholder="Spec 2 Value">
          </div>
          <div class="spec-pair-row">
            <input type="text" class="form-input prodcat-s3-lbl" value="${escapeHtml(specs[2].lbl || '')}" placeholder="Spec 3 Label">
            <input type="text" class="form-input prodcat-s3-val" value="${escapeHtml(specs[2].val || '')}" placeholder="Spec 3 Value">
          </div>
          <div class="spec-pair-row" style="margin-bottom: 0;">
            <input type="text" class="form-input prodcat-s4-lbl" value="${escapeHtml(specs[3].lbl || '')}" placeholder="Spec 4 Label">
            <input type="text" class="form-input prodcat-s4-val" value="${escapeHtml(specs[3].val || '')}" placeholder="Spec 4 Value">
          </div>
        </div>
      `;

      const imgInp = card.querySelector('.prodcat-img');
      const imgPrev = card.querySelector('.prodcat-img-preview');
      const fileInp = card.querySelector('.prodcat-img-file');
      const resetBtn = card.querySelector('.prodcat-img-reset');
      const statusEl = card.querySelector('.prodcat-img-status');

      if (fileInp && imgInp && imgPrev) {
        fileInp.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          compressAndReadImageFile(file, (dataUrl) => {
            imgInp.value = dataUrl;
            imgPrev.src = dataUrl;
            if (statusEl) statusEl.textContent = `✓ Uploaded: ${file.name}`;
            showToast(`✓ Photo uploaded for "${item.title || 'Product'}"! Click Save Product Catalog.`);
          });
        });
      }

      if (resetBtn && imgInp && imgPrev) {
        resetBtn.addEventListener('click', () => {
          const def = imgInp.getAttribute('data-default-src') || 'assets/images/about/weld-mesh-kfs.jpg?v=3';
          imgInp.value = def;
          imgPrev.src = def;
          if (fileInp) fileInp.value = '';
          if (statusEl) statusEl.textContent = `Default: ${def.split('/').pop().split('?')[0]}`;
          showToast('↺ Product photo restored to default. Click Save Product Catalog.');
        });
      }

      prodCatalogContainer.appendChild(card);
    });

    prodCatalogContainer.querySelectorAll('.btn-remove-prodcat').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index, 10);
        removeProdCatalogCard(idx);
      });
    });
  }

  function collectProdCatalogInputs() {
    if (!prodCatalogContainer) return;
    const cards = prodCatalogContainer.querySelectorAll('.prodcat-card-item');
    if (cards.length === 0) return;

    const updated = [];
    cards.forEach(card => {
      const checkedCats = [];
      card.querySelectorAll('.prodcat-filter-cb:checked').forEach(cb => checkedCats.push(cb.value));

      updated.push({
        img: (card.querySelector('.prodcat-img') && card.querySelector('.prodcat-img').value.trim()) || 'assets/images/about/weld-mesh-kfs.jpg?v=3',
        title: card.querySelector('.prodcat-title') ? card.querySelector('.prodcat-title').value.trim() : '',
        catLabel: card.querySelector('.prodcat-catlabel') ? card.querySelector('.prodcat-catlabel').value.trim() : '',
        tag: card.querySelector('.prodcat-tag') ? card.querySelector('.prodcat-tag').value.trim() : '',
        pill: card.querySelector('.prodcat-pill') ? card.querySelector('.prodcat-pill').value.trim() : '',
        quoteUrl: card.querySelector('.prodcat-quoteurl') ? card.querySelector('.prodcat-quoteurl').value.trim() : 'quote.html',
        categories: checkedCats.length > 0 ? checkedCats : ['farm'],
        desc: card.querySelector('.prodcat-desc') ? card.querySelector('.prodcat-desc').value.trim() : '',
        specs: [
          {
            lbl: card.querySelector('.prodcat-s1-lbl') ? card.querySelector('.prodcat-s1-lbl').value.trim() : '',
            val: card.querySelector('.prodcat-s1-val') ? card.querySelector('.prodcat-s1-val').value.trim() : ''
          },
          {
            lbl: card.querySelector('.prodcat-s2-lbl') ? card.querySelector('.prodcat-s2-lbl').value.trim() : '',
            val: card.querySelector('.prodcat-s2-val') ? card.querySelector('.prodcat-s2-val').value.trim() : ''
          },
          {
            lbl: card.querySelector('.prodcat-s3-lbl') ? card.querySelector('.prodcat-s3-lbl').value.trim() : '',
            val: card.querySelector('.prodcat-s3-val') ? card.querySelector('.prodcat-s3-val').value.trim() : ''
          },
          {
            lbl: card.querySelector('.prodcat-s4-lbl') ? card.querySelector('.prodcat-s4-lbl').value.trim() : '',
            val: card.querySelector('.prodcat-s4-val') ? card.querySelector('.prodcat-s4-val').value.trim() : ''
          }
        ]
      });
    });

    currentProductsCatalog = updated;
  }

  function addProdCatalogCard() {
    collectProdCatalogInputs();
    currentProductsCatalog.push({
      tag: 'Turnkey Solution',
      pill: 'New KFS Fence',
      img: 'assets/images/about/weld-mesh-kfs.jpg?v=3',
      catLabel: 'Perimeter Fencing',
      categories: ['farm', 'mesh'],
      title: 'New KFS Perimeter Fencing System',
      desc: 'Heavy-duty galvanized boundary protection engineered for long-term farmland, industrial, and solar security across India.',
      specs: [
        { lbl: 'Wire Standard:', val: 'High-Tensile Hot-Dip Galv' },
        { lbl: 'Coating:', val: '240+ GSM Zinc Protection' },
        { lbl: 'Height Options:', val: '5ft, 6ft, 8ft, 10ft' },
        { lbl: 'Installation:', val: 'Pan-India Turnkey Civil Erection' }
      ],
      quoteUrl: 'quote.html'
    });
    renderProdCatalogCards();
    showToast('+ New Product added! Upload an image and fill details, then click Save.');

    if (prodCatalogContainer && prodCatalogContainer.lastElementChild) {
      prodCatalogContainer.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      const titleInput = prodCatalogContainer.lastElementChild.querySelector('.prodcat-title');
      if (titleInput) { titleInput.focus(); titleInput.select(); }
    }
  }

  function removeProdCatalogCard(index) {
    collectProdCatalogInputs();
    const title = currentProductsCatalog[index]?.title || 'this product';
    if (confirm(`Remove "${title}" from Products Catalog?`)) {
      currentProductsCatalog.splice(index, 1);
      renderProdCatalogCards();
      showToast('✓ Product removed. Remember to click "Save Product Catalog".');
    }
  }

  function loadProdPageCatalogData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let list = defaultProductsCatalog.map(p => ({ ...p, categories: [...p.categories], specs: p.specs.map(s => ({ ...s })) }));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.productsCatalog) && parsed.productsCatalog.length > 0) {
          list = parsed.productsCatalog.map(p => ({
            ...p,
            categories: Array.isArray(p.categories) ? [...p.categories] : ['farm'],
            specs: Array.isArray(p.specs) ? p.specs.map(s => ({ ...s })) : []
          }));
        }
      }
      currentProductsCatalog = list;
      renderProdCatalogCards();
    } catch (e) {
      console.error('Error loading products catalog:', e);
    }
  }

  function saveProdPageCatalogData() {
    try {
      collectProdCatalogInputs();
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};
      siteData.productsCatalog = currentProductsCatalog;
      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast(`✓ ${currentProductsCatalog.length} Products saved! Changes are live on products.html.`);
    } catch (e) {
      console.error('Error saving products catalog:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetProdPageCatalogDefaults() {
    if (confirm('Reset Product Catalog back to original 9 website defaults?')) {
      currentProductsCatalog = defaultProductsCatalog.map(p => ({
        ...p,
        categories: [...p.categories],
        specs: p.specs.map(s => ({ ...s }))
      }));
      renderProdCatalogCards();
      saveProdPageCatalogData();
      showToast('↺ Product Catalog reset to original 9 defaults.');
    }
  }

  function loadProdPageStandardsData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let std = { ...defaultProductsStandards };
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.productsStandards) std = { ...std, ...parsed.productsStandards };
      }
      if (inpProdStdBadge) inpProdStdBadge.value = std.badge || '';
      if (inpProdStdTitle) inpProdStdTitle.value = std.title || '';
      if (inpProdStdDesc) inpProdStdDesc.value = std.desc || '';
      if (inpProdStd1Title) inpProdStd1Title.value = std.p1Title || '';
      if (inpProdStd1Desc) inpProdStd1Desc.value = std.p1Desc || '';
      if (inpProdStd2Title) inpProdStd2Title.value = std.p2Title || '';
      if (inpProdStd2Desc) inpProdStd2Desc.value = std.p2Desc || '';
      if (inpProdStd3Title) inpProdStd3Title.value = std.p3Title || '';
      if (inpProdStd3Desc) inpProdStd3Desc.value = std.p3Desc || '';
      if (inpProdStd4Title) inpProdStd4Title.value = std.p4Title || '';
      if (inpProdStd4Desc) inpProdStd4Desc.value = std.p4Desc || '';
    } catch (e) {
      console.error('Error loading products standards:', e);
    }
  }

  function saveProdPageStandardsData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};
      siteData.productsStandards = {
        badge: inpProdStdBadge ? inpProdStdBadge.value.trim() : defaultProductsStandards.badge,
        title: inpProdStdTitle ? inpProdStdTitle.value.trim() : defaultProductsStandards.title,
        desc: inpProdStdDesc ? inpProdStdDesc.value.trim() : defaultProductsStandards.desc,
        p1Title: inpProdStd1Title ? inpProdStd1Title.value.trim() : defaultProductsStandards.p1Title,
        p1Desc: inpProdStd1Desc ? inpProdStd1Desc.value.trim() : defaultProductsStandards.p1Desc,
        p2Title: inpProdStd2Title ? inpProdStd2Title.value.trim() : defaultProductsStandards.p2Title,
        p2Desc: inpProdStd2Desc ? inpProdStd2Desc.value.trim() : defaultProductsStandards.p2Desc,
        p3Title: inpProdStd3Title ? inpProdStd3Title.value.trim() : defaultProductsStandards.p3Title,
        p3Desc: inpProdStd3Desc ? inpProdStd3Desc.value.trim() : defaultProductsStandards.p3Desc,
        p4Title: inpProdStd4Title ? inpProdStd4Title.value.trim() : defaultProductsStandards.p4Title,
        p4Desc: inpProdStd4Desc ? inpProdStd4Desc.value.trim() : defaultProductsStandards.p4Desc
      };
      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ Engineering Quality Standards saved! Live on products.html.');
    } catch (e) {
      console.error('Error saving products standards:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetProdPageStandardsDefaults() {
    if (confirm('Reset Quality Standards back to defaults?')) {
      if (inpProdStdBadge) inpProdStdBadge.value = defaultProductsStandards.badge;
      if (inpProdStdTitle) inpProdStdTitle.value = defaultProductsStandards.title;
      if (inpProdStdDesc) inpProdStdDesc.value = defaultProductsStandards.desc;
      if (inpProdStd1Title) inpProdStd1Title.value = defaultProductsStandards.p1Title;
      if (inpProdStd1Desc) inpProdStd1Desc.value = defaultProductsStandards.p1Desc;
      if (inpProdStd2Title) inpProdStd2Title.value = defaultProductsStandards.p2Title;
      if (inpProdStd2Desc) inpProdStd2Desc.value = defaultProductsStandards.p2Desc;
      if (inpProdStd3Title) inpProdStd3Title.value = defaultProductsStandards.p3Title;
      if (inpProdStd3Desc) inpProdStd3Desc.value = defaultProductsStandards.p3Desc;
      if (inpProdStd4Title) inpProdStd4Title.value = defaultProductsStandards.p4Title;
      if (inpProdStd4Desc) inpProdStd4Desc.value = defaultProductsStandards.p4Desc;
      saveProdPageStandardsData();
      showToast('↺ Quality Standards reset to defaults.');
    }
  }

  function loadProdPageCtaData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let c = { ...defaultProductsCta };
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.productsCta) c = { ...c, ...parsed.productsCta };
      }
      if (inpProdCustomBadge) inpProdCustomBadge.value = c.badge || '';
      if (inpProdCustomTitle) inpProdCustomTitle.value = c.title || '';
      if (inpProdCustomDesc) inpProdCustomDesc.value = c.desc || '';
      if (inpProdCustomBtn1Text) inpProdCustomBtn1Text.value = c.btn1Text || '';
      if (inpProdCustomBtn1Link) inpProdCustomBtn1Link.value = c.btn1Link || '';
      if (inpProdCustomBtn2Text) inpProdCustomBtn2Text.value = c.btn2Text || '';
      if (inpProdCustomBtn2Link) inpProdCustomBtn2Link.value = c.btn2Link || '';
    } catch (e) {
      console.error('Error loading products CTA:', e);
    }
  }

  function saveProdPageCtaData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};
      siteData.productsCta = {
        badge: inpProdCustomBadge ? inpProdCustomBadge.value.trim() : defaultProductsCta.badge,
        title: inpProdCustomTitle ? inpProdCustomTitle.value.trim() : defaultProductsCta.title,
        desc: inpProdCustomDesc ? inpProdCustomDesc.value.trim() : defaultProductsCta.desc,
        btn1Text: inpProdCustomBtn1Text ? inpProdCustomBtn1Text.value.trim() : defaultProductsCta.btn1Text,
        btn1Link: inpProdCustomBtn1Link ? inpProdCustomBtn1Link.value.trim() : defaultProductsCta.btn1Link,
        btn2Text: inpProdCustomBtn2Text ? inpProdCustomBtn2Text.value.trim() : defaultProductsCta.btn2Text,
        btn2Link: inpProdCustomBtn2Link ? inpProdCustomBtn2Link.value.trim() : defaultProductsCta.btn2Link
      };
      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ Fabrication CTA saved! Live on products.html.');
    } catch (e) {
      console.error('Error saving products CTA:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetProdPageCtaDefaults() {
    if (confirm('Reset Custom Fabrication CTA back to defaults?')) {
      if (inpProdCustomBadge) inpProdCustomBadge.value = defaultProductsCta.badge;
      if (inpProdCustomTitle) inpProdCustomTitle.value = defaultProductsCta.title;
      if (inpProdCustomDesc) inpProdCustomDesc.value = defaultProductsCta.desc;
      if (inpProdCustomBtn1Text) inpProdCustomBtn1Text.value = defaultProductsCta.btn1Text;
      if (inpProdCustomBtn1Link) inpProdCustomBtn1Link.value = defaultProductsCta.btn1Link;
      if (inpProdCustomBtn2Text) inpProdCustomBtn2Text.value = defaultProductsCta.btn2Text;
      if (inpProdCustomBtn2Link) inpProdCustomBtn2Link.value = defaultProductsCta.btn2Link;
      saveProdPageCtaData();
      showToast('↺ Custom Fabrication CTA reset to defaults.');
    }
  }

  // Event Listeners for Products Page
  const prodPageHeroForm = document.getElementById('prodPageHeroForm');
  if (prodPageHeroForm) prodPageHeroForm.addEventListener('submit', (e) => { e.preventDefault(); saveProdPageHeroData(); });
  const btnSaveProdPageHeroTop = document.getElementById('btnSaveProdPageHeroTop');
  if (btnSaveProdPageHeroTop) btnSaveProdPageHeroTop.addEventListener('click', saveProdPageHeroData);
  const btnResetProdPageHero = document.getElementById('btnResetProdPageHero');
  if (btnResetProdPageHero) btnResetProdPageHero.addEventListener('click', resetProdPageHeroDefaults);

  const prodPageCatalogForm = document.getElementById('prodPageCatalogForm');
  if (prodPageCatalogForm) prodPageCatalogForm.addEventListener('submit', (e) => { e.preventDefault(); saveProdPageCatalogData(); });
  const btnSaveProdPageCatalogTop = document.getElementById('btnSaveProdPageCatalogTop');
  if (btnSaveProdPageCatalogTop) btnSaveProdPageCatalogTop.addEventListener('click', saveProdPageCatalogData);
  const btnResetProdPageCatalog = document.getElementById('btnResetProdPageCatalog');
  if (btnResetProdPageCatalog) btnResetProdPageCatalog.addEventListener('click', resetProdPageCatalogDefaults);
  const btnProdPageAddNew = document.getElementById('btnProdPageAddNew');
  if (btnProdPageAddNew) btnProdPageAddNew.addEventListener('click', addProdCatalogCard);
  const btnProdPageAddNewTop = document.getElementById('btnProdPageAddNewTop');
  if (btnProdPageAddNewTop) btnProdPageAddNewTop.addEventListener('click', addProdCatalogCard);
  const btnProdPageAddNewBottom = document.getElementById('btnProdPageAddNewBottom');
  if (btnProdPageAddNewBottom) btnProdPageAddNewBottom.addEventListener('click', addProdCatalogCard);

  const prodPageStandardsForm = document.getElementById('prodPageStandardsForm');
  if (prodPageStandardsForm) prodPageStandardsForm.addEventListener('submit', (e) => { e.preventDefault(); saveProdPageStandardsData(); });
  const btnSaveProdPageStandardsTop = document.getElementById('btnSaveProdPageStandardsTop');
  if (btnSaveProdPageStandardsTop) btnSaveProdPageStandardsTop.addEventListener('click', saveProdPageStandardsData);
  const btnResetProdPageStandards = document.getElementById('btnResetProdPageStandards');
  if (btnResetProdPageStandards) btnResetProdPageStandards.addEventListener('click', resetProdPageStandardsDefaults);

  const prodPageCtaForm = document.getElementById('prodPageCtaForm');
  if (prodPageCtaForm) prodPageCtaForm.addEventListener('submit', (e) => { e.preventDefault(); saveProdPageCtaData(); });
  const btnSaveProdPageCtaTop = document.getElementById('btnSaveProdPageCtaTop');
  if (btnSaveProdPageCtaTop) btnSaveProdPageCtaTop.addEventListener('click', saveProdPageCtaData);
  const btnResetProdPageCta = document.getElementById('btnResetProdPageCta');
  if (btnResetProdPageCta) btnResetProdPageCta.addEventListener('click', resetProdPageCtaDefaults);

  const btnSaveProductsPageTop = document.getElementById('btnSaveProductsPageTop');
  if (btnSaveProductsPageTop) btnSaveProductsPageTop.addEventListener('click', () => {
    saveProdPageHeroData();
    saveProdPageCatalogData();
    saveProdPageStandardsData();
    saveProdPageCtaData();
    showToast('✓ All 4 sections of Products Page saved & synced to products.html!');
  });

  // ==========================================================================
  // PAGE 4: CONTACT US PAGE (contact.html) - ALL 4 SECTIONS
  // ==========================================================================
  const defaultContactPageHero = {
    heroTitle: 'Contact Kisaan Fencing Solutions',
    heroSubtitle: 'Direct connection to our Haryana manufacturing factory, engineering consultants, and Pan-India turnkey erection team.',
    qc1Title: 'Phone Helpline',
    qc1Desc: 'Mon – Sun: 7 AM – 9 PM',
    qc1Val: '+91 99968 25393',
    qc1Link: 'tel:+919996825393',
    qc2Title: 'WhatsApp Chat',
    qc2Desc: 'Instant Cost & Photos',
    qc2Val: '+91 99968 25393',
    qc2Link: 'https://wa.me/919996825393',
    qc3Title: 'Factory & Works',
    qc3Desc: 'Paposa, Bhiwani, HR',
    qc3Val: 'Visit Our Plant',
    qc3Link: 'https://maps.google.com/?q=Kisaan+fencing+solutions+Paposa+Haryana',
    qc4Title: 'Official Email',
    qc4Desc: 'Response within 2 hrs',
    qc4Val: 'Kisaansolutions1',
    qc4Link: 'mailto:Kisaansolutions1@gmail.com'
  };

  const defaultContactPageMap = {
    embedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d14002.046944061803!2d76.1085025!3d28.8475986!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x391264c785bf2967%3A0xe5426176eeab8668!2sKisaan%20fencing%20solutions!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin',
    pinTitle: 'Kisaan Fencing solutions',
    pinSub: 'Paposa, Haryana 127035, India',
    ratingVal: '4.9',
    ratingCount: '(47)',
    openUrl: 'https://maps.google.com/?q=Kisaan+fencing+solutions+Paposa+Haryana'
  };

  const defaultContactPageDetails = {
    formHeading: 'Send Your Boundary Requirement',
    formSubtext: 'Fill in your details below for a customized quotation and engineering consultation.',
    formBtnText: 'Submit Requirement',
    addressHtml: '<strong>Kisaan Fencing Solutions</strong><br>\nPaposa – Bawanikhera Road, Paposa,<br>\nDistrict – Bhiwani . Haryana-127035',
    phone1: '+91 9996825393',
    phone2: '+91 9991312539',
    email: 'Kisaansolutions1@gmail.com',
    hoursMain: 'Mon – Sun 7 AM – 9 PM',
    hoursHappy: 'Happy hours 7 AM – 9 PM',
    fb: 'https://www.facebook.com/people/Kisaan-Solutions/100070904583696/',
    ig: 'https://www.instagram.com/kissan_solutions?igsi=aW5yZnN3OHZjY3No&utm_source=qr',
    yt: 'https://www.youtube.com/@kissanfencingsolutions',
    wa: 'https://wa.me/919996825393'
  };

  // Section 1 Inputs
  const inpCpHeroTitle = document.getElementById('contact_page_hero_title');
  const inpCpHeroSubtitle = document.getElementById('contact_page_hero_subtitle');
  const inpCpQc1Title = document.getElementById('contact_qc1_title');
  const inpCpQc1Desc = document.getElementById('contact_qc1_desc');
  const inpCpQc1Val = document.getElementById('contact_qc1_val');
  const inpCpQc1Link = document.getElementById('contact_qc1_link');
  const inpCpQc2Title = document.getElementById('contact_qc2_title');
  const inpCpQc2Desc = document.getElementById('contact_qc2_desc');
  const inpCpQc2Val = document.getElementById('contact_qc2_val');
  const inpCpQc2Link = document.getElementById('contact_qc2_link');
  const inpCpQc3Title = document.getElementById('contact_qc3_title');
  const inpCpQc3Desc = document.getElementById('contact_qc3_desc');
  const inpCpQc3Val = document.getElementById('contact_qc3_val');
  const inpCpQc3Link = document.getElementById('contact_qc3_link');
  const inpCpQc4Title = document.getElementById('contact_qc4_title');
  const inpCpQc4Desc = document.getElementById('contact_qc4_desc');
  const inpCpQc4Val = document.getElementById('contact_qc4_val');
  const inpCpQc4Link = document.getElementById('contact_qc4_link');

  // Section 2 Inputs
  const inpCpMapEmbed = document.getElementById('contact_map_embed');
  const inpCpMapPinTitle = document.getElementById('contact_map_pin_title');
  const inpCpMapPinSub = document.getElementById('contact_map_pin_sub');
  const inpCpMapRatingVal = document.getElementById('contact_map_rating_val');
  const inpCpMapRatingCount = document.getElementById('contact_map_rating_count');
  const inpCpMapOpenUrl = document.getElementById('contact_map_open_url');

  // Section 3 Inputs
  const inpCpFormHeading = document.getElementById('contact_form_heading');
  const inpCpFormSubtext = document.getElementById('contact_form_subtext');
  const inpCpFormBtnText = document.getElementById('contact_form_btn_text');
  const inpCpAddress = document.getElementById('contact_info_address');
  const inpCpPhone1 = document.getElementById('contact_info_phone1');
  const inpCpPhone2 = document.getElementById('contact_info_phone2');
  const inpCpEmail = document.getElementById('contact_info_email');
  const inpCpHoursMain = document.getElementById('contact_info_hours_main');
  const inpCpHoursHappy = document.getElementById('contact_info_hours_happy');
  const inpCpFb = document.getElementById('contact_social_fb');
  const inpCpIg = document.getElementById('contact_social_ig');
  const inpCpYt = document.getElementById('contact_social_yt');
  const inpCpWa = document.getElementById('contact_social_wa');

  function loadContactPageHeroData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let h = { ...defaultContactPageHero };
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.contactPageHero) h = { ...h, ...parsed.contactPageHero };
      }
      if (inpCpHeroTitle) inpCpHeroTitle.value = h.heroTitle || '';
      if (inpCpHeroSubtitle) inpCpHeroSubtitle.value = h.heroSubtitle || '';
      if (inpCpQc1Title) inpCpQc1Title.value = h.qc1Title || '';
      if (inpCpQc1Desc) inpCpQc1Desc.value = h.qc1Desc || '';
      if (inpCpQc1Val) inpCpQc1Val.value = h.qc1Val || '';
      if (inpCpQc1Link) inpCpQc1Link.value = h.qc1Link || '';
      if (inpCpQc2Title) inpCpQc2Title.value = h.qc2Title || '';
      if (inpCpQc2Desc) inpCpQc2Desc.value = h.qc2Desc || '';
      if (inpCpQc2Val) inpCpQc2Val.value = h.qc2Val || '';
      if (inpCpQc2Link) inpCpQc2Link.value = h.qc2Link || '';
      if (inpCpQc3Title) inpCpQc3Title.value = h.qc3Title || '';
      if (inpCpQc3Desc) inpCpQc3Desc.value = h.qc3Desc || '';
      if (inpCpQc3Val) inpCpQc3Val.value = h.qc3Val || '';
      if (inpCpQc3Link) inpCpQc3Link.value = h.qc3Link || '';
      if (inpCpQc4Title) inpCpQc4Title.value = h.qc4Title || '';
      if (inpCpQc4Desc) inpCpQc4Desc.value = h.qc4Desc || '';
      if (inpCpQc4Val) inpCpQc4Val.value = h.qc4Val || '';
      if (inpCpQc4Link) inpCpQc4Link.value = h.qc4Link || '';
    } catch (e) {
      console.error('Error loading contact hero:', e);
    }
  }

  function saveContactPageHeroData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};
      siteData.contactPageHero = {
        heroTitle: inpCpHeroTitle ? inpCpHeroTitle.value.trim() : defaultContactPageHero.heroTitle,
        heroSubtitle: inpCpHeroSubtitle ? inpCpHeroSubtitle.value.trim() : defaultContactPageHero.heroSubtitle,
        qc1Title: inpCpQc1Title ? inpCpQc1Title.value.trim() : defaultContactPageHero.qc1Title,
        qc1Desc: inpCpQc1Desc ? inpCpQc1Desc.value.trim() : defaultContactPageHero.qc1Desc,
        qc1Val: inpCpQc1Val ? inpCpQc1Val.value.trim() : defaultContactPageHero.qc1Val,
        qc1Link: inpCpQc1Link ? inpCpQc1Link.value.trim() : defaultContactPageHero.qc1Link,
        qc2Title: inpCpQc2Title ? inpCpQc2Title.value.trim() : defaultContactPageHero.qc2Title,
        qc2Desc: inpCpQc2Desc ? inpCpQc2Desc.value.trim() : defaultContactPageHero.qc2Desc,
        qc2Val: inpCpQc2Val ? inpCpQc2Val.value.trim() : defaultContactPageHero.qc2Val,
        qc2Link: inpCpQc2Link ? inpCpQc2Link.value.trim() : defaultContactPageHero.qc2Link,
        qc3Title: inpCpQc3Title ? inpCpQc3Title.value.trim() : defaultContactPageHero.qc3Title,
        qc3Desc: inpCpQc3Desc ? inpCpQc3Desc.value.trim() : defaultContactPageHero.qc3Desc,
        qc3Val: inpCpQc3Val ? inpCpQc3Val.value.trim() : defaultContactPageHero.qc3Val,
        qc3Link: inpCpQc3Link ? inpCpQc3Link.value.trim() : defaultContactPageHero.qc3Link,
        qc4Title: inpCpQc4Title ? inpCpQc4Title.value.trim() : defaultContactPageHero.qc4Title,
        qc4Desc: inpCpQc4Desc ? inpCpQc4Desc.value.trim() : defaultContactPageHero.qc4Desc,
        qc4Val: inpCpQc4Val ? inpCpQc4Val.value.trim() : defaultContactPageHero.qc4Val,
        qc4Link: inpCpQc4Link ? inpCpQc4Link.value.trim() : defaultContactPageHero.qc4Link
      };
      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ Contact Hero & Quick Cards saved! Live on contact.html.');
    } catch (e) {
      console.error('Error saving contact hero:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetContactPageHeroDefaults() {
    if (confirm('Reset Contact Page Hero & Quick Cards back to defaults?')) {
      if (inpCpHeroTitle) inpCpHeroTitle.value = defaultContactPageHero.heroTitle;
      if (inpCpHeroSubtitle) inpCpHeroSubtitle.value = defaultContactPageHero.heroSubtitle;
      if (inpCpQc1Title) inpCpQc1Title.value = defaultContactPageHero.qc1Title;
      if (inpCpQc1Desc) inpCpQc1Desc.value = defaultContactPageHero.qc1Desc;
      if (inpCpQc1Val) inpCpQc1Val.value = defaultContactPageHero.qc1Val;
      if (inpCpQc1Link) inpCpQc1Link.value = defaultContactPageHero.qc1Link;
      if (inpCpQc2Title) inpCpQc2Title.value = defaultContactPageHero.qc2Title;
      if (inpCpQc2Desc) inpCpQc2Desc.value = defaultContactPageHero.qc2Desc;
      if (inpCpQc2Val) inpCpQc2Val.value = defaultContactPageHero.qc2Val;
      if (inpCpQc2Link) inpCpQc2Link.value = defaultContactPageHero.qc2Link;
      if (inpCpQc3Title) inpCpQc3Title.value = defaultContactPageHero.qc3Title;
      if (inpCpQc3Desc) inpCpQc3Desc.value = defaultContactPageHero.qc3Desc;
      if (inpCpQc3Val) inpCpQc3Val.value = defaultContactPageHero.qc3Val;
      if (inpCpQc3Link) inpCpQc3Link.value = defaultContactPageHero.qc3Link;
      if (inpCpQc4Title) inpCpQc4Title.value = defaultContactPageHero.qc4Title;
      if (inpCpQc4Desc) inpCpQc4Desc.value = defaultContactPageHero.qc4Desc;
      if (inpCpQc4Val) inpCpQc4Val.value = defaultContactPageHero.qc4Val;
      if (inpCpQc4Link) inpCpQc4Link.value = defaultContactPageHero.qc4Link;
      saveContactPageHeroData();
      showToast('↺ Contact Hero & Quick Cards reset to defaults.');
    }
  }

  function loadContactPageMapData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let m = { ...defaultContactPageMap };
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.contactPageMap) m = { ...m, ...parsed.contactPageMap };
      }
      if (inpCpMapEmbed) inpCpMapEmbed.value = m.embedUrl || '';
      if (inpCpMapPinTitle) inpCpMapPinTitle.value = m.pinTitle || '';
      if (inpCpMapPinSub) inpCpMapPinSub.value = m.pinSub || '';
      if (inpCpMapRatingVal) inpCpMapRatingVal.value = m.ratingVal || '';
      if (inpCpMapRatingCount) inpCpMapRatingCount.value = m.ratingCount || '';
      if (inpCpMapOpenUrl) inpCpMapOpenUrl.value = m.openUrl || '';
    } catch (e) {
      console.error('Error loading contact map:', e);
    }
  }

  function saveContactPageMapData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};
      siteData.contactPageMap = {
        embedUrl: inpCpMapEmbed ? inpCpMapEmbed.value.trim() : defaultContactPageMap.embedUrl,
        pinTitle: inpCpMapPinTitle ? inpCpMapPinTitle.value.trim() : defaultContactPageMap.pinTitle,
        pinSub: inpCpMapPinSub ? inpCpMapPinSub.value.trim() : defaultContactPageMap.pinSub,
        ratingVal: inpCpMapRatingVal ? inpCpMapRatingVal.value.trim() : defaultContactPageMap.ratingVal,
        ratingCount: inpCpMapRatingCount ? inpCpMapRatingCount.value.trim() : defaultContactPageMap.ratingCount,
        openUrl: inpCpMapOpenUrl ? inpCpMapOpenUrl.value.trim() : defaultContactPageMap.openUrl
      };
      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ Contact Map & Pin settings saved! Live on contact.html.');
    } catch (e) {
      console.error('Error saving contact map:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetContactPageMapDefaults() {
    if (confirm('Reset Factory Map & Pin back to defaults?')) {
      if (inpCpMapEmbed) inpCpMapEmbed.value = defaultContactPageMap.embedUrl;
      if (inpCpMapPinTitle) inpCpMapPinTitle.value = defaultContactPageMap.pinTitle;
      if (inpCpMapPinSub) inpCpMapPinSub.value = defaultContactPageMap.pinSub;
      if (inpCpMapRatingVal) inpCpMapRatingVal.value = defaultContactPageMap.ratingVal;
      if (inpCpMapRatingCount) inpCpMapRatingCount.value = defaultContactPageMap.ratingCount;
      if (inpCpMapOpenUrl) inpCpMapOpenUrl.value = defaultContactPageMap.openUrl;
      saveContactPageMapData();
      showToast('↺ Factory Map & Pin reset to defaults.');
    }
  }

  function loadContactPageDetailsData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let d = { ...defaultContactPageDetails };
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.contactPageDetails) d = { ...d, ...parsed.contactPageDetails };
      }
      if (inpCpFormHeading) inpCpFormHeading.value = d.formHeading || '';
      if (inpCpFormSubtext) inpCpFormSubtext.value = d.formSubtext || '';
      if (inpCpFormBtnText) inpCpFormBtnText.value = d.formBtnText || '';
      if (inpCpAddress) inpCpAddress.value = d.addressHtml || '';
      if (inpCpPhone1) inpCpPhone1.value = d.phone1 || '';
      if (inpCpPhone2) inpCpPhone2.value = d.phone2 || '';
      if (inpCpEmail) inpCpEmail.value = d.email || '';
      if (inpCpHoursMain) inpCpHoursMain.value = d.hoursMain || '';
      if (inpCpHoursHappy) inpCpHoursHappy.value = d.hoursHappy || '';
      if (inpCpFb) inpCpFb.value = d.fb || '';
      if (inpCpIg) inpCpIg.value = d.ig || '';
      if (inpCpYt) inpCpYt.value = d.yt || '';
      if (inpCpWa) inpCpWa.value = d.wa || '';
    } catch (e) {
      console.error('Error loading contact details:', e);
    }
  }

  function saveContactPageDetailsData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};
      const details = {
        formHeading: inpCpFormHeading ? inpCpFormHeading.value.trim() : defaultContactPageDetails.formHeading,
        formSubtext: inpCpFormSubtext ? inpCpFormSubtext.value.trim() : defaultContactPageDetails.formSubtext,
        formBtnText: inpCpFormBtnText ? inpCpFormBtnText.value.trim() : defaultContactPageDetails.formBtnText,
        addressHtml: inpCpAddress ? inpCpAddress.value.trim() : defaultContactPageDetails.addressHtml,
        phone1: inpCpPhone1 ? inpCpPhone1.value.trim() : defaultContactPageDetails.phone1,
        phone2: inpCpPhone2 ? inpCpPhone2.value.trim() : defaultContactPageDetails.phone2,
        email: inpCpEmail ? inpCpEmail.value.trim() : defaultContactPageDetails.email,
        hoursMain: inpCpHoursMain ? inpCpHoursMain.value.trim() : defaultContactPageDetails.hoursMain,
        hoursHappy: inpCpHoursHappy ? inpCpHoursHappy.value.trim() : defaultContactPageDetails.hoursHappy,
        fb: inpCpFb ? inpCpFb.value.trim() : defaultContactPageDetails.fb,
        ig: inpCpIg ? inpCpIg.value.trim() : defaultContactPageDetails.ig,
        yt: inpCpYt ? inpCpYt.value.trim() : defaultContactPageDetails.yt,
        wa: inpCpWa ? inpCpWa.value.trim() : defaultContactPageDetails.wa
      };
      siteData.contactPageDetails = details;

      // Sync shared global contact info (phone1, email, whatsapp digits, socials)
      const waDigits = (details.wa || '').replace(/[^\d]/g, '');
      siteData.contact = {
        ...(siteData.contact || {}),
        phone1: details.phone1,
        email: details.email,
        whatsapp: waDigits || '919996825393',
        facebook: details.fb,
        instagram: details.ig,
        youtube: details.yt
      };

      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      showToast('✓ Contact Details & Socials saved! Live across contact.html.');
    } catch (e) {
      console.error('Error saving contact details:', e);
      showToast('Failed to save data. Please check browser storage.', false);
    }
  }

  function resetContactPageDetailsDefaults() {
    if (confirm('Reset Inquiry Box & Office Details back to defaults?')) {
      if (inpCpFormHeading) inpCpFormHeading.value = defaultContactPageDetails.formHeading;
      if (inpCpFormSubtext) inpCpFormSubtext.value = defaultContactPageDetails.formSubtext;
      if (inpCpFormBtnText) inpCpFormBtnText.value = defaultContactPageDetails.formBtnText;
      if (inpCpAddress) inpCpAddress.value = defaultContactPageDetails.addressHtml;
      if (inpCpPhone1) inpCpPhone1.value = defaultContactPageDetails.phone1;
      if (inpCpPhone2) inpCpPhone2.value = defaultContactPageDetails.phone2;
      if (inpCpEmail) inpCpEmail.value = defaultContactPageDetails.email;
      if (inpCpHoursMain) inpCpHoursMain.value = defaultContactPageDetails.hoursMain;
      if (inpCpHoursHappy) inpCpHoursHappy.value = defaultContactPageDetails.hoursHappy;
      if (inpCpFb) inpCpFb.value = defaultContactPageDetails.fb;
      if (inpCpIg) inpCpIg.value = defaultContactPageDetails.ig;
      if (inpCpYt) inpCpYt.value = defaultContactPageDetails.yt;
      if (inpCpWa) inpCpWa.value = defaultContactPageDetails.wa;
      saveContactPageDetailsData();
      showToast('↺ Inquiry Box & Office Details reset to defaults.');
    }
  }

  function loadContactLeads() {
    const container = document.getElementById('contactLeadsList');
    if (!container) return;
    try {
      const messages = JSON.parse(localStorage.getItem('kfs_messages') || '[]');
      if (!Array.isArray(messages) || messages.length === 0) {
        container.innerHTML = `<div style="grid-column: 1 / -1; text-align:center; padding: 28px; color: #64748b; background: #f8fafc; border-radius: 10px; border: 1px dashed #cbd5e1;">No customer inquiries submitted yet via contact.html. New submissions will appear here automatically.</div>`;
        return;
      }

      container.innerHTML = messages.slice().reverse().map((msg, revIdx) => {
        const origIdx = messages.length - 1 - revIdx;
        return `
          <div class="form-sub-card step-card-item">
            <div class="step-card-header">
              <span class="step-badge-pill">${escapeHtml(msg.id || 'INQUIRY')}</span>
              <button type="button" class="btn-remove-member btn-delete-lead" data-index="${origIdx}" title="Delete this message">
                <span>Delete</span>
              </button>
            </div>
            <div style="font-size: 14px; font-weight: 700; color: #0f172a; margin-bottom: 4px;">${escapeHtml(msg.name || 'Customer')}</div>
            <div style="font-size: 12.5px; color: #475569; margin-bottom: 8px;">
              📞 ${escapeHtml(msg.phone || '-')} &bull; ✉️ ${escapeHtml(msg.email || '-')}
            </div>
            <p style="font-size: 13px; color: #1e293b; background: #f8fafc; padding: 10px; border-radius: 6px; border: 1px solid #e2e8f0; margin-bottom: 6px;">${escapeHtml(msg.message || '')}</p>
            <div style="font-size: 11px; color: #94a3b8;">Received: ${escapeHtml(msg.date || '')}</div>
          </div>
        `;
      }).join('');

      container.querySelectorAll('.btn-delete-lead').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.index, 10);
          const list = JSON.parse(localStorage.getItem('kfs_messages') || '[]');
          list.splice(idx, 1);
          localStorage.setItem('kfs_messages', JSON.stringify(list));
          loadContactLeads();
          showToast('✓ Inquiry removed from inbox.');
        });
      });
    } catch (e) {
      console.error('Error loading contact messages:', e);
    }
  }

  // Event Listeners for Contact Page
  const contactHeroForm = document.getElementById('contactPageHeroForm');
  if (contactHeroForm) contactHeroForm.addEventListener('submit', (e) => { e.preventDefault(); saveContactPageHeroData(); });
  const btnSaveContactHeroTop = document.getElementById('btnSaveContactHeroTop');
  if (btnSaveContactHeroTop) btnSaveContactHeroTop.addEventListener('click', saveContactPageHeroData);
  const btnResetContactHero = document.getElementById('btnResetContactHero');
  if (btnResetContactHero) btnResetContactHero.addEventListener('click', resetContactPageHeroDefaults);

  const contactMapForm = document.getElementById('contactPageMapForm');
  if (contactMapForm) contactMapForm.addEventListener('submit', (e) => { e.preventDefault(); saveContactPageMapData(); });
  const btnSaveContactMapTop = document.getElementById('btnSaveContactMapTop');
  if (btnSaveContactMapTop) btnSaveContactMapTop.addEventListener('click', saveContactPageMapData);
  const btnResetContactMap = document.getElementById('btnResetContactMap');
  if (btnResetContactMap) btnResetContactMap.addEventListener('click', resetContactPageMapDefaults);

  const contactDetailsForm = document.getElementById('contactPageDetailsForm');
  if (contactDetailsForm) contactDetailsForm.addEventListener('submit', (e) => { e.preventDefault(); saveContactPageDetailsData(); });
  const btnSaveContactDetailsTop = document.getElementById('btnSaveContactDetailsTop');
  if (btnSaveContactDetailsTop) btnSaveContactDetailsTop.addEventListener('click', saveContactPageDetailsData);
  const btnResetContactDetails = document.getElementById('btnResetContactDetails');
  if (btnResetContactDetails) btnResetContactDetails.addEventListener('click', resetContactPageDetailsDefaults);

  const btnRefreshContactLeads = document.getElementById('btnRefreshContactLeads');
  if (btnRefreshContactLeads) btnRefreshContactLeads.addEventListener('click', () => { loadContactLeads(); showToast('↻ Contact inbox refreshed.'); });
  const btnClearContactLeads = document.getElementById('btnClearContactLeads');
  if (btnClearContactLeads) btnClearContactLeads.addEventListener('click', () => {
    if (confirm('Clear all saved contact inquiries from inbox?')) {
      localStorage.setItem('kfs_messages', '[]');
      loadContactLeads();
      showToast('✓ Contact inbox cleared.');
    }
  });

  const btnSaveContactPageTop = document.getElementById('btnSaveContactPageTop');
  if (btnSaveContactPageTop) btnSaveContactPageTop.addEventListener('click', () => {
    saveContactPageHeroData();
    saveContactPageMapData();
    saveContactPageDetailsData();
    showToast('✓ All Contact Us Page settings saved & synced to contact.html!');
  });

  // Initial Load of all sections
  initStaticImageUploadWidgets();
  loadHeroData();
  loadAboutData();
  loadProcessData();
  loadProductsData();
  loadProjectsData();
  loadCtaData();
  loadTeamData();
  loadTestimonialsData();
  loadArticlesData();
  loadAboutPageData();
  loadMissionVisionData();
  loadTestingLabData();
  loadAboutOfferData();
  loadProdPageHeroData();
  loadProdPageCatalogData();
  loadProdPageStandardsData();
  loadProdPageCtaData();
  loadContactPageHeroData();
  loadContactPageMapData();
  loadContactPageDetailsData();
  loadContactLeads();
  isDashboardInitialized = true;
});
