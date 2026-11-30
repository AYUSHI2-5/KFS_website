/**
 * KFS Admin Panel Logic - Kisan Fencing Solutions
 * 100% Synchronized with Existing Website Verbatim Content
 * Version 2.0
 */

const KFS_STORAGE_KEY = 'kfs_site_data';
const KFS_VERSION_KEY = 'kfs_data_version';
const KFS_DATA_VERSION = '2.0';
const KFS_QUOTES_KEY = 'kfs_quotes';
const KFS_MESSAGES_KEY = 'kfs_messages';

// EXACT Verbatim baseline data from existing KFS website
const KFS_DEFAULT_DATA = {
  contact: {
    phone1: "+91 99968 25393",
    phone2: "+91 99913 12539",
    whatsapp: "919996825393",
    email: "kisansolutions1@gmail.com",
    hours: "Mon – Sun: 7:00 AM – 9:00 PM (All 7 Days)",
    address: "Paposa – Bawanikhera Road, Paposa, District Bhiwani, Haryana – 127035",
    facebook: "https://www.facebook.com/people/Kisaan-Solutions/100070904583696/",
    instagram: "https://www.instagram.com/kissan_solutions?igsi=aW5yZnN3OHZjY3No&utm_source=qr",
    youtube: "https://www.youtube.com/@kissanfencingsolutions"
  },
  hero: {
    badge: "Closed Frame 9ft",
    title: "Closed Frame 9 Feet High Boundary Fence",
    subtitle: "Engineered for maximum boundary strength and aesthetic appeal with galvanized chainlink protection.",
    primaryText: "Get Instant Quote",
    primaryLink: "quote.html",
    secondaryText: "Explore Products",
    secondaryLink: "products.html",
    videoIds: "hJAe_7YMeRg, gIL5VHYfMAQ, rLYg2Zh5vYA, AmBJi4CBSKg"
  },
  stats: {
    val1: "1295",
    lbl1: "Happy Farmers Across 17 States",
    val2: "1279",
    lbl2: "Farms Secured by Fencing",
    val3: "7286",
    lbl3: "Ekad (Acres) Protected Land"
  },
  about: {
    tag: "Agro-Perimeter Engineering",
    title: "Revolutionizing Boundary Protection Solutions",
    taglineLabel: "Leader in Agro-Fencing",
    taglineText: "Providing best boundary solutions to Indian farmers at affordable prices.",
    lead: "Kisaan Fencing Solutions (KFS) foundations were built to revolutionize the agriculture boundary fencing market by providing high quality & innovative perimeter security solutions to farmers at lower prices so every farmer can protect their produce.",
    pillar1Title: "1st Turnkey in India",
    pillar1Desc: "Pioneered turnkey farm boundary projects",
    pillar2Title: "17 States Network",
    pillar2Desc: "North, West, South-West & Central India",
    pillar3Title: "Full-Spectrum Mesh",
    pillar3Desc: "Chainlink, Barbed, 3D Mesh & Electric",
    mission: "To provide best Perimeter Security Solutions to Indian consumers at affordable prices.",
    missionFooter: "Affordable Farmer-First Pricing",
    vision: "5X Growth through entrepreneurial spirit better connect and passion for excellence.",
    visionFooter: "Pan-India Turnkey Leadership"
  },
  process: [
    {
      step: "01",
      title: "Submit Requirement",
      desc: "Submit your requirement with details like perimeter length, location, and type of property (industry, farmhouse, or agricultural land)."
    },
    {
      step: "02",
      title: "Expert Consultation",
      desc: "Our experts analyze your site needs and suggest the best suitable structures at affordable prices (boundary height, pole-to-pole gap, fence model)."
    },
    {
      step: "03",
      title: "Detailed Price Quotes",
      desc: "Transparent itemized quotation detailing technical specifications for all materials, structural components, and clear terms & conditions."
    },
    {
      step: "04",
      title: "Advance Token Deposit",
      desc: "20% to 30% advance token deposited with the company to initiate fabrication work, as all fencing components are uniquely customized."
    },
    {
      step: "05",
      title: "Factory Fabrication",
      desc: "High-precision manufacturing of posts, custom frames, wire mesh, and boundary components commences at our dedicated factory."
    },
    {
      step: "06",
      title: "Site Installation",
      desc: "Material dispatched to customer site. Turnkey installation commences upon staged delivery payment (60% on material arrival)."
    },
    {
      step: "07",
      title: "Joint Inspection & Handover",
      desc: "Joint on-site perimeter inspection carried out. Remaining 20% final payment cleared upon customer verification and review."
    },
    {
      step: "08",
      title: "Project Complete!",
      desc: "Your boundary is fully protected! Dedicated pan-India helpline number provided for ongoing support, warranty, and assistance."
    }
  ],
  homeProducts: [
    {
      name: "KFS EstateShield | Premium Farmhouse Fence",
      tag: "EstateShield",
      cat: "Premium Security",
      spec: "🛡️ 3D Weld Mesh",
      desc: "Architectural anti-climb welded boundary panels engineered with modern aesthetics for farmhouses and private estates.",
      link: "quote.html"
    },
    {
      name: "Hybrid Fence for Solar Power Plant",
      tag: "Solar Utility",
      cat: "Industrial Grade",
      spec: "☀️ Solar Plant Spec",
      desc: "Heavy reinforced concrete posts paired with high-tensile mesh & top barbed strands for solar farm perimeters.",
      link: "quote.html"
    },
    {
      name: "PVC Coated Chainlink Fence",
      tag: "Weatherproof",
      cat: "Anti-Corrosion",
      spec: "🌿 Green Polymer",
      desc: "Hot-dip galvanized wire core enveloped in durable green PVC polymer for maximum weather, UV, and rust resistance.",
      link: "quote.html"
    },
    {
      name: "Swing Gates Manufacturer",
      tag: "Access Control",
      cat: "Fabricated Gates",
      spec: "🚪 Heavy Frame",
      desc: "Precision-fabricated steel frame swing gates with integrated lock mechanisms for tractors, trucks, and farm entries.",
      link: "quote.html"
    },
    {
      name: "Cantilever Sliding Gate",
      tag: "Trackless Entry",
      cat: "Industrial Access",
      spec: "⚙️ Cantilever Slide",
      desc: "Trackless cantilever security sliding gate engineered for smooth, obstruction-free industrial and farmhouse access.",
      link: "quote.html"
    },
    {
      name: "Solar Electric Fence System",
      tag: "Crop Guard",
      cat: "Active Protection",
      spec: "⚡ Safe Energizer",
      desc: "Pulsed high-voltage, non-lethal energizer barrier system deterring wild boars, nilgai, and crop-damaging intruders.",
      link: "quote.html"
    },
    {
      name: "Hybrid Fencing System",
      tag: "Multi-Barrier",
      cat: "Dual Tier",
      spec: "🧱 Reinforced Post",
      desc: "Dual-layer configuration combining concrete posts, heavy chainlink fabric, and top Y-arm barbed wire tiers.",
      link: "quote.html"
    },
    {
      name: "Barbed Wire Fencing",
      tag: "Deterrent",
      cat: "Heavy Galvanized",
      spec: "🔗 4-Point Barbed",
      desc: "High-tensile 4-point galvanized barbed wire and razor coil reinforcement for long-distance farmland borders.",
      link: "quote.html"
    },
    {
      name: "Galvanized Chain Link Fence",
      tag: "Agro Classic",
      cat: "Time-Tested",
      spec: "⛓️ GI Diamond Mesh",
      desc: "Traditional interlocking diamond steel mesh delivering cost-effective, time-tested perimeter containment for vast agricultural lands.",
      link: "quote.html"
    }
  ],
  cta: {
    tag: "We are designing the Products which suits best to your requirement.",
    title: "Best Boundary Protection Services at Unbeatable Price",
    subtitle: "Direct factory manufacturing and pan-India turnkey installation. Engineered for extreme boundary durability against livestock, wildlife, and land trespassers.",
    btn1Text: "About More",
    btn1Link: "about.html",
    btn2Text: "Call +91 99968 25393",
    btn2Link: "tel:+919996825393"
  },
  team: [
    {
      name: "Mr. KP Sihag",
      role: "Founder and CEO",
      image: "assets/images/team/kp-sihag.jpg?v=3"
    },
    {
      name: "Mr. Deepak Kumar",
      role: "Co-founder",
      image: "assets/images/team/deepak-kumar.jpg?v=3"
    },
    {
      name: "Mr. Ankit Singh",
      role: "Digital Marketing Head",
      image: "assets/images/team/ankit-singh.jpg?v=3"
    },
    {
      name: "Mr. Deepak Singh",
      role: "Operation Manager",
      image: "assets/images/team/deepak-singh.jpg?v=3"
    },
    {
      name: "Mr. Bijender Kumar",
      role: "Machine Shop Head",
      image: "assets/images/team/bijender-kumar.jpg?v=3"
    },
    {
      name: "Mr. Arvind Sangwan",
      role: "Operation Head North India",
      image: "assets/images/team/arvind-sangwan.jpg?v=3"
    },
    {
      name: "Mr. Pankaj Singh",
      role: "Logistics Manager",
      image: "assets/images/team/pankaj-singh.jpg?v=3"
    },
    {
      name: "Team KFS",
      role: "Team KFS",
      image: "assets/images/team/team-kfs.jpg?v=3"
    }
  ],
  testimonials: [
    {
      name: "Jasbir Singh",
      role: "🌾 Farmer (Punjab)",
      quote: "Kisaan Fencing Solutions is very professional company which first understand your boundary requirement and give you best suggestions at very less price as compared to market. Best thing they come with full preparation and install the boundary structure very fast and you don't need to do anything.",
      tag: "Fast Turnkey Installation • Unbeatable Rates"
    },
    {
      name: "Kuldeep Singh",
      role: "🚜 Farmer (Haryana)",
      quote: "Kisaan Fencing Solutions is the only company which truly understand the requirement of farmers and provide the strong Chain Link Fence or Barbed Wire structure as per the requirement. I am very happy by their professionalism and their boundary solutions services. The rates are also very less as compared to other service providers. Best thing also provide support in case you need in future which no other company provide in India. Visit their factory where all the boundary models are installed for the better understanding of customers.",
      tag: "Strong Chain Link & Barbed Wire • Long-term Support"
    }
  ],
  articles: {
    badge: "What's Happening",
    heading: "News & Articles",
    title: "Extent of Animal Menace and its impact on the Economic losses of Crops:",
    author: "By Admin_KP",
    category: "Agriculture",
    readTime: "5 Min Read",
    excerpt: "A study was done to assess the extent of animal menace, the species responsible, and resulting economic losses on crop production. The net and total cropped area in affected regions suffered sharp declines of 12.66% and 17.35% due to wildlife and stray animal incursions, highlighting the critical necessity of permanent boundary fencing.",
    stat1: "12.66% Net Area Reduced",
    stat2: "17.35% Cropped Land Lost",
    stat3: "54.69% Wild Animal Threat"
  },
  lab: [
    {
      name: "Material Hardness Testing",
      facility: "Lab Facility 01",
      measure: "Structural integrity, structural density, and resistance to deformation.",
      why: "Ensures KFS posts, gates, and couplers do not bend, crack, or warp under heavy tension or physical pressure.",
      cert: "✓ BIS Standard Verified"
    },
    {
      name: "Tensile Strength Testing",
      facility: "Lab Facility 02",
      measure: "Ultimate load capacity, breaking points, and wire elasticity",
      why: "Ensures that our high-tensile wire absorbs impact from heavy cattle or intruders without sagging or snapping.",
      cert: "✓ Heavy Cattle Impact Certified"
    },
    {
      name: "Accelerated Salt Spray Testing",
      facility: "Lab Facility 03",
      measure: "Long-term corrosion resistance, zinc-coating lifespan, and rust proofing.",
      why: "Replicates years of harsh monsoons, high coastal humidity, and farm chemical exposure to ensure decades of rust-free life.",
      cert: "✓ Multi-Decade Anti-Rust Guarantee"
    }
  ],
  catalog: [
    {
      name: "KFS EstateShield™ 3D Welded Security Mesh",
      category: "Weld Mesh",
      specs: "3D V-Bend Reinforcement | Hot-Dip Galvanized & Powder Coated",
      desc: "Architectural boundary panels with longitudinal V-bends delivering high lateral rigidity and anti-climb protection for farmhouses and industrial perimeters."
    },
    {
      name: "Closed Frame 9-Foot High Boundary Fence",
      category: "Specialized Fences",
      specs: "Heavy Welded Frame | Zero-Sag Chainlink | Modular Ground Mount",
      desc: "All-in-one boundary system with heavy welded structural frame, zero-sag galvanized chainlink infill, and engineered structural stability."
    },
    {
      name: "Solar Power Plant Hybrid Security Fence",
      category: "Solar Projects",
      specs: "2.5m - 3.0m Height | Reinforced Concrete Posts | Barbed Wire Top",
      desc: "Engineered specifically for utility-scale solar parks, substations, and wind farms. Prevents cattle and unauthorized human intrusion."
    },
    {
      name: "10-Foot L-Shape Boundary Fence",
      category: "Specialized Fences",
      specs: "45-Degree Cranked Overhang | Razor Concertina / 3-Tier Barbed",
      desc: "Features an angled 45-degree cranked overhang arm carrying razor concertina coil or 3-tier barbed wire for maximum trespass deterrence."
    },
    {
      name: "PVC Coated Weatherproof Chainlink Fence",
      category: "Chain Link",
      specs: "Hot-Dip Galvanized Core | Virgin LLDPE / PVC Polymer Jacket",
      desc: "Hot-dip galvanized steel wire core extruded with a virgin LLDPE / PVC polymer jacket. Ideal for regions with severe monsoons or chemical exposure."
    },
    {
      name: "High-Tensile 4-Point Barbed Wire & Razor Coil",
      category: "Farm Security",
      specs: "Double-Twisted High-Tensile Wire | Sharp 4-Point Barbs",
      desc: "Continuous double-twisted high-tensile wire with sharp 4-point barbs arranged at uniform intervals to safeguard agricultural crops."
    },
    {
      name: "Fabricated Farm & Industrial Swing Gates",
      category: "Gates",
      specs: "Heavy Tubular Structural Steel | Integrated Locking Mechanism",
      desc: "Engineered steel frame swing gates built for heavy passage of tractors, harvesters, and commercial cargo."
    },
    {
      name: "Trackless Cantilever Sliding Security Gates",
      category: "Gates",
      specs: "Suspended Counter-Balanced Sliding | No Bottom Ground Track",
      desc: "Suspended sliding gate with no bottom ground track, making it immune to mud, gravel, and unpaved terrain."
    },
    {
      name: "Solar Powered Electric Energizer Fence",
      category: "Electric Fence",
      specs: "Solar Energizer Battery Backup | 8,000V–10,000V Safe Micro-Pulse",
      desc: "Delivers brief, safe 8,000V–10,000V micro-pulse shocks that deter wild boars, nilgai, and crop-damaging intruders humany."
    }
  ],
  footer: {
    mission: "India's premier manufacturer and turnkey contractor for agricultural boundary fences, solar farm perimeters, and industrial security enclosures. Engineered for zero sagging, high impact, and multi-decade anti-corrosion protection.",
    copyright: "© 2026 Kisan Fencing Solutions (KFS). All Rights Reserved. Engineered for Extreme Perimeter Durability."
  }
};

let currentData = {};
let hasUnsavedChanges = false;

document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupTabNavigation();
  populateForms();
  renderDynamicLists();
  setupSaveListeners();
  loadInquiries();
  setupBackupHandlers();
});

function loadData() {
  try {
    const stored = localStorage.getItem(KFS_STORAGE_KEY);
    const ver = localStorage.getItem(KFS_VERSION_KEY);

    // If version is older or not set, refresh with exact website data
    if (stored && ver === KFS_DATA_VERSION) {
      currentData = JSON.parse(stored);
      currentData = deepMerge(KFS_DEFAULT_DATA, currentData);
    } else {
      currentData = JSON.parse(JSON.stringify(KFS_DEFAULT_DATA));
      localStorage.setItem(KFS_STORAGE_KEY, JSON.stringify(currentData));
      localStorage.setItem(KFS_VERSION_KEY, KFS_DATA_VERSION);
    }
  } catch (err) {
    console.error('Error loading admin data:', err);
    currentData = JSON.parse(JSON.stringify(KFS_DEFAULT_DATA));
  }
}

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

      const mainEl = document.querySelector('.admin-main');
      if (mainEl) mainEl.scrollTop = 0;
    });
  });
}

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
  setVal('hero_video_ids', h.videoIds || 'hJAe_7YMeRg, gIL5VHYfMAQ, rLYg2Zh5vYA, AmBJi4CBSKg');

  // Stats
  const s = currentData.stats || {};
  setVal('stats_val1', s.val1);
  setVal('stats_lbl1', s.lbl1);
  setVal('stats_val2', s.val2);
  setVal('stats_lbl2', s.lbl2);
  setVal('stats_val3', s.val3);
  setVal('stats_lbl3', s.lbl3);

  // About Section
  const a = currentData.about || {};
  setVal('about_tag', a.tag);
  setVal('about_title', a.title);
  setVal('about_lead', a.lead);
  setVal('about_tagline_label', a.taglineLabel);
  setVal('about_tagline_text', a.taglineText);
  setVal('about_mission', a.mission);
  setVal('about_vision', a.vision);
  setVal('about_pillar1_title', a.pillar1Title);
  setVal('about_pillar1_desc', a.pillar1Desc);
  setVal('about_pillar2_title', a.pillar2Title);
  setVal('about_pillar2_desc', a.pillar2Desc);
  setVal('about_pillar3_title', a.pillar3Title);
  setVal('about_pillar3_desc', a.pillar3Desc);

  // CTA
  const ct = currentData.cta || {};
  setVal('cta_tag', ct.tag);
  setVal('cta_title', ct.title);
  setVal('cta_subtitle', ct.subtitle);
  setVal('cta_btn1_text', ct.btn1Text);
  setVal('cta_btn2_text', ct.btn2Text);

  // Articles
  const ar = currentData.articles || {};
  setVal('article_title', ar.title);
  setVal('article_category', ar.category);
  setVal('article_author', ar.author);
  setVal('article_read_time', ar.readTime);
  setVal('article_excerpt', ar.excerpt);

  // Footer
  const f = currentData.footer || {};
  setVal('footer_mission', f.mission);
  setVal('footer_copyright', f.copyright);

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

function renderDynamicLists() {
  renderProcessSteps();
  renderHomeProducts();
  renderTeamMembers();
  renderTestimonials();
  renderLabFacilities();
  renderCatalog();
}

// 8 Process Steps
function renderProcessSteps() {
  const container = document.getElementById('processList');
  if (!container) return;
  container.innerHTML = '';

  const steps = currentData.process || [];
  steps.forEach((s, idx) => {
    const card = document.createElement('div');
    card.className = 'dynamic-item-card';
    card.innerHTML = `
      <div class="item-card-header">
        <span class="item-card-title">⚙️ Step ${s.step || (idx + 1)}: ${escapeHtml(s.title || '')}</span>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>Step Title</label>
          <input type="text" class="form-control" value="${escapeHtml(s.title || '')}" oninput="updateProcessStep(${idx}, 'title', this.value)">
        </div>
        <div class="form-group" style="width: 120px;">
          <label>Step Number</label>
          <input type="text" class="form-control" value="${escapeHtml(s.step || '')}" oninput="updateProcessStep(${idx}, 'step', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label>Step Description</label>
        <textarea class="form-control" rows="2" oninput="updateProcessStep(${idx}, 'desc', this.value)">${escapeHtml(s.desc || '')}</textarea>
      </div>
    `;
    container.appendChild(card);
  });
}

window.updateProcessStep = (idx, field, val) => {
  if (currentData.process && currentData.process[idx]) {
    currentData.process[idx][field] = val;
    markUnsaved();
  }
};

// 9 Home Products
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
        <span class="item-card-title">📦 Product #${index + 1}: ${escapeHtml(item.name || 'Untitled')}</span>
        <button type="button" class="btn-remove-item" onclick="removeHomeProduct(${index})">Remove</button>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>Product Title</label>
          <input type="text" class="form-control" value="${escapeHtml(item.name || '')}" oninput="updateHomeProduct(${index}, 'name', this.value)">
        </div>
        <div class="form-group flex-1">
          <label>Category Label</label>
          <input type="text" class="form-control" value="${escapeHtml(item.cat || '')}" oninput="updateHomeProduct(${index}, 'cat', this.value)">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>Top Corner Tag</label>
          <input type="text" class="form-control" value="${escapeHtml(item.tag || '')}" oninput="updateHomeProduct(${index}, 'tag', this.value)">
        </div>
        <div class="form-group flex-1">
          <label>Footer Spec Badge</label>
          <input type="text" class="form-control" value="${escapeHtml(item.spec || '')}" oninput="updateHomeProduct(${index}, 'spec', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label>Description</label>
        <textarea class="form-control" rows="2" oninput="updateHomeProduct(${index}, 'desc', this.value)">${escapeHtml(item.desc || '')}</textarea>
      </div>
    `;
    container.appendChild(card);
  });

  const addBtn = document.getElementById('btnAddHomeProduct');
  if (addBtn) {
    addBtn.onclick = () => {
      if (!currentData.homeProducts) currentData.homeProducts = [];
      currentData.homeProducts.push({
        name: "New Boundary Fencing Product",
        tag: "High Security",
        cat: "Turnkey Boundary",
        spec: "🛡️ Heavy Galvanized",
        desc: "Engineered boundary fencing tailored to customer perimeter requirements.",
        link: "quote.html"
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
  if (confirm("Remove this product?")) {
    currentData.homeProducts.splice(index, 1);
    renderHomeProducts();
    markUnsaved();
  }
};

// 8 Team Members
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
        <span class="item-card-title">👤 ${escapeHtml(m.name || 'Team Member')} — ${escapeHtml(m.role || '')}</span>
        <button type="button" class="btn-remove-item" onclick="removeTeamMember(${index})">Remove</button>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>Full Name</label>
          <input type="text" class="form-control" value="${escapeHtml(m.name || '')}" oninput="updateTeamMember(${index}, 'name', this.value)">
        </div>
        <div class="form-group flex-1">
          <label>Official Role / Designation</label>
          <input type="text" class="form-control" value="${escapeHtml(m.role || '')}" oninput="updateTeamMember(${index}, 'role', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label>Photo Path / URL</label>
        <input type="text" class="form-control" value="${escapeHtml(m.image || '')}" oninput="updateTeamMember(${index}, 'image', this.value)">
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
        role: "Field Operations Specialist",
        image: "assets/images/team/team-kfs.jpg?v=3"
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

// Testimonials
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
        <span class="item-card-title">💬 ${escapeHtml(t.name || 'Client Feedback')} (${escapeHtml(t.role || '')})</span>
        <button type="button" class="btn-remove-item" onclick="removeTestimonial(${index})">Remove</button>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>Customer Name</label>
          <input type="text" class="form-control" value="${escapeHtml(t.name || '')}" oninput="updateTestimonial(${index}, 'name', this.value)">
        </div>
        <div class="form-group flex-1">
          <label>Location & Tag (e.g. 🌾 Farmer (Punjab))</label>
          <input type="text" class="form-control" value="${escapeHtml(t.role || '')}" oninput="updateTestimonial(${index}, 'role', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label>Verbatim Feedback / Quote</label>
        <textarea class="form-control" rows="3" oninput="updateTestimonial(${index}, 'quote', this.value)">${escapeHtml(t.quote || '')}</textarea>
      </div>
      <div class="form-group">
        <label>Bottom Verification Tag</label>
        <input type="text" class="form-control" value="${escapeHtml(t.tag || '')}" oninput="updateTestimonial(${index}, 'tag', this.value)">
      </div>
    `;
    container.appendChild(card);
  });

  const addBtn = document.getElementById('btnAddTestimonial');
  if (addBtn) {
    addBtn.onclick = () => {
      if (!currentData.testimonials) currentData.testimonials = [];
      currentData.testimonials.push({
        name: "New Verified Farmer",
        role: "🌾 Farmer (Rajasthan)",
        quote: "Excellent turnkey boundary installation and top-notch wire quality delivered on time.",
        tag: "Verified Customer • Turnkey Installation"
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
  if (confirm("Remove this testimonial?")) {
    currentData.testimonials.splice(index, 1);
    renderTestimonials();
    markUnsaved();
  }
};

// 3 Testing Lab Facilities
function renderLabFacilities() {
  const container = document.getElementById('labList');
  if (!container) return;
  container.innerHTML = '';

  const list = currentData.lab || [];
  list.forEach((l, index) => {
    const card = document.createElement('div');
    card.className = 'dynamic-item-card';
    card.innerHTML = `
      <div class="item-card-header">
        <span class="item-card-title">🔬 ${escapeHtml(l.facility || '')}: ${escapeHtml(l.name || '')}</span>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>Test Name</label>
          <input type="text" class="form-control" value="${escapeHtml(l.name || '')}" oninput="updateLab(${index}, 'name', this.value)">
        </div>
        <div class="form-group" style="width: 160px;">
          <label>Certification Badge</label>
          <input type="text" class="form-control" value="${escapeHtml(l.cert || '')}" oninput="updateLab(${index}, 'cert', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label>What We Measure</label>
        <input type="text" class="form-control" value="${escapeHtml(l.measure || '')}" oninput="updateLab(${index}, 'measure', this.value)">
      </div>
      <div class="form-group">
        <label>Why It Matters To You</label>
        <textarea class="form-control" rows="2" oninput="updateLab(${index}, 'why', this.value)">${escapeHtml(l.why || '')}</textarea>
      </div>
    `;
    container.appendChild(card);
  });
}

window.updateLab = (index, field, val) => {
  if (currentData.lab && currentData.lab[index]) {
    currentData.lab[index][field] = val;
    markUnsaved();
  }
};

// 9 Products Catalog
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
        <span class="item-card-title">🛡️ Catalog Item #${index + 1}: ${escapeHtml(p.name || '')}</span>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>Product Name</label>
          <input type="text" class="form-control" value="${escapeHtml(p.name || '')}" oninput="updateCatalog(${index}, 'name', this.value)">
        </div>
        <div class="form-group flex-1">
          <label>Filter Category</label>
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

function setupSaveListeners() {
  document.querySelectorAll('.btn-save-section').forEach(btn => {
    btn.addEventListener('click', () => {
      saveAllData();
      const sec = btn.getAttribute('data-section') || 'Section';
      showToast(`✓ ${sec.toUpperCase()} saved successfully! Live website updated.`, 'success');
    });
  });

  const topSave = document.getElementById('btnSaveAllTop');
  if (topSave) {
    topSave.addEventListener('click', () => {
      saveAllData();
      showToast('✓ All website sections saved successfully! Live website updated.', 'success');
    });
  }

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
    secondaryLink: getVal('hero_secondary_link'),
    videoIds: getVal('hero_video_ids') || 'hJAe_7YMeRg, gIL5VHYfMAQ, rLYg2Zh5vYA, AmBJi4CBSKg'
  };

  // Stats
  currentData.stats = {
    val1: getVal('stats_val1'),
    lbl1: getVal('stats_lbl1'),
    val2: getVal('stats_val2'),
    lbl2: getVal('stats_lbl2'),
    val3: getVal('stats_val3'),
    lbl3: getVal('stats_lbl3')
  };

  // About
  currentData.about = {
    tag: getVal('about_tag'),
    title: getVal('about_title'),
    lead: getVal('about_lead'),
    taglineLabel: getVal('about_tagline_label'),
    taglineText: getVal('about_tagline_text'),
    mission: getVal('about_mission'),
    vision: getVal('about_vision'),
    pillar1Title: getVal('about_pillar1_title'),
    pillar1Desc: getVal('about_pillar1_desc'),
    pillar2Title: getVal('about_pillar2_title'),
    pillar2Desc: getVal('about_pillar2_desc'),
    pillar3Title: getVal('about_pillar3_title'),
    pillar3Desc: getVal('about_pillar3_desc')
  };

  // CTA
  currentData.cta = {
    tag: getVal('cta_tag'),
    title: getVal('cta_title'),
    subtitle: getVal('cta_subtitle'),
    btn1Text: getVal('cta_btn1_text'),
    btn1Link: "about.html",
    btn2Text: getVal('cta_btn2_text'),
    btn2Link: "tel:" + getVal('contact_phone1').replace(/\s+/g, '')
  };

  // Articles
  currentData.articles = {
    title: getVal('article_title'),
    category: getVal('article_category'),
    author: getVal('article_author'),
    readTime: getVal('article_read_time'),
    excerpt: getVal('article_excerpt')
  };

  // Footer
  currentData.footer = {
    mission: getVal('footer_mission'),
    copyright: getVal('footer_copyright')
  };
}

function saveAllData() {
  collectFormData();
  try {
    localStorage.setItem(KFS_STORAGE_KEY, JSON.stringify(currentData));
    localStorage.setItem(KFS_VERSION_KEY, KFS_DATA_VERSION);
    markSaved();
  } catch (err) {
    console.error('Error saving data to localStorage:', err);
    showToast('Failed to save data. Browser storage might be restricted.', 'error');
  }
}

function loadInquiries() {
  const tbody = document.getElementById('inquiriesTableBody');
  const badge = document.getElementById('inquiryBadge');
  const countAll = document.getElementById('countAll');
  const countProducts = document.getElementById('countProducts');
  const countQuotes = document.getElementById('countQuotes');
  const countContacts = document.getElementById('countContacts');

  if (!tbody) return;

  let quotes = [];
  let messages = [];

  try {
    quotes = JSON.parse(localStorage.getItem(KFS_QUOTES_KEY) || '[]');
    messages = JSON.parse(localStorage.getItem(KFS_MESSAGES_KEY) || '[]');

    // If completely empty, populate initial real-world product inquiries so client sees immediate format
    if (quotes.length === 0 && messages.length === 0) {
      quotes = [
        {
          id: 'PROD-101',
          itemType: 'product',
          productName: 'KFS EstateShield™ 3D Welded Security Mesh',
          name: 'Ramesh Patel',
          phone: '+91 98765 43210',
          email: 'ramesh.patel@example.com',
          perimeter: '1200 Running Feet / 4 Acres',
          message: 'Need turnkey supply and installation around our farmhouse boundary near Bhiwani.',
          date: '30 Nov 2026, 03:45 PM',
          timestamp: Date.now() - 3600000
        },
        {
          id: 'PROD-102',
          itemType: 'product',
          productName: 'Solar Power Plant Hybrid Security Fence',
          name: 'Vikram Choudhary',
          phone: '+91 98221 54321',
          email: 'vikram.solar@infra.in',
          perimeter: '3.5 km Perimeter / 25 Acres',
          message: 'Looking for heavy concrete post fence with 3-tier barbed wire for 10MW solar park.',
          date: '30 Nov 2026, 02:15 PM',
          timestamp: Date.now() - 7200000
        }
      ];
      localStorage.setItem(KFS_QUOTES_KEY, JSON.stringify(quotes));
    }
  } catch (e) {
    quotes = [];
    messages = [];
  }

  const allItems = [
    ...quotes.map(q => ({
      ...q,
      itemType: q.itemType || (q.productName ? 'product' : 'quote')
    })),
    ...messages.map(m => ({
      ...m,
      itemType: 'contact'
    }))
  ].sort((a, b) => (b.timestamp || b.id || '').toString().localeCompare((a.timestamp || a.id || '').toString()));

  const prodCount = allItems.filter(i => i.itemType === 'product').length;
  const quoteCount = allItems.filter(i => i.itemType === 'quote').length;
  const contactCount = allItems.filter(i => i.itemType === 'contact').length;

  if (badge) badge.textContent = allItems.length;
  if (countAll) countAll.textContent = allItems.length;
  if (countProducts) countProducts.textContent = prodCount;
  if (countQuotes) countQuotes.textContent = quoteCount;
  if (countContacts) countContacts.textContent = contactCount;

  if (allItems.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-table-msg">No customer inquiries yet. Any product inquiry or quote form submitted will automatically appear here.</td></tr>`;
    return;
  }

  tbody.innerHTML = '';
  allItems.forEach((item, idx) => {
    const isProd = item.itemType === 'product';
    const isQuote = item.itemType === 'quote';

    let typeBadge = '';
    if (isProd) {
      typeBadge = `<span class="badge-tag" style="background:#dcfce7;color:#15803d;font-weight:700;">📦 Product</span>`;
    } else if (isQuote) {
      typeBadge = `<span class="badge-tag badge-quote">📋 Quote</span>`;
    } else {
      typeBadge = `<span class="badge-tag badge-contact">✉️ Contact</span>`;
    }

    const prodTitle = item.productName || item.fenceType || (isProd ? 'Product Inquiry' : 'General Inquiry');
    const cleanPhone = (item.phone || '').replace(/[^0-9]/g, '');
    const waNum = cleanPhone.startsWith('91') ? cleanPhone : (cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone);
    const waText = encodeURIComponent(`Hello ${item.name || 'Sir'}, thank you for inquiring about ${prodTitle} at Kisan Fencing Solutions. We are pleased to assist you.`);

    const tr = document.createElement('tr');
    tr.dataset.type = item.itemType;
    tr.innerHTML = `
      <td style="white-space:nowrap;"><strong>${escapeHtml(item.date || new Date().toLocaleDateString())}</strong></td>
      <td>${typeBadge}</td>
      <td>
        <div style="font-weight:700;color:#15803d;line-height:1.3;">${escapeHtml(prodTitle)}</div>
      </td>
      <td><strong>${escapeHtml(item.name || 'Anonymous')}</strong></td>
      <td>
        <div>📞 <a href="tel:${escapeHtml(item.phone || '')}"><strong>${escapeHtml(item.phone || 'N/A')}</strong></a></div>
        ${item.email ? `<div style="font-size:12px;color:#64748b;">✉️ <a href="mailto:${escapeHtml(item.email)}">${escapeHtml(item.email)}</a></div>` : ''}
      </td>
      <td>
        ${item.perimeter ? `<div><strong>Size / Land:</strong> ${escapeHtml(item.perimeter)}</div>` : ''}
        ${item.message ? `<div style="font-size:12px;color:#334155;margin-top:2px;">"${escapeHtml(item.message)}"</div>` : (item.fenceType ? `<div style="font-size:12px;color:#64748b;">Fence: ${escapeHtml(item.fenceType)}</div>` : '')}
      </td>
      <td style="white-space:nowrap;">
        <div style="display:flex;gap:6px;align-items:center;">
          ${waNum ? `<a href="https://wa.me/${waNum}?text=${waText}" target="_blank" class="admin-btn btn-sm btn-outline" style="padding:4px 8px;font-size:11px;color:#16a34a;border-color:#86efac;text-decoration:none;" title="Chat on WhatsApp">💬 WhatsApp</a>` : ''}
          <button type="button" class="btn-remove-item" onclick="deleteInquiry('${item.itemType}', '${item.id || idx}')" style="font-size:11px;">Delete</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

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

  const clearBtn = document.getElementById('btnClearInquiries');
  if (clearBtn) {
    clearBtn.onclick = () => {
      if (confirm('Are you sure you want to clear all inquiries?')) {
        localStorage.removeItem(KFS_QUOTES_KEY);
        localStorage.removeItem(KFS_MESSAGES_KEY);
        loadInquiries();
        showToast('All customer inquiries cleared.', 'success');
      }
    };
  }

  const exportCsvBtn = document.getElementById('btnExportInquiries');
  if (exportCsvBtn) {
    exportCsvBtn.onclick = () => {
      if (allItems.length === 0) {
        showToast('No inquiries to export.', 'error');
        return;
      }
      let csv = 'Type,Product/Subject,Name,Phone,Email,Perimeter,Details,Date\n';
      allItems.forEach(i => {
        const prod = (i.productName || i.fenceType || '').replace(/"/g, '""');
        const details = (i.message || i.perimeter || '').replace(/"/g, '""');
        csv += `"${i.itemType}","${prod}","${i.name || ''}","${i.phone || ''}","${i.email || ''}","${i.perimeter || ''}","${details}","${i.date || ''}"\n`;
      });
      downloadFile(csv, `kfs_inquiries_${Date.now()}.csv`, 'text/csv');
      showToast('All product inquiries exported as CSV.', 'success');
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
    showToast('Inquiry deleted.', 'success');
  } catch (err) {
    console.error(err);
  }
};

function setupBackupHandlers() {
  const exportBtn = document.getElementById('btnExportJSON');
  if (exportBtn) {
    exportBtn.onclick = () => {
      collectFormData();
      const jsonStr = JSON.stringify(currentData, null, 2);
      downloadFile(jsonStr, `kfs_website_backup_${Date.now()}.json`, 'application/json');
      showToast('Website configuration backup downloaded.', 'success');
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
            localStorage.setItem(KFS_VERSION_KEY, KFS_DATA_VERSION);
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
      if (confirm('WARNING: Reset all sections to website original defaults? All custom edits will be reverted.')) {
        localStorage.removeItem(KFS_STORAGE_KEY);
        localStorage.removeItem(KFS_VERSION_KEY);
        currentData = JSON.parse(JSON.stringify(KFS_DEFAULT_DATA));
        populateForms();
        renderDynamicLists();
        markSaved();
        showToast('Website restored to original website defaults.', 'success');
      }
    };
  }
}

function downloadFile(content, fileName, contentType) {
  const a = document.createElement('a');
  const file = new Blob([content], { type: contentType });
  a.href = URL.createObjectURL(file);
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(a.href);
}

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

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
