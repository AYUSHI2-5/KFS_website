/**
 * KFS Admin Panel Logic - Kisan Fencing Solutions
 * Pure Vanilla JavaScript (Zero Dependencies)
 * Handles:
 * 1. Default site data extraction & initialization
 * 2. Section-wise editing & reactive forms
 * 3. Dynamic repeatable card lists (Products, Team, Testimonials, Catalog)
 * 4. LocalStorage persistence (kfs_site_data)
 * 5. Inquiries inbox viewer (Quotes & Contact submissions)
 * 6. Backup JSON export/import & factory reset
 * 7. Live Toast Notifications
 */

const KFS_STORAGE_KEY = 'kfs_site_data';
const KFS_QUOTES_KEY = 'kfs_quotes';
const KFS_MESSAGES_KEY = 'kfs_messages';

// Default Baseline Content matching live website
const KFS_DEFAULT_DATA = {
  contact: {
    phone1: "+91 9996825393",
    phone2: "+91 9991312539",
    whatsapp: "919996825393",
    email: "kisansolutions1@gmail.com",
    hours: "Mon - Sun 7:00 AM - 9:00 PM",
    address: "Paposa - Bawanikhera Road, Paposa, District - Bhiwani, Haryana - 127035",
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
    youtube: "https://youtube.com"
  },
  hero: {
    badge: "India's Leading Agro & Solar Fencing Solutions",
    title: "Engineered Boundary & Agricultural Fencing That Endures",
    subtitle: "Heavy-duty anti-rust zinc-aluminium GI chain link, weld mesh, barbed wire, and turnkey security fencing installed across India with a 15-year service life guarantee.",
    primaryText: "Get Fencing Quote",
    primaryLink: "quote.html",
    secondaryText: "Explore Products",
    secondaryLink: "products.html"
  },
  stats: {
    val1: "14+",
    lbl1: "States Across India",
    val2: "2500+",
    lbl2: "Turnkey Installations",
    val3: "18,000+",
    lbl3: "Acres Protected",
    val4: "99.4%",
    lbl4: "Client Satisfaction"
  },
  about: {
    tag: "WHO WE ARE",
    title: "Protecting India's Farmlands, Solar Parks & Industrial Hubs",
    p1: "Kisaan Fencing Solutions (KFS) is India's premier manufacturer and turnkey contractor for agricultural, industrial, and high-security perimeter boundaries.",
    p2: "We engineer heavy-galvanized chain link, 3D weld mesh, high-tensile barbed wire, concertina razor coils, and solar zatka deterrents engineered to withstand harsh weathering and extreme wildlife pressure.",
    feat1Title: "Anti-Rust Triple Zinc Coating",
    feat1Desc: "Hot-dipped heavy zinc coating conforming to IS 280 standards.",
    feat2Title: "Wildlife & Intrusion Proof",
    feat2Desc: "Specially calibrated apertures preventing Nilgai, wild boars, and stray livestock.",
    feat3Title: "Rapid Turnkey Execution",
    feat3Desc: "Comprehensive supply, post erection, anchoring, and wire tensioning by certified crews."
  },
  process: {
    s1Title: "On-Site Consultation",
    s1Desc: "Perimeter evaluation, terrain inspection, and threat analysis for custom boundary planning.",
    s2Title: "Engineering & Material Selection",
    s2Desc: "Calibrating wire gauge, zinc coating grade, and post spacing tailored to project longevity.",
    s3Title: "Precision Factory Fabrication",
    s3Desc: "Heavy-duty weaving, automated spot welding, and rigorous laboratory quality checks.",
    s4Title: "Turnkey Site Installation",
    s4Desc: "Civil excavation, concrete pole anchoring, high-tension stretching, and final handover."
  },
  homeProducts: [
    {
      name: "Kisan Wire Agro Fence",
      tag: "Agricultural Protection",
      desc: "High-tensile zinc-galvanized woven wire engineered for complete farm & crop defense.",
      link: "products.html#farm"
    },
    {
      name: "Solar Farm Security Fence",
      tag: "Renewable Energy",
      desc: "Anti-climb galvanized perimeter enclosure designed for mega-watt utility solar parks.",
      link: "products.html#solar"
    },
    {
      name: "Galvanized GI Chain Link",
      tag: "Boundary Security",
      desc: "Heavy-gauge hot-dipped diamond woven mesh for residential, industrial, and institutional yards.",
      link: "products.html#mesh"
    },
    {
      name: "Industrial 3D Weld Mesh",
      tag: "Commercial & Infra",
      desc: "Rigid V-bend welded panels with anti-corrosive powder coating for high-security perimeters.",
      link: "products.html#mesh"
    },
    {
      name: "High-Tensile Barbed Wire",
      tag: "Boundary Deterrent",
      desc: "Double-strand galvanized wire with 4-point sharp barbs resisting weathering and physical sag.",
      link: "products.html#farm"
    },
    {
      name: "Concertina Razor Wire",
      tag: "High Security",
      desc: "Spiral stainless / galvanized blade coils for maximum anti-intrusion perimeter topping.",
      link: "products.html#solar"
    },
    {
      name: "Heavy-Duty Boundary Gates",
      tag: "Perimeter Access",
      desc: "Custom swing and sliding industrial steel gates engineered for vehicular and farm clearance.",
      link: "products.html#gates"
    },
    {
      name: "Solar Zatka Deterrent Fence",
      tag: "Smart Farm Defense",
      desc: "Safe, non-lethal pulsed energizer boundary safeguarding crops against nilgai and wild boar herds.",
      link: "products.html#farm"
    }
  ],
  cta: {
    title: "Need Custom Perimeter Security or Bulk Farm Fencing?",
    subtitle: "Get factory-direct pricing, on-site survey guidance, and a comprehensive itemized estimate tailored to your project boundary.",
    btn1Text: "Call +91 9996825393",
    btn1Link: "tel:+919996825393",
    btn2Text: "Get Instant Quote",
    btn2Link: "quote.html"
  },
  team: [
    {
      name: "KP Sihag",
      role: "Founder & CEO",
      phone: "+91 9996825393",
      image: "assets/images/team/kp-sihag-hd.jpg"
    },
    {
      name: "Arvind Sangwan",
      role: "Director of Operations",
      phone: "+91 9991312539",
      image: "assets/images/team/arvind-sangwan.jpg"
    },
    {
      name: "Deepak Singh",
      role: "Head of Project Engineering",
      phone: "+91 9996825393",
      image: "assets/images/team/deepak-singh.jpg"
    },
    {
      name: "Ankit Singh",
      role: "Chief Quality Officer",
      phone: "+91 9996825393",
      image: "assets/images/team/ankit-singh.jpg"
    }
  ],
  testimonials: [
    {
      name: "Jasbir Singh",
      role: "Progressive Organic Farmer, Haryana",
      quote: "KFS installed complete agro fencing across my 15-acre mustard farmland. Zero nilgai intrusion since 2 years. Solid material and prompt installation.",
      rating: "5.0 ★★★★★"
    },
    {
      name: "Kuldeep Singh",
      role: "Solar Plant Operator, Rajasthan",
      quote: "Turnkey perimeter security for our 5MW solar project was executed on schedule. Heavy zinc coating and sturdy Y-poles withstand severe desert winds perfectly.",
      rating: "5.0 ★★★★★"
    },
    {
      name: "Rajesh Sharma",
      role: "Industrial Estate Manager, Gujarat",
      quote: "The 3D weld mesh installed around our manufacturing boundary looks immaculate and provides exceptional security. Factory direct pricing was unmatched.",
      rating: "5.0 ★★★★★"
    }
  ],
  articles: {
    title: "Nilgai & Wild Boar Crop Protection: The Complete Fencing Guide",
    category: "AGRICULTURE",
    author: "KFS Engineering Desk",
    date: "November 2026",
    excerpt: "Learn how heavy-gauge high-tensile wire and engineered solar zatka boundary systems prevent seasonal crop destruction and save agricultural yields."
  },
  aboutPage: {
    mission: "To provide world-class, anti-corrosive, engineered boundary fencing that protects farmlands and critical infrastructure across India at factory-direct rates.",
    vision: "To be India's most trusted boundary engineering partner, recognized for zero-compromise metallurgical quality and turnkey installation excellence.",
    labTensile: "High-tensile wire calibrated to withstand 1200+ MPa without elongation.",
    labSalt: "Conforms to 500+ hours continuous ASTM B117 salt fog exposure.",
    labHardness: "Micro-structural testing ensures heavy zinc coating adherence with zero flaking."
  },
  catalog: [
    {
      name: "Kisan Wire Agro Fence",
      category: "Agricultural Security",
      specs: "2.5mm High-Tensile Wire | Heavy Zinc 240g/m² | Knotted Mesh",
      desc: "Designed specifically to counter heavy animal pressure including nilgai and wild boars without sag or corrosion."
    },
    {
      name: "Solar Farm Perimeter Fence",
      category: "Solar & Utilities",
      specs: "2.5m - 3.0m Height | Anti-Climb Aperture | Hot-Dip Galvanized",
      desc: "High-security chain link and welded mesh systems meeting international utility solar park specifications."
    },
    {
      name: "Galvanized GI Chain Link",
      category: "Perimeter Mesh",
      specs: "8 to 12 Gauge Wire | 50mm - 100mm Diamond Apertures",
      desc: "Continuous woven mesh with double-twisted or knuckled selvage for all-weather boundary demarcation."
    },
    {
      name: "Industrial 3D Weld Mesh",
      category: "Commercial & Infra",
      specs: "4.0mm - 5.0mm Steel Wire | Polyester Powder Coated | V-Reinforced",
      desc: "Contemporary, high-visibility perimeter panels engineered for commercial parks, schools, and industrial premises."
    },
    {
      name: "High-Tensile Barbed Wire",
      category: "Farm Security",
      specs: "12x14 Gauge | 4-Point Sharp Barbs | 75mm Spacing",
      desc: "Engineered from premium high-carbon wire that maintains structural tension through extreme summer and winter cycles."
    },
    {
      name: "Concertina Razor Wire Coils",
      category: "High Security",
      specs: "450mm - 900mm Diameter | CBT-65 & BTO-22 Blades",
      desc: "Continuous spiral coils with razor-sharp steel punches mounted on Y-pole overhangs for zero-compromise anti-trespass."
    },
    {
      name: "Heavy-Duty Boundary Gates",
      category: "Access Systems",
      specs: "Double Swing & Sliding | Heavy Structural Steel | Padlock Ready",
      desc: "Custom-manufactured vehicular access gates matching fence height and wire mesh specifications."
    },
    {
      name: "Solar Zatka Animal Deterrent",
      category: "Agricultural Defense",
      specs: "Solar Energizer | 8000V Safe Pulsed DC | Battery Backup",
      desc: "Humane and non-lethal micro-current electric fence preventing wild animals from penetrating agricultural crops."
    },
    {
      name: "Anti-Climb Perimeter Wall Spikes",
      category: "Wall Security",
      specs: "Galvanized Pressed Steel | 100mm Spike Height | Pre-Drilled",
      desc: "Formidable physical barrier mounted on boundary walls and gate tops to deter unauthorized scaling."
    }
  ],
  footer: {
    about: "Kisaan Fencing Solutions (KFS) is India's leading manufacturer of high-tensile agricultural boundary fences, solar power plant security enclosures, and industrial perimeter solutions.",
    copyright: "© 2026 Kisaan Fencing Solutions (KFS). All Rights Reserved."
  }
};

// Application State
let currentData = {};
let hasUnsavedChanges = false;

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupTabNavigation();
  populateForms();
  renderDynamicLists();
  setupSaveListeners();
  loadInquiries();
  setupBackupHandlers();
});

// Load Data from LocalStorage with baseline fallback
function loadData() {
  try {
    const stored = localStorage.getItem(KFS_STORAGE_KEY);
    if (stored) {
      currentData = JSON.parse(stored);
      // Merge with defaults to ensure all keys exist
      currentData = deepMerge(KFS_DEFAULT_DATA, currentData);
    } else {
      currentData = JSON.parse(JSON.stringify(KFS_DEFAULT_DATA));
    }
  } catch (err) {
    console.error('Error loading admin data:', err);
    currentData = JSON.parse(JSON.stringify(KFS_DEFAULT_DATA));
  }
}

// Deep merge helper
function deepMerge(target, source) {
  const result = JSON.parse(JSON.stringify(target));
  if (!source) return result;
  for (const key of Object.keys(source)) {
    if (source[key] instanceof Object && !Array.isArray(source[key])) {
      result[key] = deepMerge(result[key] || {}, source[key]);
    } else {
      result[key] = source[key];
    }
  }
  return result;
}

// Tab Switching
function setupTabNavigation() {
  const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
  const panels = document.querySelectorAll('.tab-panel');

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetTabId = item.getAttribute('data-tab');
      if (!targetTabId) return;

      navItems.forEach(n => n.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));

      item.classList.add('active');
      const targetPanel = document.getElementById(targetTabId);
      if (targetPanel) {
        targetPanel.classList.add('active');
      }

      // Scroll to top of main area
      const mainEl = document.querySelector('.admin-main');
      if (mainEl) mainEl.scrollTop = 0;
    });
  });
}

// Populate standard form fields
function populateForms() {
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val || '';
  };

  // Contact
  const c = currentData.contact || {};
  setVal('contact_phone1', c.phone1);
  setVal('contact_phone2', c.phone2);
  setVal('contact_whatsapp', c.whatsapp);
  setVal('contact_email', c.email);
  setVal('contact_hours', c.hours);
  setVal('contact_address', c.address);
  setVal('contact_facebook', c.facebook);
  setVal('contact_instagram', c.instagram);
  setVal('contact_youtube', c.youtube);

  // Hero
  const h = currentData.hero || {};
  setVal('hero_badge', h.badge);
  setVal('hero_title', h.title);
  setVal('hero_subtitle', h.subtitle);
  setVal('hero_primary_text', h.primaryText);
  setVal('hero_primary_link', h.primaryLink);
  setVal('hero_secondary_text', h.secondaryText);
  setVal('hero_secondary_link', h.secondaryLink);

  // Stats
  const s = currentData.stats || {};
  setVal('stats_val1', s.val1);
  setVal('stats_lbl1', s.lbl1);
  setVal('stats_val2', s.val2);
  setVal('stats_lbl2', s.lbl2);
  setVal('stats_val3', s.val3);
  setVal('stats_lbl3', s.lbl3);
  setVal('stats_val4', s.val4);
  setVal('stats_lbl4', s.lbl4);

  // About Section
  const a = currentData.about || {};
  setVal('about_tag', a.tag);
  setVal('about_title', a.title);
  setVal('about_p1', a.p1);
  setVal('about_p2', a.p2);
  setVal('about_feat1_title', a.feat1Title);
  setVal('about_feat1_desc', a.feat1Desc);
  setVal('about_feat2_title', a.feat2Title);
  setVal('about_feat2_desc', a.feat2Desc);
  setVal('about_feat3_title', a.feat3Title);
  setVal('about_feat3_desc', a.feat3Desc);

  // Process
  const pr = currentData.process || {};
  setVal('process_s1_title', pr.s1Title);
  setVal('process_s1_desc', pr.s1Desc);
  setVal('process_s2_title', pr.s2Title);
  setVal('process_s2_desc', pr.s2Desc);
  setVal('process_s3_title', pr.s3Title);
  setVal('process_s3_desc', pr.s3Desc);
  setVal('process_s4_title', pr.s4Title);
  setVal('process_s4_desc', pr.s4Desc);

  // CTA
  const ct = currentData.cta || {};
  setVal('cta_title', ct.title);
  setVal('cta_subtitle', ct.subtitle);
  setVal('cta_btn1_text', ct.btn1Text);
  setVal('cta_btn2_text', ct.btn2Text);

  // Articles
  const ar = currentData.articles || {};
  setVal('article_title', ar.title);
  setVal('article_category', ar.category);
  setVal('article_author', ar.author);
  setVal('article_date', ar.date);
  setVal('article_excerpt', ar.excerpt);

  // About Page
  const ap = currentData.aboutPage || {};
  setVal('aboutpage_mission', ap.mission);
  setVal('aboutpage_vision', ap.vision);
  setVal('lab_tensile', ap.labTensile);
  setVal('lab_salt', ap.labSalt);
  setVal('lab_hardness', ap.labHardness);

  // Footer
  const f = currentData.footer || {};
  setVal('footer_about', f.about);
  setVal('footer_copyright', f.copyright);

  // Track edits to show floating save bar
  document.querySelectorAll('.form-control').forEach(input => {
    input.addEventListener('input', () => {
      markUnsaved();
    });
  });
}

function markUnsaved() {
  hasUnsavedChanges = true;
  const bar = document.getElementById('floatingBar');
  if (bar) bar.classList.add('visible');
}

function markSaved() {
  hasUnsavedChanges = false;
  const bar = document.getElementById('floatingBar');
  if (bar) bar.classList.remove('visible');
}

// Render dynamic card lists
function renderDynamicLists() {
  renderHomeProducts();
  renderTeamMembers();
  renderTestimonials();
  renderCatalog();
}

function renderHomeProducts() {
  const container = document.getElementById('homeProductsList');
  if (!container) return;
  container.innerHTML = '';

  const list = currentData.homeProducts || [];
  list.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'dynamic-item-card';
    card.innerHTML = `
      <div class="item-card-header">
        <span class="item-card-title">📦 Product #${index + 1}: ${item.name || 'Untitled'}</span>
        <button type="button" class="btn-remove-item" onclick="removeHomeProduct(${index})">Remove</button>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>Product Name</label>
          <input type="text" class="form-control" value="${escapeHtml(item.name || '')}" oninput="updateHomeProduct(${index}, 'name', this.value)">
        </div>
        <div class="form-group flex-1">
          <label>Category Badge Tag</label>
          <input type="text" class="form-control" value="${escapeHtml(item.tag || '')}" oninput="updateHomeProduct(${index}, 'tag', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label>Short Description</label>
        <textarea class="form-control" rows="2" oninput="updateHomeProduct(${index}, 'desc', this.value)">${escapeHtml(item.desc || '')}</textarea>
      </div>
      <div class="form-group">
        <label>Button Link</label>
        <input type="text" class="form-control" value="${escapeHtml(item.link || '')}" oninput="updateHomeProduct(${index}, 'link', this.value)">
      </div>
    `;
    container.appendChild(card);
  });

  const addBtn = document.getElementById('btnAddHomeProduct');
  if (addBtn) {
    addBtn.onclick = () => {
      if (!currentData.homeProducts) currentData.homeProducts = [];
      currentData.homeProducts.push({
        name: "New Security Fencing",
        tag: "Perimeter Defense",
        desc: "Engineered heavy-duty fence system customized for site boundaries.",
        link: "products.html"
      });
      renderHomeProducts();
      markUnsaved();
    };
  }
}

window.updateHomeProduct = (index, field, val) => {
  if (currentData.homeProducts && currentData.homeProducts[index]) {
    currentData.homeProducts[index][field] = val;
    markUnsaved();
  }
};

window.removeHomeProduct = (index) => {
  if (confirm("Are you sure you want to remove this product?")) {
    currentData.homeProducts.splice(index, 1);
    renderHomeProducts();
    markUnsaved();
  }
};

// Render Team Members
function renderTeamMembers() {
  const container = document.getElementById('teamMembersList');
  if (!container) return;
  container.innerHTML = '';

  const list = currentData.team || [];
  list.forEach((m, index) => {
    const card = document.createElement('div');
    card.className = 'dynamic-item-card';
    card.innerHTML = `
      <div class="item-card-header">
        <span class="item-card-title">👤 ${m.name || 'Team Member'} (${m.role || ''})</span>
        <button type="button" class="btn-remove-item" onclick="removeTeamMember(${index})">Remove</button>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>Full Name</label>
          <input type="text" class="form-control" value="${escapeHtml(m.name || '')}" oninput="updateTeamMember(${index}, 'name', this.value)">
        </div>
        <div class="form-group flex-1">
          <label>Role / Designation</label>
          <input type="text" class="form-control" value="${escapeHtml(m.role || '')}" oninput="updateTeamMember(${index}, 'role', this.value)">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>Direct Phone Number</label>
          <input type="text" class="form-control" value="${escapeHtml(m.phone || '')}" oninput="updateTeamMember(${index}, 'phone', this.value)">
        </div>
        <div class="form-group flex-1">
          <label>Photo Image Path</label>
          <input type="text" class="form-control" value="${escapeHtml(m.image || '')}" oninput="updateTeamMember(${index}, 'image', this.value)">
        </div>
      </div>
    `;
    container.appendChild(card);
  });

  const addBtn = document.getElementById('btnAddTeamMember');
  if (addBtn) {
    addBtn.onclick = () => {
      if (!currentData.team) currentData.team = [];
      currentData.team.push({
        name: "New Team Member",
        role: "Field Installation Specialist",
        phone: "+91 9996825393",
        image: "assets/images/team/team-kfs.jpg"
      });
      renderTeamMembers();
      markUnsaved();
    };
  }
}

window.updateTeamMember = (index, field, val) => {
  if (currentData.team && currentData.team[index]) {
    currentData.team[index][field] = val;
    markUnsaved();
  }
};

window.removeTeamMember = (index) => {
  if (confirm("Remove this team member?")) {
    currentData.team.splice(index, 1);
    renderTeamMembers();
    markUnsaved();
  }
};

// Render Testimonials
function renderTestimonials() {
  const container = document.getElementById('testimonialsList');
  if (!container) return;
  container.innerHTML = '';

  const list = currentData.testimonials || [];
  list.forEach((t, index) => {
    const card = document.createElement('div');
    card.className = 'dynamic-item-card';
    card.innerHTML = `
      <div class="item-card-header">
        <span class="item-card-title">💬 ${t.name || 'Client Review'}</span>
        <button type="button" class="btn-remove-item" onclick="removeTestimonial(${index})">Remove</button>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>Client Name</label>
          <input type="text" class="form-control" value="${escapeHtml(t.name || '')}" oninput="updateTestimonial(${index}, 'name', this.value)">
        </div>
        <div class="form-group flex-1">
          <label>Client Designation & Location</label>
          <input type="text" class="form-control" value="${escapeHtml(t.role || '')}" oninput="updateTestimonial(${index}, 'role', this.value)">
        </div>
        <div class="form-group" style="width: 150px;">
          <label>Rating Badge</label>
          <input type="text" class="form-control" value="${escapeHtml(t.rating || '5.0 ★★★★★')}" oninput="updateTestimonial(${index}, 'rating', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label>Feedback / Quote</label>
        <textarea class="form-control" rows="2" oninput="updateTestimonial(${index}, 'quote', this.value)">${escapeHtml(t.quote || '')}</textarea>
      </div>
    `;
    container.appendChild(card);
  });

  const addBtn = document.getElementById('btnAddTestimonial');
  if (addBtn) {
    addBtn.onclick = () => {
      if (!currentData.testimonials) currentData.testimonials = [];
      currentData.testimonials.push({
        name: "Satisfied Customer",
        role: "Farm Owner, Punjab",
        quote: "Outstanding fencing quality and quick turnkey execution by the KFS team.",
        rating: "5.0 ★★★★★"
      });
      renderTestimonials();
      markUnsaved();
    };
  }
}

window.updateTestimonial = (index, field, val) => {
  if (currentData.testimonials && currentData.testimonials[index]) {
    currentData.testimonials[index][field] = val;
    markUnsaved();
  }
};

window.removeTestimonial = (index) => {
  if (confirm("Remove this review?")) {
    currentData.testimonials.splice(index, 1);
    renderTestimonials();
    markUnsaved();
  }
};

// Render Products Catalog (9 Items)
function renderCatalog() {
  const container = document.getElementById('catalogList');
  if (!container) return;
  container.innerHTML = '';

  const list = currentData.catalog || [];
  list.forEach((p, index) => {
    const card = document.createElement('div');
    card.className = 'dynamic-item-card';
    card.innerHTML = `
      <div class="item-card-header">
        <span class="item-card-title">🛡️ Catalog Item #${index + 1}: ${p.name || ''}</span>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>Product Name</label>
          <input type="text" class="form-control" value="${escapeHtml(p.name || '')}" oninput="updateCatalog(${index}, 'name', this.value)">
        </div>
        <div class="form-group flex-1">
          <label>Category Badge</label>
          <input type="text" class="form-control" value="${escapeHtml(p.category || '')}" oninput="updateCatalog(${index}, 'category', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label>Key Specifications</label>
        <input type="text" class="form-control" value="${escapeHtml(p.specs || '')}" oninput="updateCatalog(${index}, 'specs', this.value)">
      </div>
      <div class="form-group">
        <label>Description & Applications</label>
        <textarea class="form-control" rows="2" oninput="updateCatalog(${index}, 'desc', this.value)">${escapeHtml(p.desc || '')}</textarea>
      </div>
    `;
    container.appendChild(card);
  });
}

window.updateCatalog = (index, field, val) => {
  if (currentData.catalog && currentData.catalog[index]) {
    currentData.catalog[index][field] = val;
    markUnsaved();
  }
};

// Save logic
function setupSaveListeners() {
  // Save section buttons
  document.querySelectorAll('.btn-save-section').forEach(btn => {
    btn.addEventListener('click', () => {
      saveAllData();
      const sec = btn.getAttribute('data-section') || 'Section';
      showToast(`✓ ${sec.toUpperCase()} saved successfully! Live website updated.`, 'success');
    });
  });

  // Topbar Save All
  const topSave = document.getElementById('btnSaveAllTop');
  if (topSave) {
    topSave.addEventListener('click', () => {
      saveAllData();
      showToast('✓ All website sections saved successfully! Live website updated.', 'success');
    });
  }

  // Quick save floating bar
  const quickSave = document.getElementById('btnQuickSave');
  if (quickSave) {
    quickSave.addEventListener('click', () => {
      saveAllData();
      showToast('✓ All changes saved and synchronized!', 'success');
    });
  }
}

function collectFormData() {
  const getVal = (id) => (document.getElementById(id)?.value || '').trim();

  // Contact
  currentData.contact = {
    phone1: getVal('contact_phone1'),
    phone2: getVal('contact_phone2'),
    whatsapp: getVal('contact_whatsapp'),
    email: getVal('contact_email'),
    hours: getVal('contact_hours'),
    address: getVal('contact_address'),
    facebook: getVal('contact_facebook'),
    instagram: getVal('contact_instagram'),
    youtube: getVal('contact_youtube')
  };

  // Hero
  currentData.hero = {
    badge: getVal('hero_badge'),
    title: getVal('hero_title'),
    subtitle: getVal('hero_subtitle'),
    primaryText: getVal('hero_primary_text'),
    primaryLink: getVal('hero_primary_link'),
    secondaryText: getVal('hero_secondary_text'),
    secondaryLink: getVal('hero_secondary_link')
  };

  // Stats
  currentData.stats = {
    val1: getVal('stats_val1'),
    lbl1: getVal('stats_lbl1'),
    val2: getVal('stats_val2'),
    lbl2: getVal('stats_lbl2'),
    val3: getVal('stats_val3'),
    lbl3: getVal('stats_lbl3'),
    val4: getVal('stats_val4'),
    lbl4: getVal('stats_lbl4')
  };

  // About
  currentData.about = {
    tag: getVal('about_tag'),
    title: getVal('about_title'),
    p1: getVal('about_p1'),
    p2: getVal('about_p2'),
    feat1Title: getVal('about_feat1_title'),
    feat1Desc: getVal('about_feat1_desc'),
    feat2Title: getVal('about_feat2_title'),
    feat2Desc: getVal('about_feat2_desc'),
    feat3Title: getVal('about_feat3_title'),
    feat3Desc: getVal('about_feat3_desc')
  };

  // Process
  currentData.process = {
    s1Title: getVal('process_s1_title'),
    s1Desc: getVal('process_s1_desc'),
    s2Title: getVal('process_s2_title'),
    s2Desc: getVal('process_s2_desc'),
    s3Title: getVal('process_s3_title'),
    s3Desc: getVal('process_s3_desc'),
    s4Title: getVal('process_s4_title'),
    s4Desc: getVal('process_s4_desc')
  };

  // CTA
  currentData.cta = {
    title: getVal('cta_title'),
    subtitle: getVal('cta_subtitle'),
    btn1Text: getVal('cta_btn1_text'),
    btn1Link: "tel:" + getVal('contact_phone1').replace(/\s+/g, ''),
    btn2Text: getVal('cta_btn2_text'),
    btn2Link: "quote.html"
  };

  // Articles
  currentData.articles = {
    title: getVal('article_title'),
    category: getVal('article_category'),
    author: getVal('article_author'),
    date: getVal('article_date'),
    excerpt: getVal('article_excerpt')
  };

  // About Page
  currentData.aboutPage = {
    mission: getVal('aboutpage_mission'),
    vision: getVal('aboutpage_vision'),
    labTensile: getVal('lab_tensile'),
    labSalt: getVal('lab_salt'),
    labHardness: getVal('lab_hardness')
  };

  // Footer
  currentData.footer = {
    about: getVal('footer_about'),
    copyright: getVal('footer_copyright')
  };
}

function saveAllData() {
  collectFormData();
  try {
    localStorage.setItem(KFS_STORAGE_KEY, JSON.stringify(currentData));
    markSaved();
  } catch (err) {
    console.error('Error saving data to localStorage:', err);
    showToast('Failed to save data. Browser storage might be restricted.', 'error');
  }
}

// Inquiries Inbox Viewer
function loadInquiries() {
  const tbody = document.getElementById('inquiriesTableBody');
  const badge = document.getElementById('inquiryBadge');
  const countAll = document.getElementById('countAll');
  const countQuotes = document.getElementById('countQuotes');
  const countContacts = document.getElementById('countContacts');

  if (!tbody) return;

  let quotes = [];
  let messages = [];

  try {
    quotes = JSON.parse(localStorage.getItem(KFS_QUOTES_KEY) || '[]');
    messages = JSON.parse(localStorage.getItem(KFS_MESSAGES_KEY) || '[]');
  } catch (e) {
    quotes = [];
    messages = [];
  }

  const allItems = [
    ...quotes.map(q => ({ ...q, itemType: 'quote' })),
    ...messages.map(m => ({ ...m, itemType: 'contact' }))
  ].sort((a, b) => (b.timestamp || b.id || '').localeCompare(a.timestamp || a.id || ''));

  if (badge) badge.textContent = allItems.length;
  if (countAll) countAll.textContent = allItems.length;
  if (countQuotes) countQuotes.textContent = quotes.length;
  if (countContacts) countContacts.textContent = messages.length;

  if (allItems.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-table-msg">No inquiries received yet. When visitors submit quotation requests or contact forms, they will show up here.</td></tr>`;
    return;
  }

  tbody.innerHTML = '';
  allItems.forEach((item, idx) => {
    const isQuote = item.itemType === 'quote';
    const tr = document.createElement('tr');
    tr.dataset.type = item.itemType;
    tr.innerHTML = `
      <td><strong>${item.date || new Date().toLocaleDateString()}</strong></td>
      <td><span class="badge-tag ${isQuote ? 'badge-quote' : 'badge-contact'}">${isQuote ? 'Quotation' : 'Contact'}</span></td>
      <td><strong>${escapeHtml(item.name || 'Anonymous')}</strong></td>
      <td>
        <div>📞 <a href="tel:${escapeHtml(item.phone || '')}">${escapeHtml(item.phone || 'N/A')}</a></div>
        ${item.email ? `<div>✉️ <a href="mailto:${escapeHtml(item.email)}">${escapeHtml(item.email)}</a></div>` : ''}
      </td>
      <td>
        ${isQuote ? `<div><strong>Fence:</strong> ${escapeHtml(item.fenceType || 'Not specified')}</div><div><strong>Perimeter:</strong> ${escapeHtml(item.perimeter || 'N/A')} ft</div>` : `<div>${escapeHtml(item.message || 'No message provided')}</div>`}
      </td>
      <td><span class="badge-tag" style="background:#dcfce7;color:#15803d;">New</span></td>
      <td>
        <button type="button" class="btn-remove-item" onclick="deleteInquiry('${item.itemType}', '${item.id || idx}')">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Filter chips
  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.onclick = () => {
      document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      const filter = chip.getAttribute('data-filter');
      document.querySelectorAll('#inquiriesTableBody tr').forEach(row => {
        if (filter === 'all' || row.dataset.type === filter) {
          row.style.display = '';
        } else {
          row.style.display = 'none';
        }
      });
    };
  });

  // Clear inquiries
  const clearBtn = document.getElementById('btnClearInquiries');
  if (clearBtn) {
    clearBtn.onclick = () => {
      if (confirm('Are you sure you want to clear all inquiries? This cannot be undone.')) {
        localStorage.removeItem(KFS_QUOTES_KEY);
        localStorage.removeItem(KFS_MESSAGES_KEY);
        loadInquiries();
        showToast('All customer inquiries cleared.', 'success');
      }
    };
  }

  // Export CSV
  const exportCsvBtn = document.getElementById('btnExportInquiries');
  if (exportCsvBtn) {
    exportCsvBtn.onclick = () => {
      if (allItems.length === 0) {
        showToast('No inquiries to export.', 'error');
        return;
      }
      let csv = 'Type,Name,Phone,Email,Details,Date\n';
      allItems.forEach(i => {
        const details = (i.itemType === 'quote' ? `Fence: ${i.fenceType || ''} Perimeter: ${i.perimeter || ''}` : (i.message || '')).replace(/"/g, '""');
        csv += `"${i.itemType}","${i.name || ''}","${i.phone || ''}","${i.email || ''}","${details}","${i.date || ''}"\n`;
      });
      downloadFile(csv, `kfs_inquiries_${Date.now()}.csv`, 'text/csv');
      showToast('Inquiries exported as CSV.', 'success');
    };
  }
}

window.deleteInquiry = (type, id) => {
  if (!confirm('Delete this inquiry?')) return;
  const key = type === 'quote' ? KFS_QUOTES_KEY : KFS_MESSAGES_KEY;
  try {
    let items = JSON.parse(localStorage.getItem(key) || '[]');
    items = items.filter(i => (i.id || '') !== id);
    localStorage.setItem(key, JSON.stringify(items));
    loadInquiries();
    showToast('Inquiry removed.', 'success');
  } catch (err) {
    console.error(err);
  }
};

// Backup Handlers (Export / Import / Reset)
function setupBackupHandlers() {
  const exportBtn = document.getElementById('btnExportJSON');
  if (exportBtn) {
    exportBtn.onclick = () => {
      collectFormData();
      const jsonStr = JSON.stringify(currentData, null, 2);
      downloadFile(jsonStr, `kfs_website_backup_${Date.now()}.json`, 'application/json');
      showToast('Website configuration downloaded successfully.', 'success');
    };
  }

  const triggerImportBtn = document.getElementById('btnTriggerImport');
  const importInput = document.getElementById('importFileInput');
  if (triggerImportBtn && importInput) {
    triggerImportBtn.onclick = () => importInput.click();
    importInput.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);
          if (parsed && (parsed.contact || parsed.hero)) {
            currentData = deepMerge(KFS_DEFAULT_DATA, parsed);
            localStorage.setItem(KFS_STORAGE_KEY, JSON.stringify(currentData));
            populateForms();
            renderDynamicLists();
            markSaved();
            showToast('✓ Backup imported successfully! Website updated.', 'success');
          } else {
            showToast('Invalid backup file structure.', 'error');
          }
        } catch (err) {
          showToast('Failed to parse JSON file.', 'error');
        }
      };
      reader.readAsText(file);
    };
  }

  const resetBtn = document.getElementById('btnResetDefaults');
  if (resetBtn) {
    resetBtn.onclick = () => {
      if (confirm('WARNING: Are you sure you want to reset all edits to factory defaults? All custom changes will be erased.')) {
        localStorage.removeItem(KFS_STORAGE_KEY);
        currentData = JSON.parse(JSON.stringify(KFS_DEFAULT_DATA));
        populateForms();
        renderDynamicLists();
        markSaved();
        showToast('Website restored to original factory defaults.', 'success');
      }
    };
  }
}

// Download utility
function downloadFile(content, fileName, contentType) {
  const a = document.createElement('a');
  const file = new Blob([content], { type: contentType });
  a.href = URL.createObjectURL(file);
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(a.href);
}

// Toast notification helper
function showToast(message, type = 'info') {
  const container = document.getElementById('adminToastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `admin-toast ${type}`;
  toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.25s ease';
    setTimeout(() => toast.remove(), 250);
  }, 3000);
}

// Escape HTML helper
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
