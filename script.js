/**
 * Kisaan Fencing Solutions (KFS) - Main Static JavaScript
 * Pure Vanilla JavaScript (No frameworks, No backend dependencies)
 * Handles:
 * 1. Mobile navigation menu drawer
 * 2. Search box overlay & dynamic product query execution
 * 3. Page active link highlighting
 * 4. Hero YouTube Continuous Advertising Switcher (30s rotation)
 * 5. Interactive Product Filter Tabs & Category matching
 * 6. Team Member Profile Share with Web Share API & Clipboard fallback
 * 7. URL Parameter Pre-selection on Quote Calculator
 * 8. Client-side Quote & Contact Forms with localStorage persistence & loading states
 * 9. Toast Notification System
 * 10. Tactile Button Click Feedback
 */

document.addEventListener('DOMContentLoaded', () => {
  // 0. Client-side XSS & URL Sanitization Helpers
  function escapeHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeRichHtml(html) {
    if (html === null || html === undefined) return '';
    const raw = String(html);
    const ALLOWED_TAGS = new Set(['span', 'strong', 'b', 'em', 'i', 'br', 'p', 'u', 'small']);
    const DROP_TREE_TAGS = new Set(['script', 'style', 'iframe', 'svg', 'object', 'embed', 'noscript', 'link', 'meta', 'form', 'input', 'textarea', 'button']);

    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const tpl = document.createElement('template');
      if (tpl && tpl.content && typeof tpl.content.childNodes !== 'undefined') {
        tpl.innerHTML = raw;
        const parsedNodes = Array.from(tpl.content.childNodes || []);
        if (parsedNodes.length > 0 || !raw.includes('<')) {
          const walk = (node) => {
            if (!node) return '';
            if (node.nodeType === 3) return escapeHtml(node.nodeValue || '');
            if (node.nodeType !== 1) return '';
            const tag = String(node.tagName || '').toLowerCase();
            if (DROP_TREE_TAGS.has(tag)) return '';
            const inner = Array.from(node.childNodes || []).map(walk).join('');
            if (!ALLOWED_TAGS.has(tag)) return inner;
            if (tag === 'br') return '<br>';
            const cls = typeof node.getAttribute === 'function' ? node.getAttribute('class') : '';
            const safeCls = cls && /^[a-zA-Z0-9 _-]+$/.test(cls.trim())
              ? ` class="${escapeHtml(cls.trim())}"`
              : '';
            return `<${tag}${safeCls}>${inner}</${tag}>`;
          };
          return parsedNodes.map(walk).join('');
        }
      }
    }

    // Pure-JS fallback (for non-DOM test runtimes)
    let cleaned = raw
      .replace(/<\s*(script|style|iframe|svg|object|embed|noscript)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
      .replace(/<\s*(script|style|iframe|svg|object|embed|noscript|img|link|meta|form|input)[^>]*>/gi, '');

    return cleaned.replace(/<\s*(\/?)\s*([a-zA-Z0-9-]+)([^>]*)>/g, (full, slash, tagName, attrs) => {
      const tag = tagName.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) return '';
      if (slash) return tag === 'br' ? '' : `</${tag}>`;
      if (tag === 'br') return '<br>';
      const clsMatch = attrs && attrs.match(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const cls = clsMatch ? (clsMatch[1] || clsMatch[2] || '').trim() : '';
      const safeCls = cls && /^[a-zA-Z0-9 _-]+$/.test(cls) ? ` class="${escapeHtml(cls)}"` : '';
      return `<${tag}${safeCls}>`;
    });
  }

  function sanitizeUrl(rawUrl, fallback = '#') {
    if (rawUrl === null || rawUrl === undefined) return fallback;
    const cleaned = String(rawUrl).replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!cleaned) return fallback;
    if (/^(javascript|vbscript|data):/i.test(cleaned)) return fallback;
    if (cleaned.startsWith('#') || cleaned.startsWith('/') || cleaned.startsWith('./') || cleaned.startsWith('../')) {
      return cleaned;
    }
    try {
      const parsed = new URL(cleaned, 'https://kfs.local');
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'tel:' || parsed.protocol === 'mailto:') {
        return cleaned;
      }
    } catch (e) {
      return fallback;
    }
    return fallback;
  }

  function sanitizeImageUrl(rawUrl, fallback = '') {
    if (rawUrl === null || rawUrl === undefined) return fallback;
    const cleaned = String(rawUrl).replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!cleaned) return fallback;
    if (/^data:image\/(png|jpeg|jpg|webp|gif|avif|bmp|ico);base64,[A-Za-z0-9+/=\s]+$/i.test(cleaned)) {
      return cleaned;
    }
    if (/^(javascript|vbscript|data):/i.test(cleaned)) return fallback;
    if (cleaned.startsWith('/') || cleaned.startsWith('./') || cleaned.startsWith('../') || /^[a-zA-Z0-9_-]+\//.test(cleaned)) {
      return cleaned;
    }
    try {
      const parsed = new URL(cleaned);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return cleaned;
    } catch (e) {}
    return fallback;
  }

  function sanitizeMapEmbedUrl(rawUrl) {
    if (!rawUrl) return null;
    const cleaned = String(rawUrl).replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!cleaned) return null;
    try {
      const parsed = new URL(cleaned);
      if (parsed.protocol !== 'https:') return null;
      const host = parsed.hostname.toLowerCase();
      const allowedHosts = new Set(['www.google.com', 'maps.google.com', 'maps.google.co.in', 'www.openstreetmap.org']);
      if (!allowedHosts.has(host)) return null;
      if (host === 'www.google.com' && !parsed.pathname.startsWith('/maps')) return null;
      return cleaned;
    } catch (e) {
      return null;
    }
  }

  function sanitizeYouTubeVideoId(id) {
    if (!id) return null;
    const cleaned = String(id).replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!cleaned) return null;
    if (/^(javascript|vbscript|data|file):/i.test(cleaned)) return null;
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(cleaned)) return cleaned;

    const candidateUrl = /^(www\.|youtube\.com|m\.youtube\.com|music\.youtube\.com|youtu\.be|youtube-nocookie\.com)/i.test(cleaned)
      ? `https://${cleaned}`
      : cleaned;
    try {
      const parsed = new URL(candidateUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      const host = parsed.hostname.toLowerCase();
      const allowedHosts = new Set([
        'youtube.com', 'www.youtube.com', 'm.youtube.com',
        'music.youtube.com', 'youtu.be', 'www.youtube-nocookie.com', 'youtube-nocookie.com'
      ]);
      if (!allowedHosts.has(host)) return null;

      let vid = '';
      if (host === 'youtu.be') {
        vid = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
      } else if (parsed.searchParams && parsed.searchParams.get('v')) {
        vid = parsed.searchParams.get('v');
      } else {
        const pathMatch = parsed.pathname.match(/^\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{6,20})/i);
        if (pathMatch) vid = pathMatch[1];
      }
      return /^[a-zA-Z0-9_-]{6,20}$/.test(vid) ? vid : null;
    } catch (e) {
      return null;
    }
  }

  function isValidPublicPhone(phone) {
    const val = String(phone || '').trim();
    if (!val || !/^[+\d\s().-]+$/.test(val)) return false;
    const digits = val.replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 15;
  }

  function isValidPublicEmail(email) {
    const val = String(email || '').trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  }

  function sanitizeTelNumber(rawPhone) {
    const digitsAndPlus = String(rawPhone || '').replace(/[^+\d]/g, '');
    if (!/^\+?\d{10,15}$/.test(digitsAndPlus)) return null;
    return digitsAndPlus;
  }

  function isDefaultLegacyPhone(val) {
    const digits = String(val || '').replace(/\D/g, '');
    return digits.endsWith('9996825393');
  }

  // 1. Mobile Menu Toggle
  const menuToggle = document.querySelector('.kfs-menu-toggle');
  const navMenu = document.querySelector('.kfs-nav-menu-wrapper');
  const searchBtn = document.querySelector('.kfs-search-btn');
  const searchOverlay = document.querySelector('.kfs-search-overlay');
  const searchClose = document.querySelector('.kfs-search-close');
  const searchInput = document.querySelector('.kfs-search-input');
  const navLinks = document.querySelectorAll('.kfs-nav-link');

  if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = menuToggle.classList.toggle('open');
      navMenu.classList.toggle('active', isOpen);
      menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

      if (searchOverlay) {
        searchOverlay.classList.remove('active');
      }
    });

    document.addEventListener('click', (e) => {
      if (!navMenu.contains(e.target) && !menuToggle.contains(e.target) && navMenu.classList.contains('active')) {
        menuToggle.classList.remove('open');
        navMenu.classList.remove('active');
        menuToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 2. Search Bar Dropdown Overlay & Execution
  function executeSearch(query) {
    if (!query || !query.trim()) return;
    const cleanQuery = query.trim();
    if (window.location.pathname.endsWith('products.html')) {
      // In-page live search filtering
      const filterBtns = document.querySelectorAll('.kfs-filter-btn');
      filterBtns.forEach(b => b.classList.remove('active'));
      const allBtn = document.querySelector('.kfs-filter-btn[data-filter="all"]');
      if (allBtn) allBtn.classList.add('active');

      const cards = document.querySelectorAll('.kfs-showcase-card');
      const q = cleanQuery.toLowerCase();
      let matchCount = 0;

      cards.forEach(card => {
        const text = card.textContent.toLowerCase();
        if (text.includes(q)) {
          card.classList.remove('hidden');
          matchCount++;
        } else {
          card.classList.add('hidden');
        }
      });

      if (searchOverlay) searchOverlay.classList.remove('active');
      showToast(`Showing ${matchCount} products matching "${cleanQuery}"`);
      const grid = document.getElementById('kfsProductsGrid');
      if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.location.href = `products.html?search=${encodeURIComponent(cleanQuery)}`;
    }
  }

  if (searchBtn && searchOverlay) {
    searchBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isVisible = searchOverlay.classList.toggle('active');
      if (isVisible && searchInput) {
        setTimeout(() => searchInput.focus(), 150);
      }
    });

    if (searchClose) {
      searchClose.addEventListener('click', () => {
        searchOverlay.classList.remove('active');
      });
    }

    if (searchInput) {
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          executeSearch(searchInput.value);
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && searchOverlay.classList.contains('active')) {
        searchOverlay.classList.remove('active');
      }
    });

    document.addEventListener('click', (e) => {
      if (!searchOverlay.contains(e.target) && !searchBtn.contains(e.target)) {
        searchOverlay.classList.remove('active');
      }
    });
  }

  // 3. Dynamic Active Navigation Link Detection
  const hasActive = Array.from(navLinks).some(link => link.classList.contains('active'));
  if (!hasActive) {
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    navLinks.forEach(link => {
      const href = link.getAttribute('href');
      if (href === currentPath || (currentPath === '' && href === 'index.html')) {
        link.classList.add('active');
      }
    });
  }

  const KFS_CHANNEL_VIDEO_IDS = ['BuRAsuNkax8', 'gIL5VHYfMAQ', 'rLYg2Zh5vYA', 'GdhzlTfdKYI', 'f8j5Wp8esp0', '31TWBnHx5gw', 'AmBJi4CBSKg', 'x96rri6uQXQ', 'EAXM16ErRpM', 'RBrbAmAR5y0', 'hJAe_7YMeRg', 'kHMavriVy08'];

  function expandYouTubeVideoEntries(rawList) {
    const out = [];
    String(rawList || '')
      .split(/[\n,]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .forEach(entry => {
        const clean = entry.replace(/[\u0000-\u001F\u007F]/g, '').trim();
        const candidate = /^(www\.|youtube\.com|m\.youtube\.com)/i.test(clean) ? `https://${clean}` : clean;
        try {
          const parsed = new URL(candidate);
          const host = parsed.hostname.toLowerCase();
          if (
            (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
            (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') &&
            /^\/@kissanfencingsolutions(?:\/(?:videos|shorts|streams|featured)?)?\/?$/i.test(parsed.pathname)
          ) {
            KFS_CHANNEL_VIDEO_IDS.forEach(cid => {
              if (!out.includes(cid)) out.push(cid);
            });
            return;
          }
        } catch (e) {}
        const id = sanitizeYouTubeVideoId(clean);
        if (id && !out.includes(id)) out.push(id);
      });
    return out;
  }

  function buildYouTubeBgEmbedUrl(videoId) {
    const safeId = encodeURIComponent(videoId);
    return `https://www.youtube-nocookie.com/embed/${safeId}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&iv_load_policy=3&disablekb=1&fs=0&modestbranding=1&playsinline=1&autohide=1&loop=1&playlist=${safeId}`;
  }

  // 4. Background Video Cycler (Changes Video Every 30 Seconds, Foreground Content Remains 100% Static)
  const heroSection = document.getElementById('kfsHeroSection');
  if (heroSection) {
    let kfsVideoIds = [...KFS_CHANNEL_VIDEO_IDS];

    // Check if customized in admin panel
    try {
      const stored = localStorage.getItem('kfs_site_data');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.hero && parsed.hero.videoIds) {
          const customIds = expandYouTubeVideoEntries(parsed.hero.videoIds);
          if (customIds.length > 0) {
            kfsVideoIds = customIds;
            const initialIframe = document.getElementById('kfsHeroIframeA');
            if (initialIframe) {
              initialIframe.src = buildYouTubeBgEmbedUrl(kfsVideoIds[0]);
            }
          }
        }
      }
    } catch (e) {}

    let currentVideoIndex = 0;
    const ROTATION_SECONDS = 30;
    let activeLayer = 'A';
    const iframeA = document.getElementById('kfsHeroIframeA');
    const iframeB = document.getElementById('kfsHeroIframeB');
    const curtain = document.getElementById('kfsHeroCurtain');

    setTimeout(() => {
      if (curtain) curtain.classList.add('hidden');
    }, 2500);

    function rotateBackgroundVideo() {
      if (kfsVideoIds.length <= 1) return;
      currentVideoIndex = (currentVideoIndex + 1) % kfsVideoIds.length;
      const nextVideoId = sanitizeYouTubeVideoId(kfsVideoIds[currentVideoIndex]);
      const nextIframe = (activeLayer === 'A') ? iframeB : iframeA;
      const currentIframe = (activeLayer === 'A') ? iframeA : iframeB;

      if (nextIframe && nextVideoId) {
        nextIframe.src = buildYouTubeBgEmbedUrl(nextVideoId);

        setTimeout(() => {
          nextIframe.classList.add('active');
          if (currentIframe) {
            currentIframe.classList.remove('active');
            setTimeout(() => {
              if (!currentIframe.classList.contains('active')) {
                currentIframe.src = '';
              }
            }, 900);
          }
          activeLayer = (activeLayer === 'A') ? 'B' : 'A';
        }, 2500);
      }
      // Note: Foreground text (headline, description, badge, buttons) remains static!
    }

    setInterval(rotateBackgroundVideo, ROTATION_SECONDS * 1000);
  }

  // 5. Interactive Product Filter Tabs on products.html
  const filterButtons = document.querySelectorAll('.kfs-filter-btn');
  const kfsProductsGridEl = document.getElementById('kfsProductsGrid');

  function applyProductFilter(filterValue) {
    const currentFilterBtns = document.querySelectorAll('.kfs-filter-btn');
    const currentCards = document.querySelectorAll('.kfs-showcase-card');
    currentFilterBtns.forEach(b => {
      const bVal = b.getAttribute('data-filter') || '';
      b.classList.toggle('active', bVal === filterValue);
    });

    currentCards.forEach(card => {
      if (filterValue === 'all') {
        card.classList.remove('hidden');
      } else {
        const categories = (card.getAttribute('data-category') || '').toLowerCase().split(/\s+/);
        if (categories.includes(filterValue.toLowerCase())) {
          card.classList.remove('hidden');
        } else {
          card.classList.add('hidden');
        }
      }
    });
  }

  if (filterButtons.length > 0 && kfsProductsGridEl) {
    filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const filterValue = btn.getAttribute('data-filter') || 'all';
        applyProductFilter(filterValue);
      });
    });

    // Check URL parameters: ?filter=... or ?category=... or ?search=...
    const urlParams = new URLSearchParams(window.location.search);
    const filterParam = urlParams.get('filter') || urlParams.get('category');
    const searchParam = urlParams.get('search') || urlParams.get('q');

    if (filterParam) {
      applyProductFilter(filterParam);
    } else if (searchParam) {
      executeSearch(searchParam);
    }
  }

  // 6. Pre-select Product in quote.html from URL Parameter
  const quoteFenceType = document.getElementById('quoteFenceType');
  if (quoteFenceType) {
    const urlParams = new URLSearchParams(window.location.search);
    const prodParam = (urlParams.get('product') || '').toLowerCase();
    if (prodParam) {
      const mapping = {
        'estateshield': 'EstateShield',
        'closed-frame-9ft': 'Closed Frame',
        'solar-hybrid': 'Hybrid Fence for Solar',
        'l-shape-10ft': '10-Foot L-Shape',
        'pvc-chainlink': 'PVC Coated',
        'barbed-wire': 'Barbed Wire',
        'swing-gates': 'Industrial Heavy Swing Gates',
        'cantilever-gates': 'Automated Heavy Cantilever',
        'electric-fence': 'Solar Zatka'
      };
      const matchKeyword = mapping[prodParam] || prodParam;
      for (let i = 0; i < quoteFenceType.options.length; i++) {
        if (quoteFenceType.options[i].text.toLowerCase().includes(matchKeyword.toLowerCase())) {
          quoteFenceType.selectedIndex = i;
          break;
        }
      }
    }
  }

  // 7. Team Member Share Button Handlers
  const teamShareBtns = document.querySelectorAll('.kfs-team-share-btn');
  teamShareBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const card = btn.closest('.kfs-team-card');
      const name = card ? (card.querySelector('.kfs-team-name')?.textContent || '').trim() : 'KFS Team Specialist';
      const role = card ? (card.querySelector('.kfs-team-role')?.textContent || '').trim() : 'Kisaan Fencing Solutions';
      const shareUrl = window.location.href;

      if (navigator.share && navigator.canShare && navigator.canShare({ title: name, url: shareUrl })) {
        navigator.share({
          title: `${name} | ${role} - Kisaan Fencing Solutions`,
          text: `Contact ${name} (${role}) at Kisaan Fencing Solutions for perimeter security projects.`,
          url: shareUrl
        }).catch(() => { });
      } else {
        const textToCopy = `${name} - ${role} | Kisaan Fencing Solutions\nHelpline: +91 99968 25393\nWebsite: ${shareUrl}`;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(textToCopy).then(() => {
            showToast(`Profile details of ${name} copied to clipboard!`);
          }).catch(() => {
            showToast(`Selected: ${name} (${role})`);
          });
        } else {
          showToast(`Selected: ${name} (${role})`);
        }
      }
    });
  });

  // 7b. Interactive Product Quick Inquiry Modal System (on products.html and index.html)
  function initProductInquiryModal() {
    let modalBackdrop = document.getElementById('kfsProductInquiryModal');
    if (!modalBackdrop) {
      modalBackdrop = document.createElement('div');
      modalBackdrop.id = 'kfsProductInquiryModal';
      modalBackdrop.className = 'kfs-modal-backdrop';
      modalBackdrop.innerHTML = `
        <div class="kfs-modal-box">
          <div class="kfs-modal-header">
            <h3 class="kfs-modal-title" id="kfsModalProdTitle">Product Inquiry</h3>
            <p class="kfs-modal-subtitle">Submit your requirement for factory-direct quote & expert engineering advice</p>
            <button type="button" class="kfs-modal-close" id="kfsModalClose" aria-label="Close modal">&times;</button>
          </div>
          <form id="kfsModalInquiryForm" class="kfs-modal-body" novalidate>
            <input type="hidden" id="kfsModalProdName" value="">
            
            <div class="kfs-modal-form-group">
              <label for="modalCustName" class="kfs-modal-label">Your Full Name *</label>
              <input type="text" id="modalCustName" class="kfs-modal-input" placeholder="e.g. Ramesh Patel" required>
            </div>

            <div class="kfs-modal-form-group">
              <label for="modalCustPhone" class="kfs-modal-label">Mobile Number (WhatsApp Preferred) *</label>
              <input type="tel" id="modalCustPhone" class="kfs-modal-input" placeholder="+91 98765 43210" required>
            </div>

            <div class="kfs-modal-form-group">
              <label for="modalCustEmail" class="kfs-modal-label">Email Address (Optional)</label>
              <input type="email" id="modalCustEmail" class="kfs-modal-input" placeholder="name@example.com">
            </div>

            <div class="kfs-modal-form-group">
              <label for="modalCustPerimeter" class="kfs-modal-label">Approx Perimeter / Land Size</label>
              <input type="text" id="modalCustPerimeter" class="kfs-modal-input" placeholder="e.g. 1000 Running Feet / 5 Acres">
            </div>

            <div class="kfs-modal-form-group">
              <label for="modalCustMessage" class="kfs-modal-label">Project Details / Location</label>
              <textarea id="modalCustMessage" class="kfs-modal-textarea" rows="2" placeholder="e.g. Boundary location, animal threat, preferred height..."></textarea>
            </div>

            <button type="submit" class="kfs-modal-submit-btn" id="kfsModalSubmitBtn">
              <span>Submit Product Inquiry &rarr;</span>
            </button>

            <div class="kfs-modal-calc-link">
              Need detailed itemized calculation? <a href="quote.html">Use Full Price Calculator &rarr;</a>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(modalBackdrop);

      // Close events
      const closeBtn = document.getElementById('kfsModalClose');
      if (closeBtn) {
        closeBtn.addEventListener('click', () => {
          modalBackdrop.classList.remove('active');
        });
      }
      modalBackdrop.addEventListener('click', (e) => {
        if (e.target === modalBackdrop) {
          modalBackdrop.classList.remove('active');
        }
      });

      // Submit event
      const modalForm = document.getElementById('kfsModalInquiryForm');
      if (modalForm) {
        modalForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const prodName = document.getElementById('kfsModalProdName')?.value || 'Product Inquiry';
          const name = (document.getElementById('modalCustName')?.value || '').trim();
          const phone = (document.getElementById('modalCustPhone')?.value || '').trim();
          const email = (document.getElementById('modalCustEmail')?.value || '').trim();
          const perimeter = (document.getElementById('modalCustPerimeter')?.value || '').trim();
          const message = (document.getElementById('modalCustMessage')?.value || '').trim();
          const submitBtn = document.getElementById('kfsModalSubmitBtn');

          if (!name || name.length < 2) {
            alert('Please enter your full name.');
            return;
          }
          if (!isValidPublicPhone(phone)) {
            alert('Please enter a valid 10 to 15 digit phone number.');
            return;
          }
          if (email && !isValidPublicEmail(email)) {
            alert('Please enter a valid email address.');
            return;
          }

          if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = `<span>Submitting Inquiry...</span>`;
          }

          const productInquiry = {
            id: 'PROD-' + Date.now(),
            itemType: 'product',
            productName: prodName,
            name: name,
            phone: phone,
            email: email,
            perimeter: perimeter,
            message: message,
            date: new Date().toLocaleString(),
            timestamp: Date.now()
          };

          try {
            const savedQuotes = JSON.parse(localStorage.getItem('kfs_quotes') || '[]');
            savedQuotes.unshift(productInquiry);
            localStorage.setItem('kfs_quotes', JSON.stringify(savedQuotes));
          } catch (err) {
            console.warn(err);
          }

          setTimeout(() => {
            if (submitBtn) {
              submitBtn.innerHTML = `<span>✓ Inquiry Submitted Successfully!</span>`;
            }
            showToast(`✓ Inquiry for ${prodName} submitted! Stored in Admin Panel.`);
            setTimeout(() => {
              modalForm.reset();
              if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = `<span>Submit Product Inquiry &rarr;</span>`;
              }
              modalBackdrop.classList.remove('active');
            }, 1400);
          }, 350);
        });
      }
    }

    // Attach to product quote buttons across products.html and index.html
    const prodButtons = document.querySelectorAll('.kfs-action-quote-btn, .kfs-prod-cta');
    prodButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const card = btn.closest('.kfs-showcase-card, .kfs-prod-card');
        const prodTitle = card ? (card.querySelector('.kfs-showcase-title, .kfs-prod-title')?.textContent || 'Fencing Solution').trim() : 'Fencing Solution';

        const modalTitle = document.getElementById('kfsModalProdTitle');
        const hiddenProd = document.getElementById('kfsModalProdName');
        if (modalTitle) modalTitle.textContent = `Inquire: ${prodTitle}`;
        if (hiddenProd) hiddenProd.value = prodTitle;

        if (modalBackdrop) {
          modalBackdrop.classList.add('active');
        }
      });
    });
  }

  initProductInquiryModal();

  // 8. Client-Side Static Form Handlers (Quote & Contact) with Button Feedback
  const quoteForm = document.getElementById('kfsQuoteForm');
  if (quoteForm) {
    quoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('kfsQuoteAlert');
      const submitBtn = quoteForm.querySelector('button[type="submit"]');
      const name = (document.getElementById('quoteName')?.value || '').trim();
      const phone = (document.getElementById('quotePhone')?.value || '').trim();
      const fenceType = document.getElementById('quoteFenceType')?.value || '';
      const perimeter = (document.getElementById('quotePerimeter')?.value || '').trim();

      if (!name || name.length < 2) {
        showAlert(alertBox, 'error', 'Please provide a valid full name.');
        return;
      }
      if (!isValidPublicPhone(phone)) {
        showAlert(alertBox, 'error', 'Please provide a valid 10 to 15 digit contact number.');
        return;
      }

      // Visual button loading state
      const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span>Submitting Request...</span>`;
      }

      // Store in browser localStorage with clear product tagging
      const newQuote = {
        id: 'QUOTE-' + Date.now(),
        itemType: 'quote',
        productName: fenceType,
        name,
        phone,
        fenceType,
        perimeter,
        date: new Date().toLocaleString(),
        timestamp: Date.now()
      };

      try {
        const savedQuotes = JSON.parse(localStorage.getItem('kfs_quotes') || '[]');
        savedQuotes.unshift(newQuote);
        localStorage.setItem('kfs_quotes', JSON.stringify(savedQuotes));
      } catch (err) {
        console.warn('localStorage unavailable', err);
      }

      setTimeout(() => {
        if (submitBtn) {
          submitBtn.innerHTML = `<span>✓ Quote Submitted Successfully!</span>`;
          setTimeout(() => {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHTML;
          }, 3500);
        }
        showAlert(alertBox, 'success', `Thank you, ${name}! Your quote request for ${fenceType} has been received. Our engineering specialist will contact you shortly at ${phone}.`);
        quoteForm.reset();
      }, 500);
    });
  }

  const contactForm = document.getElementById('kfsContactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('kfsContactAlert');
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const name = (document.getElementById('contactName')?.value || '').trim();
      const phone = (document.getElementById('contactPhone')?.value || '').trim();
      const message = (document.getElementById('contactMessage')?.value || '').trim();

      const email = (document.getElementById('contactEmail')?.value || '').trim();

      if (!name || name.length < 2) {
        showAlert(alertBox, 'error', 'Please enter your full name.');
        return;
      }
      if (!isValidPublicPhone(phone)) {
        showAlert(alertBox, 'error', 'Please enter a valid 10 to 15 digit phone number.');
        return;
      }
      if (email && !isValidPublicEmail(email)) {
        showAlert(alertBox, 'error', 'Please enter a valid email address.');
        return;
      }

      // Button feedback
      const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span>Submitting Requirement...</span>`;
      }

      const newMessage = {
        id: 'MSG-' + Date.now(),
        name,
        phone,
        email,
        message,
        date: new Date().toLocaleString()
      };

      try {
        const savedMessages = JSON.parse(localStorage.getItem('kfs_messages') || '[]');
        savedMessages.push(newMessage);
        localStorage.setItem('kfs_messages', JSON.stringify(savedMessages));
      } catch (err) {
        console.warn('localStorage unavailable', err);
      }

      setTimeout(() => {
        if (submitBtn) {
          submitBtn.innerHTML = `<span>✓ Requirement Sent!</span>`;
          setTimeout(() => {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHTML;
          }, 3500);
        }
        showAlert(alertBox, 'success', `Thank you, ${name}! Your requirement has been registered. Our factory support team will reach out at ${phone}.`);
        contactForm.reset();
      }, 500);
    });
  }

  function showAlert(alertElement, type, message) {
    if (!alertElement) return;
    alertElement.className = 'kfs-form-alert ' + type;
    alertElement.textContent = message;
    alertElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // 9. Floating Toast Notification Helper
  function showToast(message) {
    let toast = document.getElementById('kfsToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'kfsToast';
      toast.className = 'kfs-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toast.hideTimeout);
    toast.hideTimeout = setTimeout(() => {
      toast.classList.remove('show');
    }, 3200);
  }

  // 10. Dynamic Section Content Synchronization from Admin Panel (localStorage)
  function applyKfsDynamicContent() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data) return;

      // Contact info updates across all pages (phone sync runs after all sections below)
      if (data.contact) {
        const c = data.contact;
        if (c.whatsapp) {
          const waDigits = String(c.whatsapp).replace(/\D/g, '');
          if (waDigits.length >= 8) {
            document.querySelectorAll('a[href*="wa.me"]').forEach(a => {
              a.href = `https://wa.me/${waDigits}?text=Hello%20Kisaan%20Fencing%20Solutions,%20I%20would%20like%20to%20inquire%20about%20fencing%20products`;
            });
          }
        }
        if (c.email) {
          const cleanEmail = String(c.email).replace(/[\u0000-\u0020\u007F<>"]/g, '').trim();
          if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            document.querySelectorAll('a[href^="mailto:"]').forEach(a => {
              a.href = 'mailto:' + cleanEmail;
              if (a.textContent.includes('@')) {
                a.textContent = cleanEmail;
              }
            });
          }
        }
        if (c.facebook) {
          const safeFb = sanitizeUrl(c.facebook, '');
          if (safeFb) document.querySelectorAll('a.kfs-social-btn.facebook, a[aria-label="Facebook"]').forEach(a => a.href = safeFb);
        }
        if (c.instagram) {
          const safeIg = sanitizeUrl(c.instagram, '');
          if (safeIg) document.querySelectorAll('a.kfs-social-btn.instagram, a[aria-label="Instagram"]').forEach(a => a.href = safeIg);
        }
        if (c.youtube) {
          const safeYt = sanitizeUrl(c.youtube, '');
          if (safeYt) document.querySelectorAll('a.kfs-social-btn.youtube, a[aria-label="YouTube"]').forEach(a => a.href = safeYt);
        }
      }

      // Hero section on homepage
      if (data.hero) {
        const h = data.hero;
        const heroBadge = document.getElementById('kfsHeroBadge');
        if (heroBadge && h.badge) {
          const textSpan = heroBadge.querySelector('#kfsBadgeText') || heroBadge;
          textSpan.textContent = h.badge;
        }

        const heroTitle = document.getElementById('kfsHeroTitle');
        if (heroTitle && h.title) heroTitle.textContent = h.title;

        const heroDesc = document.getElementById('kfsHeroDesc');
        if (heroDesc && h.subtitle) heroDesc.textContent = h.subtitle;

        const heroBtn1 = document.querySelector('.kfs-hero-btn.primary');
        if (heroBtn1 && h.primaryText) {
          heroBtn1.textContent = h.primaryText;
          if (h.primaryLink) {
            const safeL1 = sanitizeUrl(h.primaryLink, '');
            if (safeL1) heroBtn1.href = safeL1;
          }
        }
        const heroBtn2 = document.querySelector('.kfs-hero-btn.secondary');
        if (heroBtn2 && h.secondaryText) {
          heroBtn2.textContent = h.secondaryText;
          if (h.secondaryLink) {
            const safeL2 = sanitizeUrl(h.secondaryLink, '');
            if (safeL2) heroBtn2.href = safeL2;
          }
        }
      }

      // Stats
      if (data.stats) {
        const s = data.stats;
        const statCards = document.querySelectorAll('.kfs-stat-card');
        if (statCards.length >= 3) {
          const setStat = (card, num, lbl) => {
            if (!card) return;
            const numEl = card.querySelector('.kfs-stat-number');
            const lblEl = card.querySelector('.kfs-stat-label');
            if (numEl && num) numEl.innerHTML = `${escapeHtml(num)}<span class="kfs-stat-unit">+</span>`;
            if (lblEl && lbl) lblEl.textContent = lbl;
          };
          setStat(statCards[0], s.val1, s.lbl1);
          setStat(statCards[1], s.val2, s.lbl2);
          setStat(statCards[2], s.val3, s.lbl3);
        }
      }

      // About section
      if (data.about) {
        const a = data.about;
        const badge = document.querySelector('.kfs-about-badge');
        if (badge && a.tag) {
          const span = badge.querySelector('span:not(.kfs-badge-dot)') || badge;
          span.textContent = a.tag;
        }

        const heading = document.querySelector('.kfs-about-heading');
        if (heading && a.title) heading.innerHTML = sanitizeRichHtml(a.title);

        const lead = document.querySelector('.kfs-about-lead');
        if (lead && a.lead) lead.textContent = a.lead;

        const taglineLabel = document.querySelector('.kfs-tagline-label');
        if (taglineLabel && a.taglineLabel) taglineLabel.textContent = a.taglineLabel;

        const taglineText = document.querySelector('.kfs-tagline-text');
        if (taglineText && a.taglineText) taglineText.textContent = a.taglineText;

        const missionDesc = document.querySelector('.kfs-mv-tile.mission .kfs-mv-tile-desc');
        if (missionDesc && a.mission) missionDesc.textContent = a.mission;

        const visionDesc = document.querySelector('.kfs-mv-tile.vision .kfs-mv-tile-desc');
        if (visionDesc && a.vision) visionDesc.textContent = a.vision;

        // 3 Pillars
        const capItems = document.querySelectorAll('.kfs-cap-item');
        if (capItems.length >= 3) {
          if (a.pillar1_title || a.pillar1_desc) {
            const strong = capItems[0].querySelector('strong');
            const span = capItems[0].querySelector('span');
            if (strong && a.pillar1_title) strong.textContent = a.pillar1_title;
            if (span && a.pillar1_desc) span.textContent = a.pillar1_desc;
          }
          if (a.pillar2_title || a.pillar2_desc) {
            const strong = capItems[1].querySelector('strong');
            const span = capItems[1].querySelector('span');
            if (strong && a.pillar2_title) strong.textContent = a.pillar2_title;
            if (span && a.pillar2_desc) span.textContent = a.pillar2_desc;
          }
          if (a.pillar3_title || a.pillar3_desc) {
            const strong = capItems[2].querySelector('strong');
            const span = capItems[2].querySelector('span');
            if (strong && a.pillar3_title) strong.textContent = a.pillar3_title;
            if (span && a.pillar3_desc) span.textContent = a.pillar3_desc;
          }
        }

        // Mission & Vision Bullets
        const missionBullet = document.querySelector('.kfs-mv-tile.mission .kfs-mv-tile-footer span:last-child');
        if (missionBullet && a.missionBullet) missionBullet.textContent = a.missionBullet;
        const visionBullet = document.querySelector('.kfs-mv-tile.vision .kfs-mv-tile-footer span:last-child');
        if (visionBullet && a.visionBullet) visionBullet.textContent = a.visionBullet;

        // About Button
        const aboutBtn = document.querySelector('.kfs-about-more-btn');
        if (aboutBtn && a.btnText) {
          const btnSpan = aboutBtn.querySelector('span') || aboutBtn;
          btnSpan.textContent = a.btnText;
          if (a.btnLink) {
            const safeBtnLink = sanitizeUrl(a.btnLink, '');
            if (safeBtnLink) aboutBtn.href = safeBtnLink;
          }
        }
      }

      // Process section header & 8 steps
      if (data.processHeader) {
        const ph = data.processHeader;
        const pBadge = document.querySelector('.kfs-pathway-badge span:not(.kfs-badge-dot)');
        if (pBadge && ph.badge) pBadge.textContent = ph.badge;
        const pTitle = document.querySelector('.kfs-pathway-title');
        if (pTitle && ph.title) pTitle.innerHTML = sanitizeRichHtml(ph.title);
        const pDesc = document.querySelector('.kfs-pathway-desc');
        if (pDesc && ph.desc) pDesc.textContent = ph.desc;
      }

      if (data.process && Array.isArray(data.process)) {
        const stepCards = document.querySelectorAll('.kfs-step-card');
        data.process.forEach((st, idx) => {
          if (stepCards[idx]) {
            const titleEl = stepCards[idx].querySelector('.kfs-step-title');
            const textEl = stepCards[idx].querySelector('.kfs-step-text');
            if (titleEl && st.title) titleEl.textContent = st.title;
            if (textEl && st.desc) textEl.textContent = st.desc;
          }
        });
      }

      // Products section header & 9 featured products (Homepage only - avoid overwriting products.html showcase header)
      if (data.productsHeader && !document.getElementById('kfsProductsGrid')) {
        const prh = data.productsHeader;
        const pBadge = document.querySelector('.kfs-products-badge span');
        if (pBadge && prh.badge) pBadge.textContent = prh.badge;
        const pTitle = document.querySelector('.kfs-products-title');
        if (pTitle && prh.title) pTitle.innerHTML = sanitizeRichHtml(prh.title);
        const pDesc = document.querySelector('.kfs-products-desc');
        if (pDesc && prh.desc) pDesc.textContent = prh.desc;
      }

      if (data.homeProducts && Array.isArray(data.homeProducts)) {
        const prodCards = document.querySelectorAll('.kfs-prod-card');
        data.homeProducts.forEach((p, idx) => {
          if (prodCards[idx]) {
            const titleEl = prodCards[idx].querySelector('.kfs-prod-title');
            const descEl = prodCards[idx].querySelector('.kfs-prod-desc');
            const catEl = prodCards[idx].querySelector('.kfs-prod-cat');
            const tagEl = prodCards[idx].querySelector('.kfs-prod-tag');
            const specEl = prodCards[idx].querySelector('.kfs-prod-spec');
            const imgEl = prodCards[idx].querySelector('.kfs-prod-img');
            if (titleEl && p.name) titleEl.textContent = p.name;
            if (descEl && p.desc) descEl.textContent = p.desc;
            if (catEl && p.cat) catEl.textContent = p.cat;
            if (tagEl && p.tag) tagEl.textContent = p.tag;
            if (specEl && p.spec) specEl.textContent = p.spec;
            if (imgEl && p.img) {
              const safeImg = sanitizeImageUrl(p.img, '');
              if (safeImg) imgEl.src = safeImg;
              if (p.name) imgEl.alt = String(p.name);
            }
          }
        });
      }

      // Projects section header, 4 video projects & 3 impact stats
      if (data.projectsHeader) {
        const prjh = data.projectsHeader;
        const b = document.querySelector('.kfs-projects-badge span');
        if (b && prjh.badge) b.textContent = prjh.badge;
        const t = document.querySelector('.kfs-projects-title');
        if (t && prjh.title) t.innerHTML = sanitizeRichHtml(prjh.title);
        const d = document.querySelector('.kfs-projects-desc');
        if (d && prjh.desc) d.textContent = prjh.desc;
      }

      if (data.videoProjects && Array.isArray(data.videoProjects)) {
        const vCards = document.querySelectorAll('.kfs-video-card');
        data.videoProjects.forEach((v, idx) => {
          if (vCards[idx]) {
            if (v.url) {
              const safeUrl = sanitizeUrl(v.url, '');
              if (safeUrl) vCards[idx].href = safeUrl;
              if (v.title) vCards[idx].title = `Watch on YouTube: ${v.title}`;
            }
            const catEl = vCards[idx].querySelector('.kfs-video-cat');
            if (catEl && v.cat) catEl.textContent = v.cat;
            const titleEl = vCards[idx].querySelector('.kfs-video-title');
            if (titleEl && v.title) titleEl.textContent = v.title;
            const thumbEl = vCards[idx].querySelector('.kfs-video-thumb-img');
            if (thumbEl && v.thumb) {
              const safeThumb = sanitizeImageUrl(v.thumb, '');
              if (safeThumb) thumbEl.src = safeThumb;
              if (v.title) thumbEl.alt = String(v.title);
            }
          }
        });
      }

      if (data.impactStats && Array.isArray(data.impactStats)) {
        const statCards = document.querySelectorAll('.kfs-stat-card');
        data.impactStats.forEach((s, idx) => {
          if (statCards[idx]) {
            const numEl = statCards[idx].querySelector('.kfs-stat-number');
            const labelEl = statCards[idx].querySelector('.kfs-stat-label');
            if (numEl && s.num) {
              const unitMatch = String(s.num).match(/^([\d,]+)(.*)$/);
              if (unitMatch) {
                numEl.innerHTML = `${escapeHtml(unitMatch[1])}<span class="kfs-stat-unit">${escapeHtml(unitMatch[2] || '+')}</span>`;
              } else {
                numEl.textContent = s.num;
              }
            }
            if (labelEl && s.label) labelEl.textContent = s.label;
          }
        });
      }

      // CTA Banner
      if (data.cta) {
        const ct = data.cta;
        const ctaSec = document.querySelector('.kfs-cta-banner-section');
        if (ctaSec) {
          const tagEl = ctaSec.querySelector('.kfs-cta-subtitle-tag span:not(.kfs-cta-star-dot)');
          if (tagEl && ct.tag) tagEl.textContent = ct.tag;

          const titleEl = ctaSec.querySelector('.kfs-cta-heading');
          if (titleEl && ct.title) titleEl.innerHTML = sanitizeRichHtml(ct.title);

          const subEl = ctaSec.querySelector('.kfs-cta-desc');
          if (subEl && ct.subtitle) subEl.textContent = ct.subtitle;

          // 3 Feature chips
          const chips = ctaSec.querySelectorAll('.kfs-cta-chip');
          if (chips.length >= 3) {
            const checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="20 6 9 17 4 12"></polyline></svg>';
            if (ct.feat1 && chips[0]) chips[0].innerHTML = `${checkSvg} ${escapeHtml(ct.feat1)}`;
            if (ct.feat2 && chips[1]) chips[1].innerHTML = `${checkSvg} ${escapeHtml(ct.feat2)}`;
            if (ct.feat3 && chips[2]) chips[2].innerHTML = `${checkSvg} ${escapeHtml(ct.feat3)}`;
          }

          const btn1 = ctaSec.querySelector('.kfs-cta-primary-btn span');
          if (btn1 && ct.btn1Text) btn1.textContent = ct.btn1Text;
          const btn1A = ctaSec.querySelector('.kfs-cta-primary-btn');
          if (btn1A && ct.btn1Link) {
            const safeCta1 = sanitizeUrl(ct.btn1Link, '');
            if (safeCta1) btn1A.href = safeCta1;
          }

          const btn2 = ctaSec.querySelector('.kfs-cta-phone-btn span');
          if (btn2 && ct.btn2Text) btn2.textContent = ct.btn2Text;
          const btn2A = ctaSec.querySelector('.kfs-cta-phone-btn');
          if (btn2A && ct.btn2Link) {
            const safeCta2 = sanitizeUrl(ct.btn2Link, '');
            if (safeCta2) btn2A.href = safeCta2;
          }
        }
      }

      // Team Section: Header & Dynamic Team Leaders
      if (data.teamHeader) {
        const th = data.teamHeader;
        const badges = document.querySelectorAll('.kfs-team-badge span:not(.kfs-team-badge-dot)');
        badges.forEach(b => { if (th.badge) b.textContent = th.badge; });
        const titles = document.querySelectorAll('.kfs-team-title');
        titles.forEach(t => { if (th.title) t.innerHTML = sanitizeRichHtml(th.title); });
        const subtitles = document.querySelectorAll('.kfs-team-subtitle');
        subtitles.forEach(s => { if (th.subtitle) s.textContent = th.subtitle; });
      }

      if (data.team && Array.isArray(data.team)) {
        const teamGrids = document.querySelectorAll('.kfs-team-grid');
        if (teamGrids.length > 0) {
          if (data.team.length === 0) {
            teamGrids.forEach(grid => { grid.innerHTML = ''; });
          } else {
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
          const renderedTeamHtml = data.team.map(m => {
            const cleanName = (m.name || '').trim().toLowerCase();
            let imgSrc = m.img && m.img.trim();
            if (!imgSrc || (imgSrc.includes('team-kfs.jpg') && cleanName !== 'team kfs')) {
              if (defaultTeamPhotos[cleanName]) {
                imgSrc = defaultTeamPhotos[cleanName];
              } else {
                imgSrc = imgSrc || 'assets/images/team/team-kfs.jpg?v=4';
              }
            }
            const safeImgSrc = escapeHtml(sanitizeImageUrl(imgSrc, 'assets/images/team/team-kfs.jpg?v=4'));
            const safeName = escapeHtml(m.name || '');
            const safeRole = escapeHtml(m.role || '');
            const safeAlt = escapeHtml(`${m.name || 'Team Leader'} - ${m.role || ''}`);
            return `
            <div class="kfs-team-card">
              <div class="kfs-team-img-wrap">
                <img src="${safeImgSrc}" alt="${safeAlt}" class="kfs-team-img" loading="lazy">
                <button class="kfs-team-share-btn" type="button" aria-label="Share profile">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <circle cx="18" cy="5" r="3"></circle>
                    <circle cx="6" cy="12" r="3"></circle>
                    <circle cx="18" cy="19" r="3"></circle>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                  </svg>
                </button>
              </div>
              <div class="kfs-team-info">
                <h3 class="kfs-team-name">${safeName}</h3>
                <p class="kfs-team-role">${safeRole}</p>
              </div>
            </div>`;
          }).join('');
          teamGrids.forEach(grid => { grid.innerHTML = renderedTeamHtml; });
          }
        }
      }

      // Testimonials Header & Dynamic Reviews
      if (data.testimonialsHeader) {
        const th = data.testimonialsHeader;
        const b = document.querySelector('.kfs-testimonials-badge span:not(.kfs-testimonials-badge-dot)');
        if (b && th.badge) b.textContent = th.badge;
        const t = document.querySelector('.kfs-testimonials-title');
        if (t && th.title) t.innerHTML = sanitizeRichHtml(th.title);
        const s = document.querySelector('.kfs-testimonials-subtitle');
        if (s && th.desc) s.textContent = th.desc;
      }

      if (data.testimonials && Array.isArray(data.testimonials)) {
        const testGrid = document.querySelector('.kfs-testimonials-grid');
        if (testGrid) {
          if (data.testimonials.length === 0) {
            testGrid.innerHTML = '';
          } else {
          const starSvg = '<svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>';
          testGrid.innerHTML = data.testimonials.map(t => {
            const count = Math.min(Math.max(Number(t.stars) || 5, 1), 5);
            const starsHtml = starSvg.repeat(count);
            const cleanQuote = escapeHtml((t.quote || '').replace(/^"|"$/g, ''));
            const safeAvatar = escapeHtml(sanitizeImageUrl(t.avatar, 'assets/images/testimonials/jasbir-singh.png'));
            const safeAlt = escapeHtml(`${t.name || 'Client'} - ${t.role || 'Farmer'}`);
            const safeName = escapeHtml(t.name || 'Verified Client');
            const safeRole = escapeHtml(t.role || '');
            const safeTag = escapeHtml(t.tag || 'Fast Turnkey Installation • Unbeatable Rates');
            return `
              <div class="kfs-testimonial-card">
                <div>
                  <div class="kfs-testimonial-author-row">
                    <div class="kfs-author-profile">
                      <div class="kfs-author-avatar-wrap">
                        <img src="${safeAvatar}" alt="${safeAlt}" loading="lazy">
                      </div>
                      <div class="kfs-author-meta">
                        <span class="kfs-author-name">${safeName}</span>
                        <span class="kfs-author-location">${safeRole}</span>
                      </div>
                    </div>
                    <div class="kfs-testimonial-rating">
                      <div class="kfs-stars-row" aria-label="${count} out of 5 stars">
                        ${starsHtml}
                      </div>
                      <span class="kfs-verified-badge">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                        Verified Customer
                      </span>
                    </div>
                  </div>
                  <p class="kfs-testimonial-quote">"${cleanQuote}"</p>
                </div>
                <div class="kfs-testimonial-footer-tag">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  <span>${safeTag}</span>
                </div>
              </div>
            `;
          }).join('');
          }
        }
      }

      // News & Articles Header & Dynamic Articles
      if (data.articlesHeader) {
        const ah = data.articlesHeader;
        const b = document.querySelector('.kfs-articles-badge span:not(.kfs-articles-badge-dot)');
        if (b && ah.badge) b.textContent = ah.badge;
        const t = document.querySelector('.kfs-articles-title');
        if (t && ah.title) t.innerHTML = sanitizeRichHtml(ah.title);
        const s = document.querySelector('.kfs-articles-subtitle');
        if (s && ah.subtitle) s.textContent = ah.subtitle;
      }

      if (data.articlesList && Array.isArray(data.articlesList)) {
        const container = document.querySelector('.kfs-articles-container');
        if (container) {
          container.querySelectorAll('.kfs-article-featured-card').forEach(el => el.remove());

          data.articlesList.forEach(art => {
            const cardEl = document.createElement('div');
            cardEl.className = 'kfs-article-featured-card';
            cardEl.style.marginBottom = '28px';

            const safeArtImg = escapeHtml(sanitizeImageUrl(art.img, 'assets/images/news/animal-menace.jpg?v=5'));
            const safeBtnLink = escapeHtml(sanitizeUrl(art.btnLink, 'quote.html'));
            cardEl.innerHTML = `
              <div class="kfs-article-img-col">
                <img src="${safeArtImg}" alt="${escapeHtml(art.title || 'Research Case Study')}" class="kfs-article-img" loading="lazy">
                <span class="kfs-article-category-pill">${escapeHtml(art.cat || 'Agriculture')}</span>
              </div>
              <div class="kfs-article-content-col">
                <div>
                  <div class="kfs-article-meta-row">
                    <span class="kfs-article-meta-item">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      ${escapeHtml(art.author || 'By Admin_KP')}
                    </span>
                    <span class="kfs-article-meta-item">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </svg>
                      ${escapeHtml(art.comments || '0 Comments')}
                    </span>
                    <span class="kfs-article-meta-item">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                      ${escapeHtml(art.readTime || '5 Min Read')}
                    </span>
                  </div>

                  <h3 class="kfs-article-heading">${escapeHtml(art.title || '')}</h3>
                  <p class="kfs-article-excerpt">${escapeHtml(art.excerpt || '')}</p>

                  <div class="kfs-article-stats-strip">
                    <div class="kfs-article-stat-mini">
                      <span class="kfs-article-stat-num">${escapeHtml(art.stat1_num || '12.66%')}</span>
                      <span class="kfs-article-stat-lbl">${escapeHtml(art.stat1_lbl || 'Net Area Reduced')}</span>
                    </div>
                    <div class="kfs-article-stat-divider"></div>
                    <div class="kfs-article-stat-mini">
                      <span class="kfs-article-stat-num">${escapeHtml(art.stat2_num || '17.35%')}</span>
                      <span class="kfs-article-stat-lbl">${escapeHtml(art.stat2_lbl || 'Cropped Land Lost')}</span>
                    </div>
                    <div class="kfs-article-stat-divider"></div>
                    <div class="kfs-article-stat-mini">
                      <span class="kfs-article-stat-num">${escapeHtml(art.stat3_num || '54.69%')}</span>
                      <span class="kfs-article-stat-lbl">${escapeHtml(art.stat3_lbl || 'Wild Animal Threat')}</span>
                    </div>
                  </div>
                </div>

                <div class="kfs-article-footer-row">
                  <a href="${safeBtnLink}" target="_blank" rel="noopener noreferrer" class="kfs-article-btn">
                    <span>${escapeHtml(art.btnText || 'Read Full Case Study')}</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                      <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                  </a>
                  <span class="kfs-article-source-tag">${escapeHtml(art.source || 'Source: kisaansolutions.in')}</span>
                </div>
              </div>
            `;
            container.appendChild(cardEl);
          });
        }
      } else if (data.articles) {
        const ar = data.articles;
        const headingEl = document.querySelector('.kfs-article-heading');
        if (headingEl && ar.title) headingEl.textContent = ar.title;

        const excerptEl = document.querySelector('.kfs-article-excerpt');
        if (excerptEl && ar.excerpt) excerptEl.textContent = ar.excerpt;
      }

      // About Us Page (about.html) Dynamic Content
      if (data.aboutPage) {
        const ap = data.aboutPage;
        
        // Page Hero
        const heroTitle = document.getElementById('aboutPageHeroTitle');
        if (heroTitle && ap.heroTitle) heroTitle.textContent = ap.heroTitle;
        const heroSub = document.getElementById('aboutPageHeroSubtitle');
        if (heroSub && ap.heroSubtitle) heroSub.textContent = ap.heroSubtitle;

        // Visual Showcase Tags, Photos & Stamp
        const imgPrim = document.getElementById('aboutImgPrimary');
        if (imgPrim && ap.imgPrimary) {
          const safePrim = sanitizeImageUrl(ap.imgPrimary, '');
          if (safePrim) imgPrim.src = safePrim;
        }
        const imgSec = document.getElementById('aboutImgSecondary');
        if (imgSec && ap.imgSecondary) {
          const safeSec = sanitizeImageUrl(ap.imgSecondary, '');
          if (safeSec) imgSec.src = safeSec;
        }
        const fImg = document.getElementById('aboutFounderImg');
        if (fImg && ap.founderImg) {
          const safeFounder = sanitizeImageUrl(ap.founderImg, '');
          if (safeFounder) fImg.src = safeFounder;
        }
        const tag1 = document.getElementById('aboutImgTag1');
        if (tag1 && ap.imgTag1) tag1.textContent = ap.imgTag1;
        const tag2 = document.getElementById('aboutImgTag2');
        if (tag2 && ap.imgTag2) tag2.textContent = ap.imgTag2;
        const tNum = document.getElementById('aboutTrustNum');
        if (tNum && ap.trustNum) tNum.textContent = ap.trustNum;
        const tLbl = document.getElementById('aboutTrustLbl');
        if (tLbl && ap.trustLbl) tLbl.innerHTML = escapeHtml(ap.trustLbl).replace(/\s+/g, '<br>');
        const fName = document.getElementById('aboutFounderName');
        if (fName && ap.founderName) fName.textContent = ap.founderName;
        const fTitle = document.getElementById('aboutFounderTitle');
        if (fTitle && ap.founderTitle) fTitle.textContent = ap.founderTitle;

        // Content Column
        const eyeText = document.getElementById('aboutEyebrowText');
        if (eyeText && ap.eyebrow) eyeText.textContent = ap.eyebrow;
        const compHeading = document.getElementById('aboutCompanyHeading');
        if (compHeading && ap.heading) compHeading.innerHTML = sanitizeRichHtml(ap.heading);
        const compLead = document.getElementById('aboutCompanyLead');
        if (compLead && ap.lead) compLead.innerHTML = sanitizeRichHtml(ap.lead);
        const compBody = document.getElementById('aboutCompanyBody');
        if (compBody && ap.body) compBody.innerHTML = sanitizeRichHtml(ap.body);

        // 3 Perks
        const p1T = document.getElementById('aboutPerk1Title');
        if (p1T && ap.perk1Title) p1T.textContent = ap.perk1Title;
        const p1D = document.getElementById('aboutPerk1Desc');
        if (p1D && ap.perk1Desc) p1D.textContent = ap.perk1Desc;

        const p2T = document.getElementById('aboutPerk2Title');
        if (p2T && ap.perk2Title) p2T.textContent = ap.perk2Title;
        const p2D = document.getElementById('aboutPerk2Desc');
        if (p2D && ap.perk2Desc) p2D.textContent = ap.perk2Desc;

        const p3T = document.getElementById('aboutPerk3Title');
        if (p3T && ap.perk3Title) p3T.textContent = ap.perk3Title;
        const p3D = document.getElementById('aboutPerk3Desc');
        if (p3D && ap.perk3Desc) p3D.textContent = ap.perk3Desc;

        // Action Buttons
        const btn1 = document.getElementById('aboutPrimaryBtn');
        if (btn1 && ap.btn1Text) {
          const span = btn1.querySelector('span');
          if (span) span.textContent = ap.btn1Text;
        }
        const btn2 = document.getElementById('aboutSecondaryBtn');
        if (btn2 && ap.btn2Text) {
          const span = btn2.querySelector('span');
          if (span) span.textContent = ap.btn2Text;
        }
        const phLink = document.getElementById('aboutPhoneLink');
        if (phLink && ap.phone) {
          const rawP = String(ap.phone).replace(/[^+\d-]/g, '');
          if (/^\+?\d{6,15}$/.test(rawP)) phLink.href = 'tel:' + rawP;
          const span = phLink.querySelector('span');
          if (span) span.textContent = ap.phone;
        }
      }

      // Mission & Vision Section (about.html)
      if (data.missionVision) {
        const mv = data.missionVision;

        const bTag = document.getElementById('mvBannerTagline');
        if (bTag && mv.bannerTagline) bTag.textContent = mv.bannerTagline;
        const bHead = document.getElementById('mvBannerHeading');
        if (bHead && mv.bannerHeading) bHead.textContent = mv.bannerHeading;

        const mBadge = document.getElementById('mvMissionBadge');
        if (mBadge && mv.missionBadge) mBadge.textContent = mv.missionBadge;
        const mTitle = document.getElementById('mvMissionTitle');
        if (mTitle && mv.missionTitle) mTitle.textContent = mv.missionTitle;
        const mState = document.getElementById('mvMissionStatement');
        if (mState && mv.missionStatement) mState.textContent = mv.missionStatement;

        const mP1T = document.getElementById('mvMissionP1Title');
        if (mP1T && mv.missionP1Title) mP1T.textContent = mv.missionP1Title;
        const mP1D = document.getElementById('mvMissionP1Desc');
        if (mP1D && mv.missionP1Desc) mP1D.textContent = mv.missionP1Desc;

        const mP2T = document.getElementById('mvMissionP2Title');
        if (mP2T && mv.missionP2Title) mP2T.textContent = mv.missionP2Title;
        const mP2D = document.getElementById('mvMissionP2Desc');
        if (mP2D && mv.missionP2Desc) mP2D.textContent = mv.missionP2Desc;

        const mP3T = document.getElementById('mvMissionP3Title');
        if (mP3T && mv.missionP3Title) mP3T.textContent = mv.missionP3Title;
        const mP3D = document.getElementById('mvMissionP3Desc');
        if (mP3D && mv.missionP3Desc) mP3D.textContent = mv.missionP3Desc;

        const vBadge = document.getElementById('mvVisionBadge');
        if (vBadge && mv.visionBadge) vBadge.textContent = mv.visionBadge;
        const vTitle = document.getElementById('mvVisionTitle');
        if (vTitle && mv.visionTitle) vTitle.textContent = mv.visionTitle;
        const vState = document.getElementById('mvVisionStatement');
        if (vState && mv.visionStatement) vState.textContent = mv.visionStatement;

        const vP1T = document.getElementById('mvVisionP1Title');
        if (vP1T && mv.visionP1Title) vP1T.textContent = mv.visionP1Title;
        const vP1D = document.getElementById('mvVisionP1Desc');
        if (vP1D && mv.visionP1Desc) vP1D.textContent = mv.visionP1Desc;

        const vP2T = document.getElementById('mvVisionP2Title');
        if (vP2T && mv.visionP2Title) vP2T.textContent = mv.visionP2Title;
        const vP2D = document.getElementById('mvVisionP2Desc');
        if (vP2D && mv.visionP2Desc) vP2D.textContent = mv.visionP2Desc;

        const vP3T = document.getElementById('mvVisionP3Title');
        if (vP3T && mv.visionP3Title) vP3T.textContent = mv.visionP3Title;
        const vP3D = document.getElementById('mvVisionP3Desc');
        if (vP3D && mv.visionP3Desc) vP3D.textContent = mv.visionP3Desc;
      }

      // World-Class Testing Laboratory Section (about.html)
      if (data.testingLab) {
        const lab = data.testingLab;

        const lBadge = document.getElementById('labSectionBadge');
        if (lBadge && lab.badge) lBadge.textContent = lab.badge;
        const lTitle = document.getElementById('labSectionTitle');
        if (lTitle && lab.title) lTitle.innerHTML = sanitizeRichHtml(lab.title);
        const lSub = document.getElementById('labSectionSubtitle');
        if (lSub && lab.subtitle) lSub.textContent = lab.subtitle;

        const labGrid = document.getElementById('labCardsGrid') || document.querySelector('.kfs-lab-grid');
        if (labGrid && Array.isArray(lab.cards)) {
          labGrid.innerHTML = lab.cards.map((card) => {
            const safeImg = card && card.img ? sanitizeImageUrl(card.img, '') : '';
            const safeCap = escapeHtml((card && card.caption) || (card && card.name) || 'KFS Testing Facility');
            const imgMarkup = safeImg
              ? `<img src="${escapeHtml(safeImg)}" alt="${safeCap}" class="kfs-lab-img" loading="lazy">`
              : '';
            return `
              <div class="kfs-lab-card">
                <div class="kfs-lab-img-wrap">
                  <span class="kfs-lab-facility-tag">${escapeHtml((card && card.tag) || '')}</span>
                  ${imgMarkup}
                </div>
                <p class="kfs-lab-caption">${escapeHtml((card && card.caption) || '')}</p>
                <div class="kfs-lab-body">
                  <h3 class="kfs-lab-test-name"><span class="kfs-test-prefix">Test:</span> <span>${escapeHtml((card && card.name) || '')}</span></h3>
                  <div class="kfs-lab-detail-block">
                    <h4 class="kfs-lab-detail-title">What We Measure:</h4>
                    <p class="kfs-lab-detail-desc">${escapeHtml((card && card.measure) || '')}</p>
                  </div>
                  <div class="kfs-lab-detail-block benefit">
                    <h4 class="kfs-lab-detail-title green">Why It Matters To You:</h4>
                    <p class="kfs-lab-detail-desc">${escapeHtml((card && card.benefit) || '')}</p>
                  </div>
                  <div class="kfs-lab-card-footer">
                    <span class="kfs-lab-cert-tag">${escapeHtml((card && card.cert) || '')}</span>
                  </div>
                </div>
              </div>
            `;
          }).join('');
        } else {
          // Legacy 3-card mapping fallback
          [1, 2, 3].forEach((n) => {
            const prefix = `c${n}`;
            const imgEl = document.getElementById(`labCard${n}Img`);
            if (imgEl && lab[`${prefix}Img`]) {
              const safeImg = sanitizeImageUrl(lab[`${prefix}Img`], '');
              if (safeImg) imgEl.src = safeImg;
            }
            const tagEl = document.getElementById(`labCard${n}Tag`);
            if (tagEl && lab[`${prefix}Tag`]) tagEl.textContent = lab[`${prefix}Tag`];
            const capEl = document.getElementById(`labCard${n}Caption`);
            if (capEl && lab[`${prefix}Caption`]) capEl.textContent = lab[`${prefix}Caption`];
            const nameEl = document.getElementById(`labCard${n}Name`);
            if (nameEl && lab[`${prefix}Name`]) nameEl.textContent = lab[`${prefix}Name`];
            const measEl = document.getElementById(`labCard${n}Measure`);
            if (measEl && lab[`${prefix}Measure`]) measEl.textContent = lab[`${prefix}Measure`];
            const benEl = document.getElementById(`labCard${n}Benefit`);
            if (benEl && lab[`${prefix}Benefit`]) benEl.textContent = lab[`${prefix}Benefit`];
            const certEl = document.getElementById(`labCard${n}Cert`);
            if (certEl && lab[`${prefix}Cert`]) certEl.textContent = lab[`${prefix}Cert`];
          });
        }

        // Guarantee
        const guar = document.getElementById('labGuaranteeText');
        if (guar && lab.guarantee) guar.textContent = lab.guarantee;
      }

      // Products We're Offering Section (about.html)
      if (data.aboutOfferHeader) {
        const oh = data.aboutOfferHeader;
        const b = document.getElementById('aboutOfferBadge') || document.querySelector('.kfs-offer-badge span:not(.kfs-offer-badge-dot)');
        if (b && oh.badge) b.textContent = oh.badge;
        const t = document.getElementById('aboutOfferTitle') || document.querySelector('.kfs-offer-title');
        if (t && oh.title) t.innerHTML = sanitizeRichHtml(oh.title);
        const s = document.getElementById('aboutOfferSubtitle') || document.querySelector('.kfs-offer-subtitle');
        if (s && oh.subtitle) s.textContent = oh.subtitle;
      }

      if (data.aboutOfferCards && Array.isArray(data.aboutOfferCards)) {
        const offerGrid = document.getElementById('aboutOfferGrid') || document.querySelector('.kfs-offer-grid');
        if (offerGrid) {
          if (data.aboutOfferCards.length === 0) {
            offerGrid.innerHTML = '';
          } else {
          const offerIcons = {
            mesh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="kfs-offer-svg"><rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="3" x2="15" y2="21"></line><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line></svg>`,
            chainlink: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="kfs-offer-svg"><polygon points="12 2 22 12 12 22 2 12"></polygon><polygon points="12 6 18 12 12 18 6 12"></polygon></svg>`,
            barbed: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="kfs-offer-svg"><line x1="2" y1="12" x2="22" y2="12"></line><path d="M7 8l3 4-3 4"></path><path d="M14 8l3 4-3 4"></path><circle cx="10" cy="12" r="1.5"></circle><circle cx="17" cy="12" r="1.5"></circle></svg>`,
            hybrid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="kfs-offer-svg"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>`
          };

          offerGrid.innerHTML = data.aboutOfferCards.map(c => {
            const iconSvg = offerIcons[c.iconType] || offerIcons.mesh;
            const safeLinkText = escapeHtml(c.linkText || 'View Details');
            const safeLinkUrl = escapeHtml(sanitizeUrl(c.linkUrl, 'products.html'));
            return `
            <div class="kfs-offer-card">
              <div class="kfs-offer-icon-wrapper">
                <div class="kfs-offer-icon-circle">
                  ${iconSvg}
                </div>
              </div>
              <h3 class="kfs-offer-card-title">${escapeHtml(c.title || '')}</h3>
              <p class="kfs-offer-card-desc">
                ${escapeHtml(c.desc || '')}
              </p>
              <div class="kfs-offer-card-footer">
                <span class="kfs-offer-spec-pill">${escapeHtml(c.spec || '')}</span>
                <a href="${safeLinkUrl}" class="kfs-offer-link">
                  <span>${safeLinkText}</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </a>
              </div>
            </div>`;
          }).join('');
          }
        }
      }

      // Products Page (products.html) Dynamic Content
      if (data.productsPageHero) {
        const pph = data.productsPageHero;
        const heroT = document.getElementById('prodPageHeroTitle');
        if (heroT && pph.heroTitle) heroT.textContent = pph.heroTitle;
        const heroS = document.getElementById('prodPageHeroSubtitle');
        if (heroS && pph.heroSubtitle) heroS.textContent = pph.heroSubtitle;
        const catB = document.getElementById('prodCatalogBadge');
        if (catB && pph.catBadge) catB.textContent = pph.catBadge;
        const catT = document.getElementById('prodCatalogTitle');
        if (catT && pph.catTitle) catT.innerHTML = sanitizeRichHtml(pph.catTitle);
        const catD = document.getElementById('prodCatalogDesc');
        if (catD && pph.catDesc) catD.textContent = pph.catDesc;
      }

      if (data.productsCatalog && Array.isArray(data.productsCatalog)) {
        const pGrid = document.getElementById('kfsProductsGrid');
        if (pGrid) {
          if (data.productsCatalog.length === 0) {
            pGrid.innerHTML = '';
          } else {
            pGrid.innerHTML = data.productsCatalog.map(item => {
            const catsStr = Array.isArray(item.categories)
              ? item.categories.map(c => String(c).replace(/[^a-zA-Z0-9_-]/g, '')).filter(Boolean).join(' ')
              : 'farm';
            const specs = Array.isArray(item.specs) ? item.specs : [];
            const specsHtml = specs.filter(s => s && (s.lbl || s.val)).map(s => `
                <div class="kfs-spec-row">
                  <span class="kfs-spec-lbl">${escapeHtml(s.lbl || '')}</span>
                  <span class="kfs-spec-val">${escapeHtml(s.val || '')}</span>
                </div>`).join('');

            const safeProdImg = escapeHtml(sanitizeImageUrl(item.img, 'assets/images/about/weld-mesh-kfs.jpg?v=3'));
            const safeQuoteUrl = escapeHtml(sanitizeUrl(item.quoteUrl, 'quote.html'));
            return `
          <article class="kfs-showcase-card" data-category="${escapeHtml(catsStr)}">
            <div class="kfs-showcase-img-wrap">
              <span class="kfs-showcase-tag">${escapeHtml(item.tag || '')}</span>
              <span class="kfs-showcase-badge-pill">${escapeHtml(item.pill || '')}</span>
              <img src="${safeProdImg}" alt="${escapeHtml(item.title || 'KFS Product')}" class="kfs-showcase-img" loading="lazy">
            </div>
            <div class="kfs-showcase-body">
              <span class="kfs-showcase-cat">${escapeHtml(item.catLabel || '')}</span>
              <h3 class="kfs-showcase-title">${escapeHtml(item.title || '')}</h3>
              <p class="kfs-showcase-desc">
                ${escapeHtml(item.desc || '')}
              </p>
              <div class="kfs-showcase-specs">
                ${specsHtml}
              </div>
              <div class="kfs-showcase-actions">
                <a href="${safeQuoteUrl}" class="kfs-action-quote-btn">
                  <span>Get Fencing Quote</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                </a>
                <a href="tel:+919996825393" class="kfs-action-call-btn" title="Call Helpline for ${escapeHtml(item.pill || 'Product')}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                  </svg>
                </a>
              </div>
            </div>
          </article>`;
          }).join('');
          }

          // Update filter pill counts dynamically
          const filterBar = document.getElementById('kfsFilterBar');
          if (filterBar) {
            const counts = { all: data.productsCatalog.length, farm: 0, solar: 0, mesh: 0, gates: 0 };
            data.productsCatalog.forEach(item => {
              const cs = Array.isArray(item.categories) ? item.categories : [];
              ['farm', 'solar', 'mesh', 'gates'].forEach(k => {
                if (cs.includes(k)) counts[k] += 1;
              });
            });
            filterBar.querySelectorAll('.kfs-filter-btn').forEach(btn => {
              const f = btn.getAttribute('data-filter');
              const cntEl = btn.querySelector('.filter-count');
              if (cntEl && typeof counts[f] === 'number') {
                cntEl.textContent = String(counts[f]);
              }
            });
            const activeBtn = filterBar.querySelector('.kfs-filter-btn.active');
            const activeFilter = activeBtn ? activeBtn.getAttribute('data-filter') : 'all';
            applyProductFilter(activeFilter || 'all');
          }
        }
      }

      if (data.productsStandards) {
        const st = data.productsStandards;
        const sB = document.getElementById('prodStandardsBadge');
        if (sB && st.badge) sB.textContent = st.badge;
        const sT = document.getElementById('prodStandardsTitle');
        if (sT && st.title) sT.textContent = st.title;
        const sD = document.getElementById('prodStandardsDesc');
        if (sD && st.desc) sD.textContent = st.desc;

        [1, 2, 3, 4].forEach(num => {
          const tEl = document.getElementById(`prodStd${num}Title`);
          const dEl = document.getElementById(`prodStd${num}Desc`);
          if (tEl && st[`p${num}Title`]) tEl.textContent = st[`p${num}Title`];
          if (dEl && st[`p${num}Desc`]) dEl.textContent = st[`p${num}Desc`];
        });
      }

      if (data.productsCta) {
        const pc = data.productsCta;
        const cB = document.getElementById('prodCustomBadge');
        if (cB && pc.badge) cB.textContent = pc.badge;
        const cT = document.getElementById('prodCustomTitle');
        if (cT && pc.title) cT.textContent = pc.title;
        const cD = document.getElementById('prodCustomDesc');
        if (cD && pc.desc) cD.textContent = pc.desc;
        const btn1 = document.getElementById('prodCustomBtn1');
        if (btn1) {
          const s1 = btn1.querySelector('span');
          if (s1 && pc.btn1Text) s1.textContent = pc.btn1Text;
          if (pc.btn1Link) {
            const safePc1 = sanitizeUrl(pc.btn1Link, '');
            if (safePc1) btn1.href = safePc1;
          }
        }
        const btn2 = document.getElementById('prodCustomBtn2');
        if (btn2) {
          const s2 = btn2.querySelector('span');
          if (s2 && pc.btn2Text) s2.textContent = pc.btn2Text;
          if (pc.btn2Link) {
            const safePc2 = sanitizeUrl(pc.btn2Link, '');
            if (safePc2) btn2.href = safePc2;
          }
        }
      }

      // Contact Us Page (contact.html) Dynamic Content
      if (data.contactPageHero) {
        const ch = data.contactPageHero;
        const hTitle = document.getElementById('contactHeroTitle');
        if (hTitle && ch.heroTitle) hTitle.textContent = ch.heroTitle;
        const hSub = document.getElementById('contactHeroSubtitle');
        if (hSub && ch.heroSubtitle) hSub.textContent = ch.heroSubtitle;

        [1, 2, 3, 4].forEach(num => {
          const link = document.getElementById(`contactQC${num}Link`);
          const title = document.getElementById(`contactQC${num}Title`);
          const desc = document.getElementById(`contactQC${num}Desc`);
          const val = document.getElementById(`contactQC${num}Val`);
          if (link && ch[`qc${num}Link`]) {
            const safeQcLink = sanitizeUrl(ch[`qc${num}Link`], '');
            if (safeQcLink) link.href = safeQcLink;
          }
          if (title && ch[`qc${num}Title`]) title.textContent = ch[`qc${num}Title`];
          if (desc && ch[`qc${num}Desc`]) desc.textContent = ch[`qc${num}Desc`];
          if (val && ch[`qc${num}Val`]) val.textContent = ch[`qc${num}Val`];
        });
      }

      if (data.contactPageMap) {
        const cm = data.contactPageMap;
        const iframe = document.getElementById('contactMapIframe');
        const safeMapEmbed = sanitizeMapEmbedUrl(cm.embedUrl);
        if (iframe && safeMapEmbed && iframe.src !== safeMapEmbed) iframe.src = safeMapEmbed;
        const pTitle = document.getElementById('contactMapPinTitle');
        if (pTitle && cm.pinTitle) pTitle.textContent = cm.pinTitle;
        const pSub = document.getElementById('contactMapPinSub');
        if (pSub && cm.pinSub) pSub.textContent = cm.pinSub;
        const rVal = document.getElementById('contactMapRatingVal');
        if (rVal && cm.ratingVal) rVal.textContent = cm.ratingVal;
        const rCnt = document.getElementById('contactMapRatingCount');
        if (rCnt && cm.ratingCount) rCnt.textContent = cm.ratingCount;
        const openBtn = document.getElementById('contactMapOpenBtn');
        if (openBtn && cm.openUrl) {
          const safeMapOpen = sanitizeUrl(cm.openUrl, '');
          if (safeMapOpen) openBtn.href = safeMapOpen;
        }
      }

      if (data.contactPageDetails) {
        const cd = data.contactPageDetails;
        const fHead = document.getElementById('contactFormHeading');
        if (fHead && cd.formHeading) fHead.textContent = cd.formHeading;
        const fSub = document.getElementById('contactFormSubtext');
        if (fSub && cd.formSubtext) fSub.textContent = cd.formSubtext;
        const fBtn = document.getElementById('contactFormSubmitBtn');
        if (fBtn && cd.formBtnText) {
          const span = fBtn.querySelector('span');
          if (span) span.textContent = cd.formBtnText;
        }

        const addrEl = document.getElementById('contactInfoAddressVal');
        if (addrEl && cd.addressHtml) addrEl.innerHTML = sanitizeRichHtml(cd.addressHtml);

        const p1 = document.getElementById('contactInfoPhone1');
        if (p1 && cd.phone1) {
          p1.textContent = cd.phone1;
          const cleanP1 = String(cd.phone1).replace(/[^+\d-]/g, '');
          if (/^\+?\d{6,15}$/.test(cleanP1)) p1.href = 'tel:' + cleanP1;
        }
        const p2 = document.getElementById('contactInfoPhone2');
        if (p2 && cd.phone2) {
          p2.textContent = cd.phone2;
          const cleanP2 = String(cd.phone2).replace(/[^+\d-]/g, '');
          if (/^\+?\d{6,15}$/.test(cleanP2)) p2.href = 'tel:' + cleanP2;
        }
        const em = document.getElementById('contactInfoEmailLink');
        if (em && cd.email) {
          const cleanCdEmail = String(cd.email).replace(/[\u0000-\u0020\u007F<>"]/g, '').trim();
          em.textContent = cleanCdEmail;
          if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanCdEmail)) em.href = 'mailto:' + cleanCdEmail;
        }
        const hm = document.getElementById('contactInfoHoursMain');
        if (hm && cd.hoursMain) hm.textContent = cd.hoursMain;
        const hh = document.getElementById('contactInfoHoursHappy');
        if (hh && cd.hoursHappy) hh.textContent = cd.hoursHappy;

        const fb = document.getElementById('contactSocialFb');
        if (fb && cd.fb) {
          const sFb = sanitizeUrl(cd.fb, '');
          if (sFb) fb.href = sFb;
        }
        const ig = document.getElementById('contactSocialIg');
        if (ig && cd.ig) {
          const sIg = sanitizeUrl(cd.ig, '');
          if (sIg) ig.href = sIg;
        }
        const yt = document.getElementById('contactSocialYt');
        if (yt && cd.yt) {
          const sYt = sanitizeUrl(cd.yt, '');
          if (sYt) yt.href = sYt;
        }
        const wa = document.getElementById('contactSocialWa');
        if (wa && cd.wa) {
          const sWa = sanitizeUrl(cd.wa, '');
          if (sWa) wa.href = sWa;
        }
      }

      // Footer
      if (data.footer) {
        const f = data.footer;
        const missionEl = document.querySelector('.kfs-footer-mission');
        if (missionEl && f.mission) missionEl.textContent = f.mission;

        const copyEl = document.querySelector('.kfs-copyright');
        if (copyEl && f.copyright) {
          copyEl.innerHTML = `${escapeHtml(f.copyright)} | <a href="admin.html" style="color:#facc15;font-weight:600;margin-left:8px;" title="Website Section Editor">Admin Panel ⚙️</a>`;
        }
      }

      // Dynamic Primary & Secondary Phone Synchronization Across All 5 Public Pages
      const primaryPhone = ((data.contact && data.contact.phone1) || (data.contactPageDetails && data.contactPageDetails.phone1) || '').trim();
      const secondaryPhone = ((data.contact && data.contact.phone2) || (data.contactPageDetails && data.contactPageDetails.phone2) || '').trim();
      const cleanTel1 = primaryPhone ? sanitizeTelNumber(primaryPhone) : null;
      const cleanTel2 = secondaryPhone ? sanitizeTelNumber(secondaryPhone) : null;

      if (cleanTel1 || cleanTel2) {
        document.querySelectorAll('a[href^="tel:"]').forEach(a => {
          if (a.closest('#team') || a.closest('.kfs-team-section')) return;

          if (!a.dataset || !a.dataset.kfsPhoneSlot) {
            const initHref = (a.getAttribute ? (a.getAttribute('href') || '') : '') || a.href || '';
            const initTxt = (a.textContent || '').replace(/\s+/g, '');
            const isSecondary = a.id === 'contactInfoPhone2' || initHref.includes('9991312539') || initTxt.includes('9991312539');
            if (a.dataset) a.dataset.kfsPhoneSlot = isSecondary ? 'secondary' : 'primary';
          }

          const slot = (a.dataset && a.dataset.kfsPhoneSlot) || (a.id === 'contactInfoPhone2' ? 'secondary' : 'primary');

          if (slot === 'secondary' && cleanTel2) {
            a.href = 'tel:' + cleanTel2;
            a.textContent = secondaryPhone;
            return;
          }

          if (slot === 'primary' && cleanTel1) {
            if (a.id === 'aboutPhoneLink' && data.aboutPage && data.aboutPage.phone && !isDefaultLegacyPhone(data.aboutPage.phone)) {
              return;
            }
            if (a.classList && a.classList.contains('kfs-cta-phone-btn') && data.cta && data.cta.btn2Link && !isDefaultLegacyPhone(data.cta.btn2Link)) {
              return;
            }
            if (a.id === 'prodCustomBtn2' && data.productsCta && data.productsCta.btn2Link && !isDefaultLegacyPhone(data.productsCta.btn2Link)) {
              return;
            }
            if (a.id === 'contactQC1Link' && data.contactPageHero && data.contactPageHero.qc1Link && !isDefaultLegacyPhone(data.contactPageHero.qc1Link)) {
              return;
            }

            a.href = 'tel:' + cleanTel1;

            if (a.classList && a.classList.contains('kfs-action-call-btn')) {
              return;
            }

            const helplineNum = a.querySelector ? a.querySelector('.kfs-helpline-num') : null;
            if (helplineNum) {
              helplineNum.textContent = primaryPhone;
              return;
            }

            if (a.id === 'contactQC1Link') {
              const qc1Val = document.getElementById('contactQC1Val');
              if (qc1Val) qc1Val.textContent = primaryPhone;
              return;
            }

            const innerSpan = a.querySelector ? a.querySelector('span') : null;
            if (a.classList && a.classList.contains('kfs-cta-phone-btn') && innerSpan) {
              const existingCtaTxt = data.cta && data.cta.btn2Text;
              if (!existingCtaTxt || isDefaultLegacyPhone(existingCtaTxt) || (innerSpan.textContent && innerSpan.textContent.trim().startsWith('Call '))) {
                innerSpan.textContent = `Call ${primaryPhone}`;
              }
              return;
            }

            if (a.id === 'prodCustomBtn2' && innerSpan) {
              const existingProdTxt = data.productsCta && data.productsCta.btn2Text;
              if (!existingProdTxt || isDefaultLegacyPhone(existingProdTxt) || (innerSpan.textContent && innerSpan.textContent.includes('Talk to Engineer'))) {
                innerSpan.textContent = `Talk to Engineer (${primaryPhone})`;
              }
              return;
            }

            if (innerSpan && ((a.classList && a.classList.contains('kfs-footer-btn-secondary')) || a.id === 'aboutPhoneLink')) {
              innerSpan.textContent = primaryPhone;
              return;
            }

            a.textContent = primaryPhone;
          }
        });
      }
    } catch (err) {
      console.warn('Dynamic content sync notice:', err);
    }
  }

  // Execute sync on page load
  applyKfsDynamicContent();

  // Real-time cross-tab sync when Admin Dashboard saves changes
  window.addEventListener('storage', (e) => {
    if (e.key === 'kfs_site_data') {
      applyKfsDynamicContent();
    }
  });
});
