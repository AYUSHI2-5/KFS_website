/**
 * KFS Admin Dashboard - Content Management Script
 * 100% Vanilla JavaScript - Real-time sync with Homepage Sections
 */

document.addEventListener('DOMContentLoaded', () => {
  // Client-side session guard (NOTE: Frontend-only auth is NOT production-grade security for sensitive data)
  const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
  const authFlag = sessionStorage.getItem('kfs_admin_authenticated') === 'true';
  const loginAt = Number(sessionStorage.getItem('kfs_admin_login_at') || 0);
  const isExpired = loginAt > 0 && (Date.now() - loginAt) > SESSION_TTL_MS;

  if (!authFlag || isExpired) {
    sessionStorage.removeItem('kfs_admin_authenticated');
    sessionStorage.removeItem('kfs_admin_email');
    sessionStorage.removeItem('kfs_admin_login_at');
    if (typeof window.location.replace === 'function') {
      window.location.replace('admin.html');
    } else {
      window.location.href = 'admin.html';
    }
    return;
  }

  const userEmail = sessionStorage.getItem('kfs_admin_email') || 'Administrator';
  const userEmailDisplay = document.getElementById('userEmailDisplay');
  if (userEmailDisplay) {
    userEmailDisplay.textContent = userEmail;
  }

  // Logout handling
  const dirtyForms = new Set();
  const btnLogout = document.getElementById('btnLogout');
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      const logoutMsg = dirtyForms.size > 0
        ? 'You have unsaved changes. Are you sure you want to log out of the KFS Admin Dashboard?'
        : 'Are you sure you want to log out of the KFS Admin Dashboard?';
      if (confirm(logoutMsg)) {
        dirtyForms.clear();
        sessionStorage.removeItem('kfs_admin_authenticated');
        sessionStorage.removeItem('kfs_admin_email');
        sessionStorage.removeItem('kfs_admin_login_at');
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

  // Shared Input Validation & Safe Storage / Dirty Tracking Helpers (Phase 3 & 6)
  const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024;
  const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);

  function markFormDirty(formOrEl) {
    if (!isDashboardInitialized || !formOrEl) return;
    const form = (formOrEl.tagName === 'FORM' ? formOrEl : (formOrEl.closest ? formOrEl.closest('form.editor-form') : null));
    if (form && form.id) {
      dirtyForms.add(form.id);
    }
  }

  function clearFormDirty(formOrId) {
    const id = typeof formOrId === 'string' ? formOrId : (formOrId && formOrId.id);
    if (id) dirtyForms.delete(id);
  }

  function confirmResetWithDirtyCheck(formId, defaultMessage) {
    const msg = dirtyForms.has(formId)
      ? `You have unsaved changes in this section. ${defaultMessage}`
      : defaultMessage;
    return confirm(msg);
  }

  function isQuotaExceededError(err) {
    if (!err) return false;
    return (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014 ||
      /quota/i.test(String(err.message || ''))
    );
  }

  function writeSiteDataSafe(siteData) {
    const rawBefore = localStorage.getItem('kfs_site_data');
    try {
      localStorage.setItem('kfs_site_data', JSON.stringify(siteData));
      return true;
    } catch (err) {
      console.error('Error saving kfs_site_data:', err);
      try {
        if (rawBefore === null) {
          localStorage.removeItem('kfs_site_data');
        } else if (localStorage.getItem('kfs_site_data') !== rawBefore) {
          localStorage.setItem('kfs_site_data', rawBefore);
        }
      } catch (e) {}
      if (isQuotaExceededError(err)) {
        showToast('Storage quota exceeded! Data not saved and existing settings are preserved. Please reduce image sizes before saving.', false);
      } else {
        showToast('Failed to save data due to browser storage error. Previous settings preserved.', false);
      }
      return false;
    }
  }

  function applyFormMaxLengthConstraints(scopeRoot = document) {
    if (!scopeRoot || !scopeRoot.querySelectorAll) return;
    const forms = scopeRoot.matches && scopeRoot.matches('form.editor-form')
      ? [scopeRoot]
      : Array.from(scopeRoot.querySelectorAll('form.editor-form'));

    forms.forEach(form => {
      const fields = form.querySelectorAll('input, textarea');
      fields.forEach(el => {
        if (!el || (el.getAttribute && el.getAttribute('maxlength'))) return;
        const tag = (el.tagName || '').toLowerCase();
        const type = (el.getAttribute ? (el.getAttribute('type') || 'text') : 'text').toLowerCase();
        if (tag === 'input' && (type === 'hidden' || type === 'file' || type === 'checkbox' || type === 'radio')) return;

        const ident = `${el.id || ''} ${el.className || ''}`.toLowerCase();
        let limit = 240;
        if (tag === 'textarea') {
          limit = 1500;
        } else if (ident.includes('phone')) {
          limit = 24;
        } else if (type === 'email' || ident.includes('email')) {
          limit = 120;
        } else if (ident.includes('video_ids')) {
          limit = 1000;
        } else if (ident.includes('embed') || ident.includes('link') || ident.includes('url') || ident.includes('social_')) {
          limit = 600;
        } else if (ident.includes('badge') || ident.includes('tag') || ident.includes('pill') || ident.includes('stat') || ident.includes('spec') || ident.includes('read') || ident.includes('trust_num')) {
          limit = 120;
        }
        if (typeof el.setAttribute === 'function') {
          el.setAttribute('maxlength', String(limit));
        }
      });
    });
  }

  function validatePhoneFieldValue(rawPhone, required = true) {
    const val = (rawPhone || '').trim();
    if (!val) return required ? 'Please enter a valid telephone number.' : null;
    if (!/^[+\d\s().-]+$/.test(val)) {
      return 'Phone number contains invalid characters. Use digits, +, spaces, dashes, or parentheses.';
    }
    const digits = val.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      return 'Please enter a valid 10 to 15 digit phone number (e.g. +91 99968 25393).';
    }
    return null;
  }

  function validateUrlFieldValue(rawUrl, options = {}) {
    const { required = true, mode = 'relative' } = options;
    const val = (rawUrl || '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!val) return required ? 'Please enter a valid URL or link.' : null;
    if (/^(javascript|vbscript|file):/i.test(val)) {
      return 'Unsafe URL protocol (javascript:/vbscript:/file:) is not allowed.';
    }
    if (mode === 'image') {
      if (/^data:image\/(png|jpeg|jpg|webp|gif|avif|bmp|ico);base64,[A-Za-z0-9+/=\s]+$/i.test(val)) {
        return null;
      }
      if (/^data:/i.test(val)) {
        return 'Only raster image data URIs (PNG/JPG/WebP/GIF) are allowed.';
      }
      if (/\s/.test(val)) return 'Image path or URL must not contain spaces.';
      if (val.startsWith('/') || val.startsWith('./') || val.startsWith('../') || /^[a-zA-Z0-9_-]+\//.test(val)) {
        return null;
      }
      try {
        const parsed = new URL(val);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return null;
      } catch (e) {}
      return 'Please enter a valid image URL (https://...) or asset path.';
    }
    if (/^data:/i.test(val)) {
      return 'data: URLs are not allowed for links or buttons.';
    }
    if (mode === 'mapEmbed') {
      try {
        const parsed = new URL(val);
        if (parsed.protocol !== 'https:') return 'Map embed URL must start with https://.';
        const host = parsed.hostname.toLowerCase();
        const allowedHosts = new Set(['www.google.com', 'maps.google.com', 'maps.google.co.in', 'www.openstreetmap.org']);
        if (!allowedHosts.has(host) || (host === 'www.google.com' && !parsed.pathname.startsWith('/maps'))) {
          return 'Map embed URL must be an official Google Maps (/maps/...) or OpenStreetMap https:// embed URL.';
        }
        return null;
      } catch (e) {
        return 'Please enter a valid Google Maps https:// embed URL.';
      }
    }
    if (mode === 'http') {
      if (/\s/.test(val)) return 'URL must not contain spaces.';
      try {
        const parsed = new URL(val);
        if ((parsed.protocol === 'https:' || parsed.protocol === 'http:') && parsed.hostname) {
          return null;
        }
      } catch (e) {}
      return 'Please enter a valid full URL starting with https:// or http://.';
    }
    // mode === 'relative': allow http(s), valid tel:, valid mailto:, #anchor, or clean relative path
    if (/\s/.test(val)) return 'Link URL must not contain spaces.';
    if (val.startsWith('tel:')) {
      return validatePhoneFieldValue(val.slice(4), true);
    }
    if (val.startsWith('mailto:')) {
      const emailPart = val.slice(7).split('?')[0].trim();
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailPart) ? null : 'Please enter a valid mailto: email address.';
    }
    if (val.startsWith('#') || val.startsWith('/') || val.startsWith('./') || val.startsWith('../')) {
      return null;
    }
    try {
      const parsed = new URL(val, 'https://kfs.local');
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return null;
      }
    } catch (e) {}
    return 'Please enter a valid URL (https://..., relative page like quote.html, #section, tel:, or mailto:).';
  }

  const KFS_CHANNEL_VIDEO_IDS = ['BuRAsuNkax8', 'gIL5VHYfMAQ', 'rLYg2Zh5vYA', 'GdhzlTfdKYI', 'f8j5Wp8esp0', '31TWBnHx5gw', 'AmBJi4CBSKg', 'x96rri6uQXQ', 'EAXM16ErRpM', 'RBrbAmAR5y0', 'hJAe_7YMeRg', 'kHMavriVy08'];

  function isKfsChannelUrl(rawEntry) {
    const val = (rawEntry || '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!val) return false;
    const candidate = /^(www\.|youtube\.com|m\.youtube\.com)/i.test(val) ? `https://${val}` : val;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
      const host = parsed.hostname.toLowerCase();
      if (host !== 'youtube.com' && host !== 'www.youtube.com' && host !== 'm.youtube.com') return false;
      return /^\/@kissanfencingsolutions(?:\/(?:videos|shorts|streams|featured)?)?\/?$/i.test(parsed.pathname);
    } catch (e) {
      return false;
    }
  }

  function extractYouTubeVideoId(rawEntry) {
    const val = (rawEntry || '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!val) return null;
    if (/^(javascript|vbscript|data|file):/i.test(val)) return null;
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(val)) return val;

    const candidateUrl = /^(www\.|youtube\.com|m\.youtube\.com|music\.youtube\.com|youtu\.be|youtube-nocookie\.com)/i.test(val)
      ? `https://${val}`
      : val;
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

  function validateYouTubeVideoList(rawIds) {
    const val = (rawIds || '').trim();
    if (!val) return null;
    const parts = val.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
    for (const item of parts) {
      if (isKfsChannelUrl(item)) continue;
      if (!extractYouTubeVideoId(item)) {
        return `Invalid YouTube link or Video ID "${item}". Paste YouTube video links, https://www.youtube.com/@KissanFencingSolutions, or Video IDs separated by commas.`;
      }
    }
    return null;
  }

  function validateEditorForm(formOrId, customChecks = []) {
    const form = typeof formOrId === 'string' ? document.getElementById(formOrId) : formOrId;
    if (!form) return true;

    const controls = form.querySelectorAll ? form.querySelectorAll('input, textarea, select') : [];
    controls.forEach(ctrl => {
      if (typeof ctrl.setCustomValidity === 'function') ctrl.setCustomValidity('');
    });

    let firstErr = null;
    customChecks.forEach(rule => {
      if (!rule || !rule.el || typeof rule.check !== 'function') return;
      const err = rule.check(rule.el.value || '');
      if (typeof rule.el.setCustomValidity === 'function') {
        rule.el.setCustomValidity(err || '');
      }
      if (err && !firstErr) {
        firstErr = { el: rule.el, message: err };
      }
    });

    if (typeof form.reportValidity === 'function') {
      const isNativeValid = form.reportValidity();
      if (!isNativeValid || firstErr) {
        if (firstErr && firstErr.el && typeof firstErr.el.focus === 'function') {
          try {
            firstErr.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            firstErr.el.focus();
          } catch (e) {}
        }
        showToast(firstErr ? firstErr.message : 'Please fix highlighted required or invalid fields before saving.', false);
        return false;
      }
      return true;
    }

    // Fallback check when running inside headless test runtimes without form.reportValidity
    if (firstErr) {
      showToast(firstErr.message, false);
      return false;
    }
    for (const ctrl of Array.from(controls)) {
      if (ctrl.required && !(ctrl.value || '').trim()) {
        showToast('Please fill in all required fields before saving.', false);
        return false;
      }
      if (ctrl.type === 'email' && (ctrl.value || '').trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ctrl.value.trim())) {
        showToast('Please enter a valid email address.', false);
        return false;
      }
    }
    return true;
  }

  document.addEventListener('input', (e) => {
    if (e.target && typeof e.target.setCustomValidity === 'function') {
      e.target.setCustomValidity('');
    }
    if (e.target && e.target.closest && e.target.closest('form.editor-form') && (e.target.type || '').toLowerCase() !== 'file') {
      markFormDirty(e.target);
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target && typeof e.target.setCustomValidity === 'function') {
      e.target.setCustomValidity('');
    }
    if (e.target && e.target.closest && e.target.closest('form.editor-form') && (e.target.type || '').toLowerCase() !== 'file') {
      markFormDirty(e.target);
    }
  });

  // Shared client-side image compression & upload helper (fits comfortably inside localStorage)
  function compressAndReadImageFile(file, onComplete, maxDim = 900, quality = 0.82) {
    if (!file || !file.type || !ALLOWED_IMAGE_MIMES.has(String(file.type).toLowerCase())) {
      showToast('Invalid image format. Please select a JPG, PNG, WebP, or GIF image.', false);
      return false;
    }

    if (typeof file.size === 'number' && file.size > MAX_IMAGE_UPLOAD_BYTES) {
      showToast('Image file exceeds the 5 MB maximum upload limit. Please select a smaller image.', false);
      return false;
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
    return true;
  }

  function updateUploadBoxDisplay(box, srcValue, fallbackSrc) {
    if (!box) return;
    const prev = box.querySelector('.image-upload-preview');
    const status = box.querySelector('.image-upload-status');
    const defSrc = fallbackSrc !== undefined ? fallbackSrc : (box.getAttribute('data-default-src') || '');
    const isExplicitlyRemoved = srcValue === '';
    const finalSrc = isExplicitlyRemoved ? (defSrc || 'assets/images/kfs-logo.png') : (srcValue || defSrc);

    if (prev) {
      if (finalSrc) prev.src = finalSrc;
      prev.style.opacity = isExplicitlyRemoved ? '0.3' : '1';
    }
    if (status) {
      if (isExplicitlyRemoved) {
        status.textContent = 'Image removed (click Save to apply)';
      } else if (srcValue && srcValue.startsWith('data:image')) {
        status.textContent = '✓ Custom uploaded photo ready (click Save to apply)';
      } else if (srcValue && /^https?:\/\//i.test(srcValue)) {
        const cleanUrlName = srcValue.split('/').pop().split('?')[0] || 'remote image';
        status.textContent = `Linked image: ${cleanUrlName}`;
      } else {
        const cleanName = (finalSrc || 'default.jpg').split('/').pop().split('?')[0];
        status.textContent = `Default: ${cleanName}`;
      }
    }
  }

  function setStaticUploadInput(inputId, srcValue) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.value = srcValue !== undefined && srcValue !== null ? String(srcValue) : '';
    if (inp.value === '') {
      inp.dataset.removed = 'true';
    } else {
      delete inp.dataset.removed;
    }
    const box = inp.closest('[data-upload-widget]');
    if (box) {
      updateUploadBoxDisplay(box, inp.value);
    }
  }

  function wireImageUploadWidget(box, valueInput, opts = {}) {
    if (!box || !valueInput) return;
    const defSrc = opts.defaultSrc !== undefined ? opts.defaultSrc : (box.getAttribute('data-default-src') || '');
    const fileInp = box.querySelector('input[type="file"]');
    const actionsRow = box.querySelector('.image-upload-actions');
    const resetBtn = box.querySelector('.btn-reset-photo');
    let removeBtn = box.querySelector('.btn-remove-photo');

    if (!removeBtn && actionsRow) {
      removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn-remove-photo';
      removeBtn.textContent = 'Remove';
      actionsRow.appendChild(removeBtn);
    }

    if (fileInp && !fileInp.dataset.wired) {
      fileInp.dataset.wired = 'true';
      fileInp.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const accepted = compressAndReadImageFile(file, (dataUrl) => {
          delete valueInput.dataset.removed;
          valueInput.value = dataUrl;
          updateUploadBoxDisplay(box, dataUrl, defSrc);
          markFormDirty(box);
          if (typeof opts.onChange === 'function') opts.onChange(dataUrl);
          showToast(opts.uploadToast || `✓ Image "${file.name}" uploaded! Click Save to update live site.`);
        });
        if (!accepted) {
          fileInp.value = '';
        }
      });
    }

    if (resetBtn && !resetBtn.dataset.wired) {
      resetBtn.dataset.wired = 'true';
      resetBtn.addEventListener('click', () => {
        const nextDefault = typeof opts.getDefaultSrc === 'function' ? opts.getDefaultSrc() : defSrc;
        delete valueInput.dataset.removed;
        valueInput.value = nextDefault;
        if (fileInp) fileInp.value = '';
        updateUploadBoxDisplay(box, nextDefault, nextDefault);
        markFormDirty(box);
        if (typeof opts.onChange === 'function') opts.onChange(nextDefault);
        showToast(opts.resetToast || '↺ Image restored to default. Click Save to apply.');
      });
    }

    if (removeBtn && !removeBtn.dataset.wired) {
      removeBtn.dataset.wired = 'true';
      removeBtn.addEventListener('click', () => {
        valueInput.value = '';
        valueInput.dataset.removed = 'true';
        if (fileInp) fileInp.value = '';
        updateUploadBoxDisplay(box, '', defSrc);
        markFormDirty(box);
        if (typeof opts.onChange === 'function') opts.onChange('');
        showToast('✓ Image removed. Click Save to apply.');
      });
    }
  }

  function initStaticImageUploadWidgets() {
    const widgets = document.querySelectorAll('[data-upload-widget]');
    widgets.forEach(box => {
      const targetId = box.getAttribute('data-target-input');
      const defSrc = box.getAttribute('data-default-src') || '';
      const hiddenInp = targetId ? document.getElementById(targetId) : null;
      wireImageUploadWidget(box, hiddenInp, { defaultSrc: defSrc });
    });
  }

  // Sidebar Tab Switching & Single-Section Stepper Navigation
  const navItems = document.querySelectorAll('.nav-section-item');
  const sections = document.querySelectorAll('.editor-section');
  let isDashboardInitialized = false;
  const activeSectionIndexByPage = new Map();
  const PAGE_SEQUENCE = ['page-home', 'page-about', 'page-products', 'page-contact', 'page-quotes'];
  const PAGE_DISPLAY_NAMES = {
    'page-home': 'Home Page',
    'page-about': 'About Us Page',
    'page-products': 'Products Page',
    'page-contact': 'Contact Us Page',
    'page-quotes': 'Quote & Leads'
  };

  function hasPageUnsavedChanges(pageEl) {
    if (!pageEl || dirtyForms.size === 0) return false;
    const pageForms = pageEl.querySelectorAll ? pageEl.querySelectorAll('form.editor-form') : [];
    for (const f of Array.from(pageForms)) {
      if (f && f.id && dirtyForms.has(f.id)) return true;
    }
    return false;
  }

  function hasBlockUnsavedChanges(blockEl) {
    if (!blockEl || dirtyForms.size === 0) return false;
    const blockForms = blockEl.querySelectorAll ? blockEl.querySelectorAll('form.editor-form') : [];
    for (const f of Array.from(blockForms)) {
      if (f && f.id && dirtyForms.has(f.id)) return true;
    }
    return false;
  }

  function clearBlockDirtyForms(blockEl) {
    if (!blockEl || !blockEl.querySelectorAll) return;
    blockEl.querySelectorAll('form.editor-form').forEach(f => clearFormDirty(f));
  }

  function triggerBtnClickSafe(btn) {
    if (!btn) return;
    if (typeof btn.click === 'function') {
      btn.click();
    } else if (typeof btn.dispatchEvent === 'function') {
      btn.dispatchEvent({ type: 'click', target: btn, preventDefault: () => {} });
    }
  }

  function scrollWorkspaceTop() {
    const dashMainEl = document.querySelector('.dash-main');
    if (dashMainEl) {
      if (typeof dashMainEl.scrollTo === 'function') dashMainEl.scrollTo({ top: 0, behavior: 'smooth' });
      else dashMainEl.scrollTop = 0;
    }
    if (window && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function showSectionInPage(pageEl, targetIndexOrHash, opts = {}) {
    if (!pageEl) return false;
    const blocks = Array.from(pageEl.querySelectorAll('.home-section-block'));
    if (blocks.length === 0) return true;

    let targetIdx = 0;
    if (typeof targetIndexOrHash === 'number' && Number.isFinite(targetIndexOrHash)) {
      targetIdx = Math.max(0, Math.min(blocks.length - 1, targetIndexOrHash));
    } else if (typeof targetIndexOrHash === 'string' && targetIndexOrHash) {
      const cleanId = targetIndexOrHash.replace(/^#/, '');
      const foundIdx = blocks.findIndex(b => b.id === cleanId);
      if (foundIdx !== -1) targetIdx = foundIdx;
    }

    const prevIdx = activeSectionIndexByPage.has(pageEl.id) ? activeSectionIndexByPage.get(pageEl.id) : -1;
    if (
      isDashboardInitialized &&
      opts.checkDirty !== false &&
      blocks.length > 1 &&
      prevIdx !== -1 &&
      prevIdx !== targetIdx &&
      blocks[prevIdx] &&
      hasBlockUnsavedChanges(blocks[prevIdx])
    ) {
      if (!confirm('You have unsaved changes in this section. Leave this section without saving?')) {
        return false;
      }
      clearBlockDirtyForms(blocks[prevIdx]);
    }

    blocks.forEach((block, idx) => {
      if (blocks.length > 1) {
        block.classList.toggle('stepper-section-hidden', idx !== targetIdx);
      } else {
        block.classList.remove('stepper-section-hidden');
      }
    });

    activeSectionIndexByPage.set(pageEl.id, targetIdx);

    const activeBlock = blocks[targetIdx];
    const hashHref = activeBlock ? `#${activeBlock.id}` : '';
    if (hashHref) {
      syncActiveSectionHighlight(pageEl, hashHref);
    }

    // Update top stepper counter & Prev/Next buttons
    const topNavBar = pageEl.querySelector('.page-top-nav-bar');
    if (topNavBar && blocks.length > 1) {
      const counter = topNavBar.querySelector('.stepper-counter');
      const prevBtn = topNavBar.querySelector('.stepper-prev-btn');
      const nextBtn = topNavBar.querySelector('.stepper-next-btn');
      if (counter) counter.textContent = `Step ${targetIdx + 1} of ${blocks.length}`;
      if (prevBtn) prevBtn.disabled = targetIdx === 0;
      if (nextBtn) {
        nextBtn.disabled = targetIdx >= blocks.length - 1;
        nextBtn.textContent = 'Next Section →';
      }
    }

    if (opts.scrollTop !== false && isDashboardInitialized) {
      scrollWorkspaceTop();
    }
    return true;
  }

  function initPageSteppers() {
    sections.forEach(pageEl => {
      const blocks = Array.from(pageEl.querySelectorAll('.home-section-block'));
      const topNavBar = pageEl.querySelector('.page-top-nav-bar');
      if (blocks.length <= 1) {
        blocks.forEach(b => b.classList.remove('stepper-section-hidden'));
        return;
      }

      // Add compact Prev / Counter / Next controls in top nav bar
      if (topNavBar && !topNavBar.querySelector('.stepper-controls')) {
        const controls = document.createElement('div');
        controls.className = 'stepper-controls';

        const counter = document.createElement('span');
        counter.className = 'stepper-counter';
        counter.textContent = `Step 1 of ${blocks.length}`;

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'stepper-btn stepper-prev-btn';
        prevBtn.textContent = '← Previous';
        prevBtn.addEventListener('click', () => {
          const cur = activeSectionIndexByPage.get(pageEl.id) || 0;
          if (cur > 0) showSectionInPage(pageEl, cur - 1);
        });

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'stepper-btn stepper-next-btn is-primary';
        nextBtn.textContent = 'Next Section →';
        nextBtn.addEventListener('click', () => {
          const cur = activeSectionIndexByPage.get(pageEl.id) || 0;
          if (cur < blocks.length - 1) showSectionInPage(pageEl, cur + 1);
        });

        controls.appendChild(counter);
        controls.appendChild(prevBtn);
        controls.appendChild(nextBtn);
        topNavBar.appendChild(controls);
      }

      // Inject crisp bottom Previous / Save / Next Section bar inside each section block
      blocks.forEach((block, idx) => {
        if (block.querySelector('.section-stepper-footer')) return;

        const footer = document.createElement('div');
        footer.className = 'section-stepper-footer';

        const leftGroup = document.createElement('div');
        leftGroup.className = 'stepper-footer-left';

        const statusBadge = document.createElement('span');
        statusBadge.className = 'stepper-footer-status';
        statusBadge.textContent = `Section ${idx + 1} of ${blocks.length}`;

        if (idx > 0) {
          const prevFooterBtn = document.createElement('button');
          prevFooterBtn.type = 'button';
          prevFooterBtn.className = 'dash-btn btn-ghost';
          prevFooterBtn.textContent = '← Previous Section';
          prevFooterBtn.addEventListener('click', () => {
            showSectionInPage(pageEl, idx - 1);
          });
          leftGroup.appendChild(prevFooterBtn);
        } else {
          leftGroup.appendChild(statusBadge);
        }

        const rightGroup = document.createElement('div');
        rightGroup.className = 'stepper-footer-right';

        // Convenience Save button synced to this section's existing primary Save button
        const blockSaveBtn = block.querySelector('.section-header .btn-primary');
        if (blockSaveBtn) {
          const saveFooterBtn = document.createElement('button');
          saveFooterBtn.type = 'button';
          saveFooterBtn.className = 'dash-btn btn-outline';
          saveFooterBtn.textContent = 'Save Section';
          saveFooterBtn.addEventListener('click', () => {
            triggerBtnClickSafe(blockSaveBtn);
          });
          rightGroup.appendChild(saveFooterBtn);
        }

        if (idx < blocks.length - 1) {
          const nextFooterBtn = document.createElement('button');
          nextFooterBtn.type = 'button';
          nextFooterBtn.className = 'dash-btn btn-primary';
          nextFooterBtn.textContent = 'Next Section →';
          nextFooterBtn.addEventListener('click', () => {
            showSectionInPage(pageEl, idx + 1);
          });
          rightGroup.appendChild(nextFooterBtn);
        } else {
          const pageOrderIdx = PAGE_SEQUENCE.indexOf(pageEl.id);
          const nextPageId = pageOrderIdx !== -1 && pageOrderIdx < PAGE_SEQUENCE.length - 1
            ? PAGE_SEQUENCE[pageOrderIdx + 1]
            : null;
          if (nextPageId) {
            const nextPageBtn = document.createElement('button');
            nextPageBtn.type = 'button';
            nextPageBtn.className = 'dash-btn btn-primary';
            nextPageBtn.textContent = 'Next Page →';
            nextPageBtn.addEventListener('click', () => {
              switchTab(nextPageId);
            });
            rightGroup.appendChild(nextPageBtn);
          }
          const restartBtn = document.createElement('button');
          restartBtn.type = 'button';
          restartBtn.className = 'dash-btn btn-ghost';
          restartBtn.textContent = 'First Section';
          restartBtn.addEventListener('click', () => {
            showSectionInPage(pageEl, 0);
          });
          rightGroup.appendChild(restartBtn);
        }

        footer.appendChild(leftGroup);
        if (idx > 0) {
          footer.appendChild(statusBadge);
        }
        footer.appendChild(rightGroup);
        block.appendChild(footer);
      });

      // Default every multi-section page to Section 1 (hidden sibling sections)
      showSectionInPage(pageEl, 0, { checkDirty: false, scrollTop: false });
    });
  }

  function switchTab(targetId) {
    if (isDashboardInitialized) {
      let currentVisiblePage = null;
      sections.forEach(sec => {
        if (sec.style.display !== 'none') currentVisiblePage = sec;
      });
      if (currentVisiblePage && currentVisiblePage.id !== targetId && hasPageUnsavedChanges(currentVisiblePage)) {
        if (!confirm('You have unsaved changes on this page. Switch sections without saving?')) {
          return false;
        }
        currentVisiblePage.querySelectorAll('form.editor-form').forEach(f => clearFormDirty(f));
      }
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

    let activePageEl = null;
    sections.forEach(sec => {
      if (sec.id === targetId) {
        sec.style.display = 'flex';
        activePageEl = sec;
      } else {
        sec.style.display = 'none';
      }
    });

    if (activePageEl) {
      const savedIdx = activeSectionIndexByPage.has(targetId) ? activeSectionIndexByPage.get(targetId) : 0;
      showSectionInPage(activePageEl, savedIdx, { checkDirty: false, scrollTop: false });
    }

    if (isDashboardInitialized) {
      if (targetId === 'page-quotes' && typeof loadQuoteLeads === 'function') {
        loadQuoteLeads();
      }
      if (typeof renderTeamCards === 'function') {
        renderTeamCards();
      }
      if (typeof renderAboutOfferCards === 'function') {
        renderAboutOfferCards();
      }
      scrollWorkspaceTop();
    }
  }

  function syncActiveSectionHighlight(pageEl, hashHref) {
    if (pageEl) {
      pageEl.querySelectorAll('.sec-pill').forEach(p => {
        p.classList.toggle('active', p.getAttribute('href') === hashHref);
      });
    }
  }

  initPageSteppers();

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

  // Step Pills Click Handler (shows 1 active section at a time)
  const secPills = document.querySelectorAll('.sec-pill');
  secPills.forEach(pill => {
    pill.addEventListener('click', (e) => {
      e.preventDefault();
      const targetHash = pill.getAttribute('href');
      const parentPage = pill.closest('.editor-section');
      if (parentPage && targetHash) {
        showSectionInPage(parentPage, targetHash);
      }
    });
  });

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
    videoIds: KFS_CHANNEL_VIDEO_IDS.join(', ')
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

  function saveHeroData(opts = {}) {
    const valid = validateEditorForm('heroEditorForm', [
      { el: inputHeroBtn1Link, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) },
      { el: inputHeroBtn2Link, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) },
      { el: inputHeroVideoIds, check: v => validateYouTubeVideoList(v) }
    ]);
    if (!valid) return false;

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

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('heroEditorForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ Hero Section saved! Changes are immediately live on the Homepage.');
      }
      return true;
    } catch (e) {
      console.error('Error saving hero data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetHeroDefaults() {
    if (confirmResetWithDirtyCheck('heroEditorForm', 'Reset the Hero Section back to original website defaults?')) {
      if (inputHeroBadge) inputHeroBadge.value = defaultHero.badge;
      if (inputHeroTitle) inputHeroTitle.value = defaultHero.title;
      if (inputHeroSubtitle) inputHeroSubtitle.value = defaultHero.subtitle;
      if (inputHeroBtn1Text) inputHeroBtn1Text.value = defaultHero.primaryText;
      if (inputHeroBtn1Link) inputHeroBtn1Link.value = defaultHero.primaryLink;
      if (inputHeroBtn2Text) inputHeroBtn2Text.value = defaultHero.secondaryText;
      if (inputHeroBtn2Link) inputHeroBtn2Link.value = defaultHero.secondaryLink;
      if (inputHeroVideoIds) inputHeroVideoIds.value = defaultHero.videoIds;

      if (saveHeroData({ skipSuccessToast: true })) {
        showToast('↺ Hero Section reset to original website defaults.');
      }
    }
  }

  const heroForm = document.getElementById('heroEditorForm');
  if (heroForm) heroForm.addEventListener('submit', (e) => { e.preventDefault(); saveHeroData(); });
  const btnSaveHero = document.getElementById('btnSaveHero');
  if (btnSaveHero) btnSaveHero.addEventListener('click', () => saveHeroData());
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

  function saveAboutData(opts = {}) {
    const valid = validateEditorForm('aboutEditorForm', [
      { el: inputAboutBtnLink, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) }
    ]);
    if (!valid) return false;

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

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('aboutEditorForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ About Section saved! Changes are immediately live on the Homepage.');
      }
      return true;
    } catch (e) {
      console.error('Error saving about data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetAboutDefaults() {
    if (confirmResetWithDirtyCheck('aboutEditorForm', 'Reset the About Section back to original website defaults?')) {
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

      if (saveAboutData({ skipSuccessToast: true })) {
        showToast('↺ About Section reset to original website defaults.');
      }
    }
  }

  const aboutForm = document.getElementById('aboutEditorForm');
  if (aboutForm) aboutForm.addEventListener('submit', (e) => { e.preventDefault(); saveAboutData(); });
  const btnSaveAbout = document.getElementById('btnSaveAbout');
  if (btnSaveAbout) btnSaveAbout.addEventListener('click', () => saveAboutData());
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

  function saveProcessData(opts = {}) {
    if (!validateEditorForm('processEditorForm')) return false;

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

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('processEditorForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ 8-Step Project Pathway saved! Changes are immediately live on the Homepage.');
      }
      return true;
    } catch (e) {
      console.error('Error saving process data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetProcessDefaults() {
    if (confirmResetWithDirtyCheck('processEditorForm', 'Reset the 8-Step Project Pathway back to original website defaults?')) {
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

      if (saveProcessData({ skipSuccessToast: true })) {
        showToast('↺ 8-Step Project Pathway reset to original website defaults.');
      }
    }
  }

  const processForm = document.getElementById('processEditorForm');
  if (processForm) processForm.addEventListener('submit', (e) => { e.preventDefault(); saveProcessData(); });
  const btnSaveProcess = document.getElementById('btnSaveProcess');
  if (btnSaveProcess) btnSaveProcess.addEventListener('click', () => saveProcessData());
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
        if (itemData) {
          setStaticUploadInput(`prod${i}_img`, itemData.img !== undefined ? itemData.img : defaultHomeProducts[i - 1].img);
        } else if (imgInp) {
          imgInp.value = '';
        }
      }
    } catch (e) {
      console.error('Error loading products data:', e);
    }
  }

  function saveProductsData(opts = {}) {
    const imgChecks = [];
    for (let i = 1; i <= 9; i++) {
      const imgInp = document.getElementById(`prod${i}_img`);
      if (imgInp) imgChecks.push({ el: imgInp, check: v => validateUrlFieldValue(v, { required: false, mode: 'image' }) });
    }
    if (!validateEditorForm('productsEditorForm', imgChecks)) return false;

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

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('productsEditorForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ 9 Products saved! Changes are immediately live on the Homepage.');
      }
      return true;
    } catch (e) {
      console.error('Error saving products data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetProductsDefaults() {
    if (confirmResetWithDirtyCheck('productsEditorForm', 'Reset Products Section back to original website defaults?')) {
      if (inputProductsBadge) inputProductsBadge.value = defaultProductsHeader.badge;
      if (inputProductsTitle) inputProductsTitle.value = defaultProductsHeader.title;
      if (inputProductsDesc) inputProductsDesc.value = defaultProductsHeader.desc;

      for (let i = 1; i <= 9; i++) {
        const nameInp = document.getElementById(`prod${i}_name`);
        const catInp = document.getElementById(`prod${i}_cat`);
        const tagInp = document.getElementById(`prod${i}_tag`);
        const specInp = document.getElementById(`prod${i}_spec`);
        const descInp = document.getElementById(`prod${i}_desc`);
        const def = defaultHomeProducts[i - 1];

        if (nameInp) nameInp.value = def.name;
        if (catInp) catInp.value = def.cat;
        if (tagInp) tagInp.value = def.tag;
        if (specInp) specInp.value = def.spec;
        if (descInp) descInp.value = def.desc;
        setStaticUploadInput(`prod${i}_img`, def.img);
      }

      if (saveProductsData({ skipSuccessToast: true })) {
        showToast('↺ Products Section reset to original website defaults.');
      }
    }
  }

  const productsForm = document.getElementById('productsEditorForm');
  if (productsForm) productsForm.addEventListener('submit', (e) => { e.preventDefault(); saveProductsData(); });
  const btnSaveProducts = document.getElementById('btnSaveProducts');
  if (btnSaveProducts) btnSaveProducts.addEventListener('click', () => saveProductsData());
  const btnSaveProductsTop = document.getElementById('btnSaveProductsTop');
  if (btnSaveProductsTop) btnSaveProductsTop.addEventListener('click', () => saveProductsData());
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
        if (vData) {
          setStaticUploadInput(`proj${i}_thumb`, vData.thumb !== undefined ? vData.thumb : defaultVideoProjects[i - 1].thumb);
        } else if (thumbInp) {
          thumbInp.value = '';
        }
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

  function saveProjectsData(opts = {}) {
    const customChecks = [];
    for (let i = 1; i <= 4; i++) {
      const urlInp = document.getElementById(`proj${i}_url`);
      const thumbInp = document.getElementById(`proj${i}_thumb`);
      if (urlInp) customChecks.push({ el: urlInp, check: v => validateUrlFieldValue(v, { required: true, mode: 'http' }) });
      if (thumbInp) customChecks.push({ el: thumbInp, check: v => validateUrlFieldValue(v, { required: false, mode: 'image' }) });
    }
    if (!validateEditorForm('projectsEditorForm', customChecks)) return false;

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

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('projectsEditorForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ Section 5 (Projects & Stats) saved! Changes are immediately live on the Homepage.');
      }
      return true;
    } catch (e) {
      console.error('Error saving projects data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetProjectsDefaults() {
    if (confirmResetWithDirtyCheck('projectsEditorForm', 'Reset Section 5 (Projects & Stats) back to original website defaults?')) {
      if (inputProjectsBadge) inputProjectsBadge.value = defaultProjectsHeader.badge;
      if (inputProjectsTitle) inputProjectsTitle.value = defaultProjectsHeader.title;
      if (inputProjectsDesc) inputProjectsDesc.value = defaultProjectsHeader.desc;

      for (let i = 1; i <= 4; i++) {
        const titleInp = document.getElementById(`proj${i}_title`);
        const catInp = document.getElementById(`proj${i}_cat`);
        const urlInp = document.getElementById(`proj${i}_url`);
        const def = defaultVideoProjects[i - 1];

        if (titleInp) titleInp.value = def.title;
        if (catInp) catInp.value = def.cat;
        if (urlInp) urlInp.value = def.url;
        setStaticUploadInput(`proj${i}_thumb`, def.thumb);
      }

      for (let i = 1; i <= 3; i++) {
        const numInp = document.getElementById(`stat${i}_num`);
        const labelInp = document.getElementById(`stat${i}_label`);
        const def = defaultStats[i - 1];

        if (numInp) numInp.value = def.num;
        if (labelInp) labelInp.value = def.label;
      }

      if (saveProjectsData({ skipSuccessToast: true })) {
        showToast('↺ Section 5 reset to original website defaults.');
      }
    }
  }

  const projectsForm = document.getElementById('projectsEditorForm');
  if (projectsForm) projectsForm.addEventListener('submit', (e) => { e.preventDefault(); saveProjectsData(); });
  const btnSaveProjects = document.getElementById('btnSaveProjects');
  if (btnSaveProjects) btnSaveProjects.addEventListener('click', () => saveProjectsData());
  const btnSaveProjectsTop = document.getElementById('btnSaveProjectsTop');
  if (btnSaveProjectsTop) btnSaveProjectsTop.addEventListener('click', () => saveProjectsData());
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

  function saveCtaData(opts = {}) {
    const valid = validateEditorForm('ctaEditorForm', [
      { el: inputCtaBtn1Link, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) },
      { el: inputCtaBtn2Link, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) }
    ]);
    if (!valid) return false;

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

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('ctaEditorForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ Section 6 (Banner CTA) saved! Changes are immediately live on the Homepage.');
      }
      return true;
    } catch (e) {
      console.error('Error saving CTA data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetCtaDefaults() {
    if (confirmResetWithDirtyCheck('ctaEditorForm', 'Reset Section 6 (Banner CTA) back to original website defaults?')) {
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

      if (saveCtaData({ skipSuccessToast: true })) {
        showToast('↺ Section 6 reset to original website defaults.');
      }
    }
  }

  const ctaForm = document.getElementById('ctaEditorForm');
  if (ctaForm) ctaForm.addEventListener('submit', (e) => { e.preventDefault(); saveCtaData(); });
  const btnSaveCta = document.getElementById('btnSaveCta');
  if (btnSaveCta) btnSaveCta.addEventListener('click', () => saveCtaData());
  const btnSaveCtaTop = document.getElementById('btnSaveCtaTop');
  if (btnSaveCtaTop) btnSaveCtaTop.addEventListener('click', () => saveCtaData());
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
      document.getElementById('teamMembersList')
    ].filter(Boolean);

    if (listContainers.length === 0) return;

    listContainers.forEach(container => {
      container.innerHTML = '';
      container.dataset.rendered = 'true';

      if (currentTeamMembers.length === 0) {
        container.innerHTML = `<div class="empty-cms-notice" style="padding: 18px; text-align: center; color: #64748b; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; margin-bottom: 12px;">No team leaders in this list. Click <strong>"Add New Team Leader"</strong> to add one, or click <strong>Save</strong> to publish 0 items.</div>`;
        return;
      }

      currentTeamMembers.forEach((member, index) => {
        const card = document.createElement('div');
        card.className = 'form-sub-card step-card-item team-member-card';
        card.dataset.index = index;

        const isExplicitlyRemoved = member.img === '';
        const defaultLeaderPhoto = defaultTeamPhotos[(member.name || '').trim().toLowerCase()] || 'assets/images/team/team-kfs.jpg?v=4';
        const photoSrc = isExplicitlyRemoved ? '' : resolveMemberPhoto(member.name, member.img);

        const containerPrefix = container.id || 'team';
        const fileId = `upload_${containerPrefix}_${index}`;
        const isCustomUpload = photoSrc && photoSrc.startsWith('data:image');
        const photoLabel = isExplicitlyRemoved
          ? 'Image removed (click Save to apply)'
          : (isCustomUpload ? '✓ Custom uploaded photo' : `Default: ${photoSrc.split('/').pop().split('?')[0]}`);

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
            <div class="image-upload-box" data-default-src="${escapeHtml(defaultLeaderPhoto)}">
              <img src="${escapeHtml(photoSrc || defaultLeaderPhoto)}" alt="Photo preview" class="image-upload-preview member-img-preview" onerror="this.src='assets/images/team/team-kfs.jpg?v=4'">
              <div class="image-upload-meta">
                <input type="hidden" class="member-img" value="${escapeHtml(photoSrc)}">
                <input type="file" id="${fileId}" class="image-file-input-hidden member-img-file" accept="image/jpeg,image/png,image/webp,image/gif">
                <div class="image-upload-actions">
                  <label for="${fileId}" class="btn-upload-photo">📁 Upload Photo</label>
                  <button type="button" class="btn-reset-photo member-img-reset">Reset Default</button>
                </div>
                <span class="image-upload-status member-img-status">${escapeHtml(photoLabel)}</span>
              </div>
            </div>
          </div>
        `;

        const boxEl = card.querySelector('.image-upload-box');
        const imgInput = card.querySelector('.member-img');
        if (isExplicitlyRemoved && imgInput) imgInput.dataset.removed = 'true';
        wireImageUploadWidget(boxEl, imgInput, {
          defaultSrc: defaultLeaderPhoto,
          getDefaultSrc: () => {
            const nameInput = card.querySelector('.member-name');
            const nameVal = nameInput ? nameInput.value : member.name;
            return defaultTeamPhotos[(nameVal || '').trim().toLowerCase()] || 'assets/images/team/team-kfs.jpg?v=4';
          },
          uploadToast: `✓ Photo uploaded for "${member.name || 'Leader'}"! Click Save Team Members to apply.`,
          resetToast: '↺ Photo restored to default. Click Save Team Members to apply.'
        });
        updateUploadBoxDisplay(boxEl, isExplicitlyRemoved ? '' : photoSrc, defaultLeaderPhoto);

        container.appendChild(card);
      });

      applyFormMaxLengthConstraints(container);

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
      container = document.getElementById('teamMembersList');
    }
    if (!container || container.dataset.rendered !== 'true') return;

    const cards = container.querySelectorAll('.team-member-card');
    const updated = [];
    cards.forEach(card => {
      const nameInp = card.querySelector('.member-name');
      const roleInp = card.querySelector('.member-role');
      const imgInp = card.querySelector('.member-img');
      const name = nameInp ? nameInp.value.trim() : '';
      const role = roleInp ? roleInp.value.trim() : '';
      let img = imgInp ? imgInp.value.trim() : '';
      if (imgInp && imgInp.dataset.removed === 'true' && !img) {
        img = '';
      } else {
        img = resolveMemberPhoto(name, img);
      }
      updated.push({ name, role, img });
    });
    currentTeamMembers = updated;
  }

  function addTeamMember() {
    collectCurrentTeamInputs('teamMembersList');
    currentTeamMembers.push({
      name: 'New Team Leader',
      role: 'Project Head',
      img: 'assets/images/team/team-kfs.jpg?v=4'
    });
    renderTeamCards();
    markFormDirty(document.getElementById('teamEditorForm'));
    showToast('+ New Team Leader added! Fill in their name, role & photo, then click Save.');

    const target = document.getElementById('teamMembersList');
    if (target && target.lastElementChild) {
      target.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      const nameInput = target.lastElementChild.querySelector('.member-name');
      if (nameInput) { nameInput.focus(); nameInput.select(); }
    }
  }

  function removeTeamMember(index) {
    collectCurrentTeamInputs('teamMembersList');
    const name = currentTeamMembers[index]?.name || 'this member';
    if (confirm(`Remove "${name}" from team leaders?`)) {
      currentTeamMembers.splice(index, 1);
      renderTeamCards();
      markFormDirty(document.getElementById('teamEditorForm'));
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
          if (Array.isArray(parsed.team)) {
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

      currentTeamMembers = members;
      renderTeamCards();
    } catch (e) {
      console.error('Error loading team data:', e);
    }
  }

  function saveTeamData(source, opts = {}) {
    const formId = 'teamEditorForm';
    const formEl = document.getElementById(formId);
    const customChecks = [];
    if (formEl) {
      formEl.querySelectorAll('.member-img').forEach(inp => {
        customChecks.push({ el: inp, check: v => validateUrlFieldValue(v, { required: false, mode: 'image' }) });
      });
    }
    if (!validateEditorForm(formId, customChecks)) return false;

    try {
      collectCurrentTeamInputs('teamMembersList');

      const raw = localStorage.getItem('kfs_site_data');
      let siteData = {};
      if (raw) {
        try { siteData = JSON.parse(raw) || {}; } catch (e) { siteData = {}; }
      }

      const activeBadge = document.getElementById('team_badge');
      const activeTitle = document.getElementById('team_title');
      const activeSubtitle = document.getElementById('team_subtitle');

      siteData.teamHeader = {
        badge: activeBadge ? activeBadge.value.trim() : defaultTeamHeader.badge,
        title: activeTitle ? activeTitle.value.trim() : defaultTeamHeader.title,
        subtitle: activeSubtitle ? activeSubtitle.value.trim() : defaultTeamHeader.subtitle
      };

      siteData.team = currentTeamMembers;

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('teamEditorForm');

      renderTeamCards();

      if (!opts.silent && !opts.skipSuccessToast) {
        showToast(`✓ ${currentTeamMembers.length} Team Leaders saved! Live sync updated on Homepage.`);
      }
      return true;
    } catch (e) {
      console.error('Error saving team data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetTeamDefaults() {
    if (confirmResetWithDirtyCheck('teamEditorForm', 'Reset Team Members back to original website defaults?')) {
      const inBadge = document.getElementById('team_badge');
      const inTitle = document.getElementById('team_title');
      const inSubtitle = document.getElementById('team_subtitle');
      if (inBadge) inBadge.value = defaultTeamHeader.badge;
      if (inTitle) inTitle.value = defaultTeamHeader.title;
      if (inSubtitle) inSubtitle.value = defaultTeamHeader.subtitle;

      currentTeamMembers = defaultTeamMembers.map(m => ({ ...m }));
      renderTeamCards();
      if (saveTeamData('home', { skipSuccessToast: true })) {
        showToast('↺ Team members reset to original website defaults.');
      }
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
  if (btnAddTeamMember) btnAddTeamMember.addEventListener('click', () => addTeamMember());
  const btnAddNewTeamTop = document.getElementById('btnAddNewTeamTop');
  if (btnAddNewTeamTop) btnAddNewTeamTop.addEventListener('click', () => addTeamMember());
  const btnAddTeamMemberBottom = document.getElementById('btnAddTeamMemberBottom');
  if (btnAddTeamMemberBottom) btnAddTeamMemberBottom.addEventListener('click', () => addTeamMember());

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
    testimonialsContainer.dataset.rendered = 'true';

    if (currentTestimonials.length === 0) {
      testimonialsContainer.innerHTML = `<div class="empty-cms-notice" style="padding: 18px; text-align: center; color: #64748b; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; margin-bottom: 12px;">No testimonials in this list. Click <strong>"Add New Testimonial"</strong> to add one, or click <strong>Save</strong> to publish 0 items.</div>`;
      return;
    }

    currentTestimonials.forEach((testi, index) => {
      const card = document.createElement('div');
      card.className = 'form-sub-card step-card-item testimonial-card-item';
      card.dataset.index = index;

      const avatarSrc = testi.avatar !== undefined ? String(testi.avatar) : 'assets/images/testimonials/jasbir-singh.png';
      const defaultAvatar = (defaultTestimonials[index] && defaultTestimonials[index].avatar) || 'assets/images/testimonials/jasbir-singh.png';
      const fileId = `testi_avatar_file_${index}`;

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
            <label class="form-label">Client Avatar Photo</label>
            <div class="image-upload-box" data-default-src="${escapeHtml(defaultAvatar)}">
              <img src="${escapeHtml(avatarSrc || defaultAvatar)}" alt="Avatar preview" class="image-upload-preview avatar-round" onerror="this.src='assets/images/testimonials/jasbir-singh.png'">
              <div class="image-upload-meta">
                <input type="hidden" class="testi-avatar" value="${escapeHtml(avatarSrc)}">
                <input type="file" id="${fileId}" class="image-file-input-hidden" accept="image/jpeg,image/png,image/webp,image/gif">
                <div class="image-upload-actions">
                  <label for="${fileId}" class="btn-upload-photo">📁 Upload Photo</label>
                  <button type="button" class="btn-reset-photo">Reset</button>
                  <button type="button" class="btn-remove-photo">Remove</button>
                </div>
                <span class="image-upload-status"></span>
              </div>
            </div>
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

      const boxEl = card.querySelector('.image-upload-box');
      const avatarInp = card.querySelector('.testi-avatar');
      wireImageUploadWidget(boxEl, avatarInp, { defaultSrc: defaultAvatar });
      updateUploadBoxDisplay(boxEl, avatarSrc, defaultAvatar);

      testimonialsContainer.appendChild(card);
    });

    applyFormMaxLengthConstraints(testimonialsContainer);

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
    if (!testimonialsContainer || testimonialsContainer.dataset.rendered !== 'true') return;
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
    currentTestimonials = updated;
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
    markFormDirty(document.getElementById('testimonialsEditorForm'));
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
      markFormDirty(document.getElementById('testimonialsEditorForm'));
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
          if (Array.isArray(parsed.testimonials)) {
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

  function saveTestimonialsData(opts = {}) {
    const customChecks = [];
    if (testimonialsContainer) {
      testimonialsContainer.querySelectorAll('.testi-avatar').forEach(inp => {
        customChecks.push({ el: inp, check: v => validateUrlFieldValue(v, { required: false, mode: 'image' }) });
      });
    }
    if (!validateEditorForm('testimonialsEditorForm', customChecks)) return false;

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

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('testimonialsEditorForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast(`✓ ${currentTestimonials.length} Testimonials saved! Changes are immediately live on the Homepage.`);
      }
      return true;
    } catch (e) {
      console.error('Error saving testimonials data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetTestimonialsDefaults() {
    if (confirmResetWithDirtyCheck('testimonialsEditorForm', 'Reset Section 8 (Testimonials) back to original website defaults?')) {
      if (inputTestiBadge) inputTestiBadge.value = defaultTestimonialsHeader.badge;
      if (inputTestiTitle) inputTestiTitle.value = defaultTestimonialsHeader.title;
      if (inputTestiDesc) inputTestiDesc.value = defaultTestimonialsHeader.desc;

      currentTestimonials = defaultTestimonials.map(t => ({ ...t }));
      renderTestimonialCards();
      if (saveTestimonialsData({ skipSuccessToast: true })) {
        showToast('↺ Section 8 reset to original website defaults.');
      }
    }
  }

  const testiForm = document.getElementById('testimonialsEditorForm');
  if (testiForm) testiForm.addEventListener('submit', (e) => { e.preventDefault(); saveTestimonialsData(); });
  const btnSaveTestimonials = document.getElementById('btnSaveTestimonials');
  if (btnSaveTestimonials) btnSaveTestimonials.addEventListener('click', () => saveTestimonialsData());
  const btnSaveTestimonialsTop = document.getElementById('btnSaveTestimonialsTop');
  if (btnSaveTestimonialsTop) btnSaveTestimonialsTop.addEventListener('click', () => saveTestimonialsData());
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
    articlesContainer.dataset.rendered = 'true';

    if (currentArticles.length === 0) {
      articlesContainer.innerHTML = `<div class="empty-cms-notice" style="padding: 18px; text-align: center; color: #64748b; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; margin-bottom: 12px;">No news articles in this list. Click <strong>"Add New Article"</strong> to add one, or click <strong>Save</strong> to publish 0 items.</div>`;
      return;
    }

    currentArticles.forEach((art, index) => {
      const card = document.createElement('div');
      card.className = 'form-sub-card step-card-item article-card-item';
      card.dataset.index = index;

      const artImgSrc = art.img !== undefined ? String(art.img) : 'assets/images/news/animal-menace.jpg?v=5';
      const defaultArtImg = (defaultArticles[index] && defaultArticles[index].img) || 'assets/images/news/animal-menace.jpg?v=5';
      const artFileId = `art_img_file_${index}`;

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
            <label class="form-label">Article Cover Image</label>
            <div class="image-upload-box" data-default-src="${escapeHtml(defaultArtImg)}">
              <img src="${escapeHtml(artImgSrc || defaultArtImg)}" alt="Article photo preview" class="image-upload-preview" onerror="this.src='assets/images/news/animal-menace.jpg?v=5'">
              <div class="image-upload-meta">
                <input type="hidden" class="art-img" value="${escapeHtml(artImgSrc)}">
                <input type="file" id="${artFileId}" class="image-file-input-hidden" accept="image/jpeg,image/png,image/webp,image/gif">
                <div class="image-upload-actions">
                  <label for="${artFileId}" class="btn-upload-photo">📁 Upload Image</label>
                  <button type="button" class="btn-reset-photo">Reset</button>
                  <button type="button" class="btn-remove-photo">Remove</button>
                </div>
                <span class="image-upload-status"></span>
              </div>
            </div>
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

      const boxEl = card.querySelector('.image-upload-box');
      const artImgInp = card.querySelector('.art-img');
      wireImageUploadWidget(boxEl, artImgInp, { defaultSrc: defaultArtImg });
      updateUploadBoxDisplay(boxEl, artImgSrc, defaultArtImg);

      articlesContainer.appendChild(card);
    });

    applyFormMaxLengthConstraints(articlesContainer);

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
    if (!articlesContainer || articlesContainer.dataset.rendered !== 'true') return;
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
    currentArticles = updated;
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
    markFormDirty(document.getElementById('articlesEditorForm'));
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
      markFormDirty(document.getElementById('articlesEditorForm'));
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
          if (Array.isArray(parsed.articlesList)) {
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

  function saveArticlesData(opts = {}) {
    const customChecks = [];
    if (articlesContainer) {
      articlesContainer.querySelectorAll('.art-img').forEach(inp => {
        customChecks.push({ el: inp, check: v => validateUrlFieldValue(v, { required: false, mode: 'image' }) });
      });
      articlesContainer.querySelectorAll('.art-btn-link').forEach(inp => {
        customChecks.push({ el: inp, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) });
      });
    }
    if (!validateEditorForm('articlesEditorForm', customChecks)) return false;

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
      } else {
        delete siteData.articles;
      }

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('articlesEditorForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast(`✓ ${currentArticles.length} Article(s) saved! Changes are immediately live on the Homepage.`);
      }
      return true;
    } catch (e) {
      console.error('Error saving articles data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetArticlesDefaults() {
    if (confirmResetWithDirtyCheck('articlesEditorForm', 'Reset Section 9 (Articles) back to original website defaults?')) {
      if (inputArticlesBadge) inputArticlesBadge.value = defaultArticlesHeader.badge;
      if (inputArticlesTitle) inputArticlesTitle.value = defaultArticlesHeader.title;
      if (inputArticlesSubtitle) inputArticlesSubtitle.value = defaultArticlesHeader.subtitle;

      currentArticles = defaultArticles.map(a => ({ ...a }));
      renderArticleCards();
      if (saveArticlesData({ skipSuccessToast: true })) {
        showToast('↺ Section 9 reset to original website defaults.');
      }
    }
  }

  const artForm = document.getElementById('articlesEditorForm');
  if (artForm) artForm.addEventListener('submit', (e) => { e.preventDefault(); saveArticlesData(); });
  const btnSaveArticles = document.getElementById('btnSaveArticles');
  if (btnSaveArticles) btnSaveArticles.addEventListener('click', () => saveArticlesData());
  const btnSaveArticlesTop = document.getElementById('btnSaveArticlesTop');
  if (btnSaveArticlesTop) btnSaveArticlesTop.addEventListener('click', () => saveArticlesData());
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
      setStaticUploadInput('about_img_primary', ap.imgPrimary !== undefined ? ap.imgPrimary : defaultAboutPage.imgPrimary);
      setStaticUploadInput('about_img_secondary', ap.imgSecondary !== undefined ? ap.imgSecondary : defaultAboutPage.imgSecondary);
      setStaticUploadInput('about_founder_img', ap.founderImg !== undefined ? ap.founderImg : defaultAboutPage.founderImg);
    } catch (e) {
      console.error('Error loading about page data:', e);
    }
  }

  function saveAboutPageData(opts = {}) {
    const valid = validateEditorForm('aboutPageForm', [
      { el: inpAboutPhoneText, check: v => validatePhoneFieldValue(v, true) }
    ]);
    if (!valid) return false;

    try {
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};
      const readAboutImg = (inp, fallback) => {
        if (!inp) return fallback;
        const val = inp.value.trim();
        if (val) return val;
        return inp.dataset.removed === 'true' ? '' : fallback;
      };

      siteData.aboutPage = {
        heroTitle: inpAboutHeroTitle ? inpAboutHeroTitle.value.trim() : defaultAboutPage.heroTitle,
        heroSubtitle: inpAboutHeroSubtitle ? inpAboutHeroSubtitle.value.trim() : defaultAboutPage.heroSubtitle,
        eyebrow: inpAboutSecEyebrow ? inpAboutSecEyebrow.value.trim() : defaultAboutPage.eyebrow,
        heading: inpAboutSecHeading ? inpAboutSecHeading.value.trim() : defaultAboutPage.heading,
        lead: inpAboutLeadText ? inpAboutLeadText.value.trim() : defaultAboutPage.lead,
        body: inpAboutBodyText ? inpAboutBodyText.value.trim() : defaultAboutPage.body,
        imgTag1: inpAboutImgTag1 ? inpAboutImgTag1.value.trim() : defaultAboutPage.imgTag1,
        imgTag2: inpAboutImgTag2 ? inpAboutImgTag2.value.trim() : defaultAboutPage.imgTag2,
        imgPrimary: readAboutImg(inpAboutImgPrimary, defaultAboutPage.imgPrimary),
        imgSecondary: readAboutImg(inpAboutImgSecondary, defaultAboutPage.imgSecondary),
        founderImg: readAboutImg(inpAboutFounderImg, defaultAboutPage.founderImg),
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

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('aboutPageForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ About Us Page saved! Changes are immediately live on about.html.');
      }
      return true;
    } catch (e) {
      console.error('Error saving about page data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetAboutPageDefaults() {
    if (confirmResetWithDirtyCheck('aboutPageForm', 'Reset About Us Page back to original website defaults?')) {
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

      if (saveAboutPageData({ skipSuccessToast: true })) {
        showToast('↺ About Us Page reset to original website defaults.');
      }
    }
  }

  const aboutPageForm = document.getElementById('aboutPageForm');
  if (aboutPageForm) aboutPageForm.addEventListener('submit', (e) => { e.preventDefault(); saveAboutPageData(); });
  const btnSaveAboutPageTop = document.getElementById('btnSaveAboutPageTop');
  if (btnSaveAboutPageTop) btnSaveAboutPageTop.addEventListener('click', () => {
    const allSaved =
      saveAboutPageData({ silent: true }) &&
      (typeof saveMissionVisionData !== 'function' || saveMissionVisionData({ silent: true })) &&
      (typeof saveTestingLabData !== 'function' || saveTestingLabData({ silent: true })) &&
      (typeof saveAboutOfferData !== 'function' || saveAboutOfferData({ silent: true }));
    if (allSaved) {
      showToast('✓ All 4 sections of About Us Page saved & synced to about.html!');
    }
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

  function saveMissionVisionData(opts = {}) {
    if (!validateEditorForm('mvEditorForm')) return false;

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

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('mvEditorForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ Mission & Vision saved! Changes are immediately live on about.html.');
      }
      return true;
    } catch (e) {
      console.error('Error saving mission & vision data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetMissionVisionDefaults() {
    if (confirmResetWithDirtyCheck('mvEditorForm', 'Reset Mission & Vision back to original website defaults?')) {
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

      if (saveMissionVisionData({ skipSuccessToast: true })) {
        showToast('↺ Mission & Vision reset to original website defaults.');
      }
    }
  }

  const mvForm = document.getElementById('mvEditorForm');
  if (mvForm) mvForm.addEventListener('submit', (e) => { e.preventDefault(); saveMissionVisionData(); });
  const btnSaveMvTop = document.getElementById('btnSaveMvTop');
  if (btnSaveMvTop) btnSaveMvTop.addEventListener('click', () => saveMissionVisionData());
  const btnResetMv = document.getElementById('btnResetMv');
  if (btnResetMv) btnResetMv.addEventListener('click', resetMissionVisionDefaults);

  // ==========================================================================
  // PAGE 2, SECTION 3: WORLD-CLASS TESTING LABORATORY (about.html)
  // ==========================================================================
  const defaultTestingLabCards = [
    {
      img: 'assets/images/lab/hardness-testing.jpg?v=2',
      tag: 'Lab Facility 01',
      caption: 'Hardness Testing at KFS Lab',
      name: 'Material Hardness Testing:',
      measure: 'Structural integrity, structural density, and resistance to deformation.',
      benefit: 'Ensures KFS posts, gates, and couplers do not bend, crack, or warp under heavy tension or physical pressure.',
      cert: '✓ BIS Standard Verified'
    },
    {
      img: 'assets/images/lab/tensile-testing.jpg?v=2',
      tag: 'Lab Facility 02',
      caption: 'Tensile Strenght Testing by UTM at KFS',
      name: 'Tensile Strength Testing:',
      measure: 'Ultimate load capacity, breaking points, and wire elasticity',
      benefit: 'Ensures that our high-tensile wire absorbs impact from heavy cattle or intruders without sagging or snapping.',
      cert: '✓ Heavy Cattle Impact Certified'
    },
    {
      img: 'assets/images/lab/salt-spray-testing.jpg?v=2',
      tag: 'Lab Facility 03',
      caption: 'KFS : Salt Spray Testing Facility',
      name: 'Accelerated Salt Spray Testing:',
      measure: 'Long-term corrosion resistance, zinc-coating lifespan, and rust proofing.',
      benefit: 'Replicates years of harsh monsoons, high coastal humidity, and farm chemical exposure to ensure decades of rust-free life.',
      cert: '✓ Multi-Decade Anti-Rust Guarantee'
    }
  ];

  const defaultTestingLab = {
    badge: 'Engineering Trust. Testing Strength.',
    title: 'KFS World-Class <span class="kfs-text-forest">Testing Laboratory</span>',
    subtitle: 'Every coil of high-tensile wire, every galvanized post, and every security clamp undergoes rigorous metallurgical and tensile testing in our in-house lab before dispatch.',
    cards: defaultTestingLabCards.map(c => ({ ...c })),
    guarantee: 'Every dispatch includes certified test reports for tensile yield strength and heavy zinc coating consistency.'
  };

  let currentLabCards = [];

  const inpLabBadge = document.getElementById('lab_badge');
  const inpLabTitle = document.getElementById('lab_title');
  const inpLabSubtitle = document.getElementById('lab_subtitle');
  const labCardsContainer = document.getElementById('labCardsList');
  const inpLabGuarantee = document.getElementById('lab_guarantee_text');

  function extractLabCards(lab) {
    if (lab && Array.isArray(lab.cards)) {
      return lab.cards.map((c, idx) => ({
        img: c && c.img !== undefined ? String(c.img) : (defaultTestingLabCards[idx]?.img || 'assets/images/lab/hardness-testing.jpg?v=2'),
        tag: c && c.tag !== undefined ? String(c.tag) : `Lab Facility ${String(idx + 1).padStart(2, '0')}`,
        caption: c && c.caption !== undefined ? String(c.caption) : '',
        name: c && c.name !== undefined ? String(c.name) : '',
        measure: c && c.measure !== undefined ? String(c.measure) : '',
        benefit: c && c.benefit !== undefined ? String(c.benefit) : '',
        cert: c && c.cert !== undefined ? String(c.cert) : ''
      }));
    }
    if (lab && (lab.c1Name !== undefined || lab.c2Name !== undefined || lab.c3Name !== undefined || lab.c1Tag !== undefined)) {
      return [1, 2, 3].map((n, idx) => {
        const def = defaultTestingLabCards[idx];
        const prefix = `c${n}`;
        return {
          img: lab[`${prefix}Img`] !== undefined ? String(lab[`${prefix}Img`]) : def.img,
          tag: lab[`${prefix}Tag`] !== undefined ? String(lab[`${prefix}Tag`]) : def.tag,
          caption: lab[`${prefix}Caption`] !== undefined ? String(lab[`${prefix}Caption`]) : def.caption,
          name: lab[`${prefix}Name`] !== undefined ? String(lab[`${prefix}Name`]) : def.name,
          measure: lab[`${prefix}Measure`] !== undefined ? String(lab[`${prefix}Measure`]) : def.measure,
          benefit: lab[`${prefix}Benefit`] !== undefined ? String(lab[`${prefix}Benefit`]) : def.benefit,
          cert: lab[`${prefix}Cert`] !== undefined ? String(lab[`${prefix}Cert`]) : def.cert
        };
      });
    }
    return defaultTestingLabCards.map(c => ({ ...c }));
  }

  function renderLabCards() {
    if (!labCardsContainer) return;
    labCardsContainer.innerHTML = '';
    labCardsContainer.dataset.rendered = 'true';

    if (currentLabCards.length === 0) {
      labCardsContainer.innerHTML = `<div class="empty-cms-notice" style="padding: 18px; text-align: center; color: #64748b; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; margin-bottom: 12px;">No testing lab options in this list. Click <strong>"Add Testing Option"</strong> to add one, or click <strong>Save</strong> to publish 0 items.</div>`;
      return;
    }

    currentLabCards.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'step-card-item lab-card-item';
      card.dataset.index = index;

      const defaultRef = defaultTestingLabCards[index]?.img || 'assets/images/lab/hardness-testing.jpg?v=2';
      const isExplicitlyRemoved = item.img === '';
      const imgSrc = isExplicitlyRemoved ? '' : (item.img || defaultRef);
      const isUploaded = imgSrc && imgSrc.startsWith('data:image');
      const imgStatus = isExplicitlyRemoved
        ? 'Image removed (click Save to apply)'
        : (isUploaded ? '✓ Custom uploaded photo' : `Default: ${imgSrc.split('/').pop().split('?')[0]}`);
      const fileId = `lab_upload_${index}`;
      const numLabel = String(index + 1).padStart(2, '0');

      card.innerHTML = `
        <div class="step-card-header">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="step-badge-pill">Facility ${numLabel}</span>
            <span class="step-icon-tag">${escapeHtml(item.tag || 'Testing Option')}</span>
          </div>
          <button type="button" class="btn-remove-member btn-remove-lab-card" data-index="${index}" title="Remove this testing option">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
            <span>Remove</span>
          </button>
        </div>

        <div class="form-group">
          <label class="form-label">Facility ${numLabel} Image</label>
          <div class="image-upload-box" data-upload-widget data-default-src="${escapeHtml(defaultRef)}">
            <img src="${escapeHtml(imgSrc || defaultRef)}" alt="Facility ${numLabel} Preview" class="image-upload-preview lab-card-img-preview" onerror="this.src='assets/images/lab/hardness-testing.jpg?v=2'">
            <div class="image-upload-meta">
              <input type="hidden" class="lab-card-img" value="${escapeHtml(imgSrc)}">
              <input type="file" id="${fileId}" class="image-file-input-hidden lab-card-img-file" accept="image/jpeg,image/png,image/webp,image/gif">
              <div class="image-upload-actions">
                <label for="${fileId}" class="btn-upload-photo">📁 Upload Image</label>
                <button type="button" class="btn-reset-photo lab-card-img-reset">Reset</button>
              </div>
              <span class="image-upload-status lab-card-img-status">${escapeHtml(imgStatus)}</span>
            </div>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Photo Badge Tag</label>
            <input type="text" class="form-input lab-card-tag" value="${escapeHtml(item.tag || '')}" placeholder="e.g. Lab Facility ${numLabel}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Photo Caption</label>
            <input type="text" class="form-input lab-card-caption" value="${escapeHtml(item.caption || '')}" placeholder="e.g. Hardness Testing at KFS Lab" required>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Test Name</label>
          <input type="text" class="form-input lab-card-name" value="${escapeHtml(item.name || '')}" placeholder="e.g. Material Hardness Testing:" required>
        </div>

        <div class="form-group">
          <label class="form-label">What We Measure</label>
          <textarea class="form-textarea lab-card-measure" rows="2" placeholder="Describe properties tested in lab" required>${escapeHtml(item.measure || '')}</textarea>
        </div>

        <div class="form-group">
          <label class="form-label">Why It Matters To You</label>
          <textarea class="form-textarea lab-card-benefit" rows="2" placeholder="Explain customer benefit" required>${escapeHtml(item.benefit || '')}</textarea>
        </div>

        <div class="form-group">
          <label class="form-label">Verification Tag</label>
          <input type="text" class="form-input lab-card-cert" value="${escapeHtml(item.cert || '')}" placeholder="e.g. ✓ BIS Standard Verified" required>
        </div>
      `;

      const boxEl = card.querySelector('.image-upload-box');
      const imgInp = card.querySelector('.lab-card-img');
      if (isExplicitlyRemoved && imgInp) imgInp.dataset.removed = 'true';
      wireImageUploadWidget(boxEl, imgInp, {
        defaultSrc: defaultRef,
        uploadToast: `✓ Photo uploaded for "${item.name || 'Testing Option'}"! Click Save Testing Lab to apply.`,
        resetToast: '↺ Facility photo restored to default. Click Save Testing Lab to apply.'
      });
      updateUploadBoxDisplay(boxEl, isExplicitlyRemoved ? '' : imgSrc, defaultRef);

      labCardsContainer.appendChild(card);
    });

    applyFormMaxLengthConstraints(labCardsContainer);

    labCardsContainer.querySelectorAll('.btn-remove-lab-card').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index, 10);
        removeLabCard(idx);
      });
    });
  }

  function collectLabCardInputs() {
    if (!labCardsContainer || labCardsContainer.dataset.rendered !== 'true') return;
    const cards = labCardsContainer.querySelectorAll('.lab-card-item');
    const updated = [];
    cards.forEach((card, idx) => {
      const imgInp = card.querySelector('.lab-card-img');
      const tagInp = card.querySelector('.lab-card-tag');
      const capInp = card.querySelector('.lab-card-caption');
      const nameInp = card.querySelector('.lab-card-name');
      const measInp = card.querySelector('.lab-card-measure');
      const benInp = card.querySelector('.lab-card-benefit');
      const certInp = card.querySelector('.lab-card-cert');
      const fallbackImg = defaultTestingLabCards[idx]?.img || 'assets/images/lab/hardness-testing.jpg?v=2';
      let imgVal = imgInp ? imgInp.value.trim() : fallbackImg;
      if (imgInp && imgInp.dataset.removed === 'true' && !imgVal) imgVal = '';

      updated.push({
        img: imgVal,
        tag: tagInp ? tagInp.value.trim() : '',
        caption: capInp ? capInp.value.trim() : '',
        name: nameInp ? nameInp.value.trim() : '',
        measure: measInp ? measInp.value.trim() : '',
        benefit: benInp ? benInp.value.trim() : '',
        cert: certInp ? certInp.value.trim() : ''
      });
    });
    currentLabCards = updated;
  }

  function addLabCard() {
    collectLabCardInputs();
    const nextNum = String(currentLabCards.length + 1).padStart(2, '0');
    currentLabCards.push({
      img: 'assets/images/lab/hardness-testing.jpg?v=2',
      tag: `Lab Facility ${nextNum}`,
      caption: 'KFS Quality Verification Test',
      name: 'Zinc Coating Adhesion & Uniformity Test:',
      measure: 'Coating thickness (GSM), bond uniformity, and surface finish accuracy.',
      benefit: 'Guarantees consistent corrosion resistance across every meter of fencing wire and structural post.',
      cert: '✓ ISO 9001 Quality Checked'
    });
    renderLabCards();
    markFormDirty(document.getElementById('labEditorForm'));
    showToast('New Testing Option added! Fill in the test details & photo, then click Save.');

    if (labCardsContainer && labCardsContainer.lastElementChild) {
      labCardsContainer.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      const nameInp = labCardsContainer.lastElementChild.querySelector('.lab-card-name');
      if (nameInp) { nameInp.focus(); nameInp.select(); }
    }
  }

  function removeLabCard(index) {
    collectLabCardInputs();
    const label = currentLabCards[index]?.name || `Facility ${index + 1}`;
    if (confirm(`Remove "${label}" from Testing Laboratory?`)) {
      currentLabCards.splice(index, 1);
      renderLabCards();
      markFormDirty(document.getElementById('labEditorForm'));
      showToast('✓ Testing option removed. Remember to click "Save Testing Lab".');
    }
  }

  function loadTestingLabData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let parsedLab = null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.testingLab) {
          parsedLab = parsed.testingLab;
        }
      }
      const lab = parsedLab ? { ...defaultTestingLab, ...parsedLab } : { ...defaultTestingLab };

      if (inpLabBadge) inpLabBadge.value = lab.badge || '';
      if (inpLabTitle) inpLabTitle.value = lab.title || '';
      if (inpLabSubtitle) inpLabSubtitle.value = lab.subtitle || '';
      if (inpLabGuarantee) inpLabGuarantee.value = lab.guarantee || '';

      currentLabCards = extractLabCards(parsedLab || defaultTestingLab);
      renderLabCards();
    } catch (e) {
      console.error('Error loading testing lab data:', e);
    }
  }

  function saveTestingLabData(opts = {}) {
    const imgChecks = [];
    if (labCardsContainer) {
      labCardsContainer.querySelectorAll('.lab-card-img').forEach(inp => {
        imgChecks.push({ el: inp, check: v => validateUrlFieldValue(v, { required: false, mode: 'image' }) });
      });
    }
    if (!validateEditorForm('labEditorForm', imgChecks)) return false;
    collectLabCardInputs();

    try {
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};

      siteData.testingLab = {
        badge: inpLabBadge ? inpLabBadge.value.trim() : defaultTestingLab.badge,
        title: inpLabTitle ? inpLabTitle.value.trim() : defaultTestingLab.title,
        subtitle: inpLabSubtitle ? inpLabSubtitle.value.trim() : defaultTestingLab.subtitle,
        cards: currentLabCards.map(c => ({ ...c })),
        guarantee: inpLabGuarantee ? inpLabGuarantee.value.trim() : defaultTestingLab.guarantee
      };

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('labEditorForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ Testing Laboratory saved! Changes are immediately live on about.html.');
      }
      return true;
    } catch (e) {
      console.error('Error saving testing lab data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetTestingLabDefaults() {
    if (confirmResetWithDirtyCheck('labEditorForm', 'Reset Testing Laboratory back to original website defaults?')) {
      if (inpLabBadge) inpLabBadge.value = defaultTestingLab.badge;
      if (inpLabTitle) inpLabTitle.value = defaultTestingLab.title;
      if (inpLabSubtitle) inpLabSubtitle.value = defaultTestingLab.subtitle;
      if (inpLabGuarantee) inpLabGuarantee.value = defaultTestingLab.guarantee;
      currentLabCards = defaultTestingLabCards.map(c => ({ ...c }));
      renderLabCards();

      if (saveTestingLabData({ skipSuccessToast: true })) {
        showToast('↺ Testing Laboratory reset to original website defaults.');
      }
    }
  }

  const labForm = document.getElementById('labEditorForm');
  if (labForm) labForm.addEventListener('submit', (e) => { e.preventDefault(); saveTestingLabData(); });
  const btnSaveLabTop = document.getElementById('btnSaveLabTop');
  if (btnSaveLabTop) btnSaveLabTop.addEventListener('click', () => saveTestingLabData());
  const btnResetLab = document.getElementById('btnResetLab');
  if (btnResetLab) btnResetLab.addEventListener('click', resetTestingLabDefaults);
  const btnLabAddNewTop = document.getElementById('btnLabAddNewTop');
  if (btnLabAddNewTop) btnLabAddNewTop.addEventListener('click', addLabCard);
  const btnLabAddNew = document.getElementById('btnLabAddNew');
  if (btnLabAddNew) btnLabAddNew.addEventListener('click', addLabCard);
  const btnLabAddNewBottom = document.getElementById('btnLabAddNewBottom');
  if (btnLabAddNewBottom) btnLabAddNewBottom.addEventListener('click', addLabCard);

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
    aboutOfferContainer.dataset.rendered = 'true';

    if (currentAboutOfferCards.length === 0) {
      aboutOfferContainer.innerHTML = `<div class="empty-cms-notice" style="padding: 18px; text-align: center; color: #64748b; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; margin-bottom: 12px;">No product offer cards in this list. Click <strong>"Add New Product Offer"</strong> to add one, or click <strong>Save</strong> to publish 0 items.</div>`;
      return;
    }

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
    if (!aboutOfferContainer || aboutOfferContainer.dataset.rendered !== 'true') return;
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
    currentAboutOfferCards = updated;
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
    markFormDirty(document.getElementById('aboutOfferEditorForm'));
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
      markFormDirty(document.getElementById('aboutOfferEditorForm'));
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
          if (Array.isArray(parsed.aboutOfferCards)) {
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

  function saveAboutOfferData(opts = {}) {
    const customChecks = [];
    if (aboutOfferContainer) {
      aboutOfferContainer.querySelectorAll('.offer-link-url').forEach(inp => {
        customChecks.push({ el: inp, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) });
      });
    }
    if (!validateEditorForm('aboutOfferEditorForm', customChecks)) return false;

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

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('aboutOfferEditorForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast(`✓ ${currentAboutOfferCards.length} Product Offers saved! Changes are immediately live on about.html.`);
      }
      return true;
    } catch (e) {
      console.error('Error saving about offer data:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetAboutOfferDefaults() {
    if (confirmResetWithDirtyCheck('aboutOfferEditorForm', 'Reset Section 5 (Products We\'re Offering) back to original website defaults?')) {
      if (inpAboutOfferBadge) inpAboutOfferBadge.value = defaultAboutOfferHeader.badge;
      if (inpAboutOfferTitle) inpAboutOfferTitle.value = defaultAboutOfferHeader.title;
      if (inpAboutOfferSubtitle) inpAboutOfferSubtitle.value = defaultAboutOfferHeader.subtitle;

      currentAboutOfferCards = defaultAboutOfferCards.map(c => ({ ...c }));
      renderAboutOfferCards();
      if (saveAboutOfferData({ skipSuccessToast: true })) {
        showToast('↺ Section 5 reset to original website defaults.');
      }
    }
  }

  const offerForm = document.getElementById('aboutOfferEditorForm');
  if (offerForm) offerForm.addEventListener('submit', (e) => { e.preventDefault(); saveAboutOfferData(); });
  const btnSaveAboutOfferTop = document.getElementById('btnSaveAboutOfferTop');
  if (btnSaveAboutOfferTop) btnSaveAboutOfferTop.addEventListener('click', () => saveAboutOfferData());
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

  function saveProdPageHeroData(opts = {}) {
    if (!validateEditorForm('prodPageHeroForm')) return false;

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
      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('prodPageHeroForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ Products Hero & Header saved! Live on products.html.');
      }
      return true;
    } catch (e) {
      console.error('Error saving products page hero:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetProdPageHeroDefaults() {
    if (confirmResetWithDirtyCheck('prodPageHeroForm', 'Reset Products Page Hero & Header back to defaults?')) {
      if (inpProdPageHeroTitle) inpProdPageHeroTitle.value = defaultProductsPageHero.heroTitle;
      if (inpProdPageHeroSubtitle) inpProdPageHeroSubtitle.value = defaultProductsPageHero.heroSubtitle;
      if (inpProdPageCatBadge) inpProdPageCatBadge.value = defaultProductsPageHero.catBadge;
      if (inpProdPageCatTitle) inpProdPageCatTitle.value = defaultProductsPageHero.catTitle;
      if (inpProdPageCatDesc) inpProdPageCatDesc.value = defaultProductsPageHero.catDesc;
      if (saveProdPageHeroData({ skipSuccessToast: true })) {
        showToast('↺ Products Page Hero & Header reset to defaults.');
      }
    }
  }

  function renderProdCatalogCards() {
    if (!prodCatalogContainer) return;
    prodCatalogContainer.innerHTML = '';
    prodCatalogContainer.dataset.rendered = 'true';

    if (currentProductsCatalog.length === 0) {
      prodCatalogContainer.innerHTML = `<div class="empty-cms-notice" style="padding: 18px; text-align: center; color: #64748b; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; margin-bottom: 12px;">No products in catalog. Click <strong>"Add New Product"</strong> to add one, or click <strong>Save</strong> to publish 0 items.</div>`;
      return;
    }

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

      const isExplicitlyRemoved = item.img === '';
      const imgSrc = isExplicitlyRemoved ? '' : (item.img || 'assets/images/about/weld-mesh-kfs.jpg?v=3');
      const defaultRef = (defaultProductsCatalog[index] && defaultProductsCatalog[index].img) || 'assets/images/about/weld-mesh-kfs.jpg?v=3';
      const isUploaded = imgSrc.startsWith('data:image');
      const imgStatus = isExplicitlyRemoved
        ? 'Image removed (click Save to apply)'
        : (isUploaded ? '✓ Custom uploaded product photo' : `Default: ${imgSrc.split('/').pop().split('?')[0]}`);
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
          <div class="image-upload-box" data-default-src="${escapeHtml(defaultRef)}">
            <img src="${escapeHtml(imgSrc || defaultRef)}" alt="Product preview" class="image-upload-preview prodcat-img-preview" onerror="this.src='assets/images/about/weld-mesh-kfs.jpg?v=3'">
            <div class="image-upload-meta">
              <input type="hidden" class="prodcat-img" value="${escapeHtml(imgSrc)}" data-default-src="${escapeHtml(defaultRef)}">
              <input type="file" id="${fileId}" class="image-file-input-hidden prodcat-img-file" accept="image/jpeg,image/png,image/webp,image/gif">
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

      const boxEl = card.querySelector('.image-upload-box');
      const imgInp = card.querySelector('.prodcat-img');
      if (isExplicitlyRemoved && imgInp) imgInp.dataset.removed = 'true';
      wireImageUploadWidget(boxEl, imgInp, {
        defaultSrc: defaultRef,
        uploadToast: `✓ Photo uploaded for "${item.title || 'Product'}"! Click Save Product Catalog.`,
        resetToast: '↺ Product photo restored to default. Click Save Product Catalog.'
      });
      updateUploadBoxDisplay(boxEl, isExplicitlyRemoved ? '' : imgSrc, defaultRef);

      prodCatalogContainer.appendChild(card);
    });

    applyFormMaxLengthConstraints(prodCatalogContainer);

    prodCatalogContainer.querySelectorAll('.btn-remove-prodcat').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index, 10);
        removeProdCatalogCard(idx);
      });
    });
  }

  function collectProdCatalogInputs() {
    if (!prodCatalogContainer || prodCatalogContainer.dataset.rendered !== 'true') return;
    const cards = prodCatalogContainer.querySelectorAll('.prodcat-card-item');

    const updated = [];
    cards.forEach(card => {
      const checkedCats = [];
      card.querySelectorAll('.prodcat-filter-cb:checked').forEach(cb => checkedCats.push(cb.value));
      const imgInp = card.querySelector('.prodcat-img');
      const imgVal = imgInp ? imgInp.value.trim() : '';
      const resolvedProdImg = imgVal
        ? imgVal
        : (imgInp && imgInp.dataset.removed === 'true' ? '' : 'assets/images/about/weld-mesh-kfs.jpg?v=3');

      updated.push({
        img: resolvedProdImg,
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
    markFormDirty(document.getElementById('prodPageCatalogForm'));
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
      markFormDirty(document.getElementById('prodPageCatalogForm'));
      showToast('✓ Product removed. Remember to click "Save Product Catalog".');
    }
  }

  function loadProdPageCatalogData() {
    try {
      const raw = localStorage.getItem('kfs_site_data');
      let list = defaultProductsCatalog.map(p => ({ ...p, categories: [...p.categories], specs: p.specs.map(s => ({ ...s })) }));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.productsCatalog)) {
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

  function saveProdPageCatalogData(opts = {}) {
    const customChecks = [];
    if (prodCatalogContainer) {
      prodCatalogContainer.querySelectorAll('.prodcat-quoteurl').forEach(inp => {
        customChecks.push({ el: inp, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) });
      });
    }
    if (!validateEditorForm('prodPageCatalogForm', customChecks)) return false;

    try {
      collectProdCatalogInputs();
      const raw = localStorage.getItem('kfs_site_data');
      const siteData = raw ? JSON.parse(raw) : {};
      siteData.productsCatalog = currentProductsCatalog;
      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('prodPageCatalogForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast(`✓ ${currentProductsCatalog.length} Products saved! Changes are live on products.html.`);
      }
      return true;
    } catch (e) {
      console.error('Error saving products catalog:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetProdPageCatalogDefaults() {
    if (confirmResetWithDirtyCheck('prodPageCatalogForm', 'Reset Product Catalog back to original 9 website defaults?')) {
      currentProductsCatalog = defaultProductsCatalog.map(p => ({
        ...p,
        categories: [...p.categories],
        specs: p.specs.map(s => ({ ...s }))
      }));
      renderProdCatalogCards();
      if (saveProdPageCatalogData({ skipSuccessToast: true })) {
        showToast('↺ Product Catalog reset to original 9 defaults.');
      }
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

  function saveProdPageStandardsData(opts = {}) {
    if (!validateEditorForm('prodPageStandardsForm')) return false;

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
      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('prodPageStandardsForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ Engineering Quality Standards saved! Live on products.html.');
      }
      return true;
    } catch (e) {
      console.error('Error saving products standards:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetProdPageStandardsDefaults() {
    if (confirmResetWithDirtyCheck('prodPageStandardsForm', 'Reset Quality Standards back to defaults?')) {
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
      if (saveProdPageStandardsData({ skipSuccessToast: true })) {
        showToast('↺ Quality Standards reset to defaults.');
      }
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

  function saveProdPageCtaData(opts = {}) {
    const valid = validateEditorForm('prodPageCtaForm', [
      { el: inpProdCustomBtn1Link, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) },
      { el: inpProdCustomBtn2Link, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) }
    ]);
    if (!valid) return false;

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
      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('prodPageCtaForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ Fabrication CTA saved! Live on products.html.');
      }
      return true;
    } catch (e) {
      console.error('Error saving products CTA:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetProdPageCtaDefaults() {
    if (confirmResetWithDirtyCheck('prodPageCtaForm', 'Reset Custom Fabrication CTA back to defaults?')) {
      if (inpProdCustomBadge) inpProdCustomBadge.value = defaultProductsCta.badge;
      if (inpProdCustomTitle) inpProdCustomTitle.value = defaultProductsCta.title;
      if (inpProdCustomDesc) inpProdCustomDesc.value = defaultProductsCta.desc;
      if (inpProdCustomBtn1Text) inpProdCustomBtn1Text.value = defaultProductsCta.btn1Text;
      if (inpProdCustomBtn1Link) inpProdCustomBtn1Link.value = defaultProductsCta.btn1Link;
      if (inpProdCustomBtn2Text) inpProdCustomBtn2Text.value = defaultProductsCta.btn2Text;
      if (inpProdCustomBtn2Link) inpProdCustomBtn2Link.value = defaultProductsCta.btn2Link;
      if (saveProdPageCtaData({ skipSuccessToast: true })) {
        showToast('↺ Custom Fabrication CTA reset to defaults.');
      }
    }
  }

  // Event Listeners for Products Page
  const prodPageHeroForm = document.getElementById('prodPageHeroForm');
  if (prodPageHeroForm) prodPageHeroForm.addEventListener('submit', (e) => { e.preventDefault(); saveProdPageHeroData(); });
  const btnSaveProdPageHeroTop = document.getElementById('btnSaveProdPageHeroTop');
  if (btnSaveProdPageHeroTop) btnSaveProdPageHeroTop.addEventListener('click', () => saveProdPageHeroData());
  const btnResetProdPageHero = document.getElementById('btnResetProdPageHero');
  if (btnResetProdPageHero) btnResetProdPageHero.addEventListener('click', resetProdPageHeroDefaults);

  const prodPageCatalogForm = document.getElementById('prodPageCatalogForm');
  if (prodPageCatalogForm) prodPageCatalogForm.addEventListener('submit', (e) => { e.preventDefault(); saveProdPageCatalogData(); });
  const btnSaveProdPageCatalogTop = document.getElementById('btnSaveProdPageCatalogTop');
  if (btnSaveProdPageCatalogTop) btnSaveProdPageCatalogTop.addEventListener('click', () => saveProdPageCatalogData());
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
  if (btnSaveProdPageStandardsTop) btnSaveProdPageStandardsTop.addEventListener('click', () => saveProdPageStandardsData());
  const btnResetProdPageStandards = document.getElementById('btnResetProdPageStandards');
  if (btnResetProdPageStandards) btnResetProdPageStandards.addEventListener('click', resetProdPageStandardsDefaults);

  const prodPageCtaForm = document.getElementById('prodPageCtaForm');
  if (prodPageCtaForm) prodPageCtaForm.addEventListener('submit', (e) => { e.preventDefault(); saveProdPageCtaData(); });
  const btnSaveProdPageCtaTop = document.getElementById('btnSaveProdPageCtaTop');
  if (btnSaveProdPageCtaTop) btnSaveProdPageCtaTop.addEventListener('click', () => saveProdPageCtaData());
  const btnResetProdPageCta = document.getElementById('btnResetProdPageCta');
  if (btnResetProdPageCta) btnResetProdPageCta.addEventListener('click', resetProdPageCtaDefaults);

  const btnSaveProductsPageTop = document.getElementById('btnSaveProductsPageTop');
  if (btnSaveProductsPageTop) btnSaveProductsPageTop.addEventListener('click', () => {
    const allSaved =
      saveProdPageHeroData({ silent: true }) &&
      saveProdPageCatalogData({ silent: true }) &&
      saveProdPageStandardsData({ silent: true }) &&
      saveProdPageCtaData({ silent: true });
    if (allSaved) {
      showToast('✓ All 4 sections of Products Page saved & synced to products.html!');
    }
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

  function saveContactPageHeroData(opts = {}) {
    const valid = validateEditorForm('contactPageHeroForm', [
      { el: inpCpQc1Link, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) },
      { el: inpCpQc2Link, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) },
      { el: inpCpQc3Link, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) },
      { el: inpCpQc4Link, check: v => validateUrlFieldValue(v, { required: true, mode: 'relative' }) }
    ]);
    if (!valid) return false;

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
      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('contactPageHeroForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ Contact Hero & Quick Cards saved! Live on contact.html.');
      }
      return true;
    } catch (e) {
      console.error('Error saving contact hero:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetContactPageHeroDefaults() {
    if (confirmResetWithDirtyCheck('contactPageHeroForm', 'Reset Contact Page Hero & Quick Cards back to defaults?')) {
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
      if (saveContactPageHeroData({ skipSuccessToast: true })) {
        showToast('↺ Contact Hero & Quick Cards reset to defaults.');
      }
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

  function saveContactPageMapData(opts = {}) {
    const valid = validateEditorForm('contactPageMapForm', [
      { el: inpCpMapEmbed, check: v => validateUrlFieldValue(v, { required: true, mode: 'mapEmbed' }) },
      { el: inpCpMapOpenUrl, check: v => validateUrlFieldValue(v, { required: true, mode: 'http' }) }
    ]);
    if (!valid) return false;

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
      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('contactPageMapForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ Contact Map & Pin settings saved! Live on contact.html.');
      }
      return true;
    } catch (e) {
      console.error('Error saving contact map:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetContactPageMapDefaults() {
    if (confirmResetWithDirtyCheck('contactPageMapForm', 'Reset Factory Map & Pin back to defaults?')) {
      if (inpCpMapEmbed) inpCpMapEmbed.value = defaultContactPageMap.embedUrl;
      if (inpCpMapPinTitle) inpCpMapPinTitle.value = defaultContactPageMap.pinTitle;
      if (inpCpMapPinSub) inpCpMapPinSub.value = defaultContactPageMap.pinSub;
      if (inpCpMapRatingVal) inpCpMapRatingVal.value = defaultContactPageMap.ratingVal;
      if (inpCpMapRatingCount) inpCpMapRatingCount.value = defaultContactPageMap.ratingCount;
      if (inpCpMapOpenUrl) inpCpMapOpenUrl.value = defaultContactPageMap.openUrl;
      if (saveContactPageMapData({ skipSuccessToast: true })) {
        showToast('↺ Factory Map & Pin reset to defaults.');
      }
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

  function saveContactPageDetailsData(opts = {}) {
    const valid = validateEditorForm('contactPageDetailsForm', [
      { el: inpCpPhone1, check: v => validatePhoneFieldValue(v, true) },
      { el: inpCpPhone2, check: v => validatePhoneFieldValue(v, true) },
      { el: inpCpFb, check: v => validateUrlFieldValue(v, { required: true, mode: 'http' }) },
      { el: inpCpIg, check: v => validateUrlFieldValue(v, { required: true, mode: 'http' }) },
      { el: inpCpYt, check: v => validateUrlFieldValue(v, { required: true, mode: 'http' }) },
      { el: inpCpWa, check: v => validateUrlFieldValue(v, { required: true, mode: 'http' }) }
    ]);
    if (!valid) return false;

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

      // Sync shared global contact info (phone1, phone2, email, whatsapp digits, socials)
      const waDigits = (details.wa || '').replace(/[^\d]/g, '');
      siteData.contact = {
        ...(siteData.contact || {}),
        phone1: details.phone1,
        phone2: details.phone2,
        email: details.email,
        whatsapp: waDigits || '919996825393',
        facebook: details.fb,
        instagram: details.ig,
        youtube: details.yt
      };

      if (!writeSiteDataSafe(siteData)) return false;
      clearFormDirty('contactPageDetailsForm');
      if (!opts.silent && !opts.skipSuccessToast) {
        showToast('✓ Contact Details & Socials saved! Primary phone & socials synced across all pages.');
      }
      return true;
    } catch (e) {
      console.error('Error saving contact details:', e);
      showToast('Failed to save data. Please check browser storage.', false);
      return false;
    }
  }

  function resetContactPageDetailsDefaults() {
    if (confirmResetWithDirtyCheck('contactPageDetailsForm', 'Reset Inquiry Box & Office Details back to defaults?')) {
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
      if (saveContactPageDetailsData({ skipSuccessToast: true })) {
        showToast('↺ Inquiry Box & Office Details reset to defaults.');
      }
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
  if (btnSaveContactHeroTop) btnSaveContactHeroTop.addEventListener('click', () => saveContactPageHeroData());
  const btnResetContactHero = document.getElementById('btnResetContactHero');
  if (btnResetContactHero) btnResetContactHero.addEventListener('click', resetContactPageHeroDefaults);

  const contactMapForm = document.getElementById('contactPageMapForm');
  if (contactMapForm) contactMapForm.addEventListener('submit', (e) => { e.preventDefault(); saveContactPageMapData(); });
  const btnSaveContactMapTop = document.getElementById('btnSaveContactMapTop');
  if (btnSaveContactMapTop) btnSaveContactMapTop.addEventListener('click', () => saveContactPageMapData());
  const btnResetContactMap = document.getElementById('btnResetContactMap');
  if (btnResetContactMap) btnResetContactMap.addEventListener('click', resetContactPageMapDefaults);

  const contactDetailsForm = document.getElementById('contactPageDetailsForm');
  if (contactDetailsForm) contactDetailsForm.addEventListener('submit', (e) => { e.preventDefault(); saveContactPageDetailsData(); });
  const btnSaveContactDetailsTop = document.getElementById('btnSaveContactDetailsTop');
  if (btnSaveContactDetailsTop) btnSaveContactDetailsTop.addEventListener('click', () => saveContactPageDetailsData());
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
    const allSaved =
      saveContactPageHeroData({ silent: true }) &&
      saveContactPageMapData({ silent: true }) &&
      saveContactPageDetailsData({ silent: true });
    if (allSaved) {
      showToast('✓ All Contact Us Page settings saved & synced to contact.html!');
    }
  });

  // ==========================================================================
  // PAGE 5: QUOTE & LEADS MANAGEMENT (kfs_quotes) — Phase 5 Part A
  // ==========================================================================
  const quotesSearchInput = document.getElementById('quotesSearchInput');
  const quotesTypeFilter = document.getElementById('quotesTypeFilter');
  const quotesProductFilter = document.getElementById('quotesProductFilter');
  const quotesListContainer = document.getElementById('quotesList');
  const quotesTotalBadge = document.getElementById('quotesTotalBadge');
  const quoteDetailsModal = document.getElementById('quoteDetailsModal');
  const quoteDetailsSubtitle = document.getElementById('quoteDetailsSubtitle');
  const quoteDetailsBody = document.getElementById('quoteDetailsBody');
  const btnRefreshQuotes = document.getElementById('btnRefreshQuotes');
  const btnClearAllQuotes = document.getElementById('btnClearAllQuotes');
  const btnCloseQuoteDetails = document.getElementById('btnCloseQuoteDetails');
  const btnCloseQuoteDetailsFooter = document.getElementById('btnCloseQuoteDetailsFooter');

  function resolveQuoteItemType(q) {
    if (!q || typeof q !== 'object') return 'quote';
    if (q.itemType) return String(q.itemType).toLowerCase() === 'product' ? 'product' : 'quote';
    return String(q.id || '').startsWith('PROD-') ? 'product' : 'quote';
  }

  function resolveQuoteServiceName(q) {
    if (!q || typeof q !== 'object') return '';
    return String(q.productName || q.fenceType || '').trim();
  }

  function resolveQuoteDateDisplay(q) {
    if (!q || typeof q !== 'object') return '';
    if (q.date) return String(q.date).trim();
    if (q.timestamp) {
      const parsed = Number(q.timestamp);
      if (!Number.isNaN(parsed) && parsed > 0) {
        try { return new Date(parsed).toLocaleString(); } catch (e) {}
      }
    }
    return '';
  }

  function closeQuoteDetailsModal() {
    if (quoteDetailsModal) quoteDetailsModal.style.display = 'none';
  }

  function openQuoteDetailsModal(lead) {
    if (!lead || !quoteDetailsBody || !quoteDetailsModal) return;
    const typeKey = resolveQuoteItemType(lead);
    const typeLabel = typeKey === 'product' ? 'Product Inquiry (Modal)' : 'Quote Request (Calculator)';
    const serviceName = resolveQuoteServiceName(lead) || 'Not specified';
    const dateStr = resolveQuoteDateDisplay(lead) || 'Not recorded';

    if (quoteDetailsSubtitle) {
      quoteDetailsSubtitle.textContent = `${lead.id || 'LEAD'} • ${typeLabel}`;
    }

    const detailRows = [
      ['Submission ID', lead.id || '—'],
      ['Source Type', typeLabel],
      ['Submitted Date / Time', dateStr],
      ['Customer Name', lead.name || '—'],
      ['Phone Number', lead.phone || '—']
    ];
    if (lead.email) detailRows.push(['Email Address', lead.email]);
    detailRows.push(['Product / Service', serviceName]);
    if (lead.perimeter) detailRows.push(['Perimeter / Land Size', lead.perimeter]);
    if (lead.message) detailRows.push(['Project Details / Message', lead.message]);

    quoteDetailsBody.innerHTML = detailRows.map(([label, val]) => `
      <div class="quote-detail-row" style="display:grid; grid-template-columns: 150px 1fr; gap: 10px; padding: 8px 10px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; font-size:12.5px;">
        <strong style="color:#475569;">${escapeHtml(label)}</strong>
        <span style="color:#0f172a; word-break:break-word;">${escapeHtml(String(val))}</span>
      </div>
    `).join('');

    quoteDetailsModal.style.display = 'flex';
  }

  function populateQuoteProductFilter(quotes) {
    if (!quotesProductFilter) return;
    const prevVal = quotesProductFilter.value || 'all';
    const productsSet = new Set();
    quotes.forEach(q => {
      const s = resolveQuoteServiceName(q);
      if (s) productsSet.add(s);
    });
    const sorted = Array.from(productsSet).sort((a, b) => a.localeCompare(b));
    quotesProductFilter.innerHTML = '<option value="all">All Products / Services</option>' +
      sorted.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
    if (sorted.includes(prevVal)) {
      quotesProductFilter.value = prevVal;
    } else {
      quotesProductFilter.value = 'all';
    }
  }

  function loadQuoteLeads() {
    if (!quotesListContainer) return;
    try {
      const raw = localStorage.getItem('kfs_quotes');
      let quotes = [];
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) quotes = parsed;
      }

      const quoteCount = quotes.filter(q => resolveQuoteItemType(q) === 'quote').length;
      const prodCount = quotes.filter(q => resolveQuoteItemType(q) === 'product').length;
      if (quotesTotalBadge) {
        quotesTotalBadge.textContent = `${quotes.length} Total (${quoteCount} Quote / ${prodCount} Product)`;
      }

      populateQuoteProductFilter(quotes);

      if (quotes.length === 0) {
        quotesListContainer.innerHTML = `<div class="empty-cms-notice" style="grid-column: 1 / -1; text-align:center; padding: 28px; color: #64748b; background: #f8fafc; border-radius: 10px; border: 1px dashed #cbd5e1;">No quote requests or product inquiries yet. Submissions from <code>quote.html</code> and <code>products.html</code> will appear here.</div>`;
        return;
      }

      const searchTerm = (quotesSearchInput ? quotesSearchInput.value : '').trim().toLowerCase();
      const typeFilter = quotesTypeFilter ? quotesTypeFilter.value : 'all';
      const productFilter = quotesProductFilter ? quotesProductFilter.value : 'all';

      // Annotate original indices so delete targets the exact stored record reliably
      const indexed = quotes.map((q, origIdx) => ({ q, origIdx }));
      const filtered = indexed.filter(({ q }) => {
        if (!q || typeof q !== 'object') return false;
        const typeKey = resolveQuoteItemType(q);
        const serviceName = resolveQuoteServiceName(q);

        if (typeFilter !== 'all' && typeKey !== typeFilter) return false;
        if (productFilter !== 'all' && serviceName !== productFilter) return false;

        if (searchTerm) {
          const haystack = [
            q.id, q.name, q.phone, q.email, serviceName, q.perimeter, q.message, resolveQuoteDateDisplay(q)
          ].filter(Boolean).join(' ').toLowerCase();
          if (!haystack.includes(searchTerm)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        quotesListContainer.innerHTML = `<div class="empty-cms-notice" style="grid-column: 1 / -1; text-align:center; padding: 24px; color: #64748b; background: #f8fafc; border-radius: 10px; border: 1px dashed #cbd5e1;">No matching leads found for your search or filter criteria.</div>`;
        return;
      }

      // Sort newest first by timestamp fallback to reverse storage order
      const sortedView = filtered.slice().sort((a, b) => {
        const ta = Number(a.q.timestamp || 0);
        const tb = Number(b.q.timestamp || 0);
        if (ta !== tb) return tb - ta;
        return a.origIdx - b.origIdx;
      });

      quotesListContainer.innerHTML = sortedView.map(({ q, origIdx }) => {
        const typeKey = resolveQuoteItemType(q);
        const badgeLabel = typeKey === 'product' ? 'Product Inquiry' : 'Quote Request';
        const serviceName = resolveQuoteServiceName(q) || 'General Inquiry';
        const dateStr = resolveQuoteDateDisplay(q);
        return `
          <div class="form-sub-card step-card-item quote-lead-card" data-orig-index="${origIdx}">
            <div class="step-card-header" style="gap:8px; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span class="step-badge-pill">${escapeHtml(q.id || 'LEAD')}</span>
                <span style="font-size:11px; font-weight:700; padding:3px 8px; border-radius:9999px; background:${typeKey === 'product' ? '#e0f2fe' : '#dcfce7'}; color:${typeKey === 'product' ? '#0369a1' : '#15803d'};">${badgeLabel}</span>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <button type="button" class="dash-btn btn-outline btn-view-quote" data-index="${origIdx}" style="min-height:28px; padding:4px 10px; font-size:12px;">View Details</button>
                <button type="button" class="btn-remove-member btn-delete-quote" data-index="${origIdx}" title="Delete this quote lead"><span>Delete</span></button>
              </div>
            </div>
            <div style="font-size:14px; font-weight:700; color:#0f172a; margin-bottom:4px;">${escapeHtml(q.name || 'Customer')}</div>
            <div style="font-size:12.5px; color:#334155; font-weight:600; margin-bottom:4px;">Product / Service: ${escapeHtml(serviceName)}</div>
            <div style="font-size:12.5px; color:#475569; margin-bottom:6px;">
              📞 ${escapeHtml(q.phone || '-')}${q.email ? ` &bull; ✉️ ${escapeHtml(q.email)}` : ''}
            </div>
            ${(q.perimeter || q.message) ? `<p style="font-size:12.5px; color:#1e293b; background:#f8fafc; padding:8px 10px; border-radius:6px; border:1px solid #e2e8f0; margin-bottom:6px;">${q.perimeter ? `<strong>Perimeter:</strong> ${escapeHtml(q.perimeter)}` : ''}${q.perimeter && q.message ? ' &bull; ' : ''}${q.message ? escapeHtml(q.message) : ''}</p>` : ''}
            ${dateStr ? `<div style="font-size:11px; color:#94a3b8;">Submitted: ${escapeHtml(dateStr)}</div>` : ''}
          </div>
        `;
      }).join('');

      quotesListContainer.querySelectorAll('.btn-view-quote').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.index, 10);
          const list = JSON.parse(localStorage.getItem('kfs_quotes') || '[]');
          if (list[idx]) openQuoteDetailsModal(list[idx]);
        });
      });

      quotesListContainer.querySelectorAll('.btn-delete-quote').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.index, 10);
          const list = JSON.parse(localStorage.getItem('kfs_quotes') || '[]');
          const target = list[idx];
          if (!target) return;
          const label = target.name || target.id || 'this lead';
          if (confirm(`Are you sure you want to delete the quote/inquiry lead from "${label}"?`)) {
            list.splice(idx, 1);
            localStorage.setItem('kfs_quotes', JSON.stringify(list));
            loadQuoteLeads();
            showToast('✓ Quote lead deleted.');
          }
        });
      });
    } catch (e) {
      console.error('Error loading quote leads:', e);
    }
  }

  if (quotesSearchInput) quotesSearchInput.addEventListener('input', loadQuoteLeads);
  if (quotesTypeFilter) quotesTypeFilter.addEventListener('change', loadQuoteLeads);
  if (quotesProductFilter) quotesProductFilter.addEventListener('change', loadQuoteLeads);
  if (btnRefreshQuotes) btnRefreshQuotes.addEventListener('click', () => { loadQuoteLeads(); showToast('↻ Quote & product leads refreshed.'); });
  if (btnClearAllQuotes) {
    btnClearAllQuotes.addEventListener('click', () => {
      if (confirm('Are you sure you want to permanently clear all quote requests and product leads?')) {
        localStorage.setItem('kfs_quotes', '[]');
        loadQuoteLeads();
        showToast('✓ All quote leads cleared.');
      }
    });
  }
  if (btnCloseQuoteDetails) btnCloseQuoteDetails.addEventListener('click', closeQuoteDetailsModal);
  if (btnCloseQuoteDetailsFooter) btnCloseQuoteDetailsFooter.addEventListener('click', closeQuoteDetailsModal);
  if (quoteDetailsModal) {
    quoteDetailsModal.addEventListener('click', (e) => {
      if (e.target === quoteDetailsModal) closeQuoteDetailsModal();
    });
  }

  function reloadAllDashboardSections() {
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
    loadQuoteLeads();
    dirtyForms.clear();
    applyFormMaxLengthConstraints();
  }

  // Unsaved-changes browser navigation guard
  if (!window.__kfsBeforeUnloadWired) {
    window.__kfsBeforeUnloadWired = true;
    window.addEventListener('beforeunload', (e) => {
      if (dirtyForms.size > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  // Cross-tab localStorage inbox auto-refresh (Contact Inquiries & Quote Leads)
  if (!window.__kfsStorageListenerWired) {
    window.__kfsStorageListenerWired = true;
    window.addEventListener('storage', (e) => {
      if (!e || !e.key) {
        loadContactLeads();
        loadQuoteLeads();
        return;
      }
      if (e.key === 'kfs_messages') {
        loadContactLeads();
      } else if (e.key === 'kfs_quotes') {
        loadQuoteLeads();
      }
    });
  }

  // Initial Load of all sections
  initStaticImageUploadWidgets();
  reloadAllDashboardSections();
  isDashboardInitialized = true;
});
