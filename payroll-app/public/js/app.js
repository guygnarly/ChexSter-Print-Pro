// ═══════════════════════════════════════
//  CheckPrint Pro — Main App Controller
// ═══════════════════════════════════════

// ── Global App State ──
const AppState = {
  user: null,
  settings: {},
  currentPage: 'dashboard',

  async init(user) {
    this.user = user;
    try {
      this.settings = await getSettings();
    } catch(e) {
      console.error("Failed to load settings on startup:", e);
      showToast("Error loading settings: " + e.message, "error");
      this.settings = getDefaultSettings();
    }
  }
};

// ── Navigation ──
const pageRenderers = {
  dashboard: renderDashboard,
  print:     renderPrintPage,
  register:  renderRegisterPage,
  employees: renderEmployeesPage,
  ytd:       renderYTDPage,
  settings:  renderSettingsPage,
  audit:     renderAuditPage,
};

async function navigate(page) {
  // Update nav
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });

  // Show page
  document.querySelectorAll('.page').forEach(el => el.classList.remove('active'));
  const pageEl = document.getElementById(`page-${page}`);
  if (pageEl) pageEl.classList.add('active');

  // Render
  AppState.currentPage = page;
  const renderer = pageRenderers[page];
  if (renderer) {
    try {
      await renderer();
    } catch(e) {
      console.error(`Error rendering page ${page}:`, e);
      pageEl.innerHTML = `<div class="empty-msg"><h3>Error loading page</h3><p>${e.message}</p></div>`;
    }
  }
}

// ── Modal ──
function openModal(html, width = '560px') {
  const backdrop = document.getElementById('modalBackdrop');
  const container = document.getElementById('modalContainer');
  container.innerHTML = html;
  container.style.width = width;
  backdrop.classList.add('open');
  container.classList.add('open');
}

function closeModal() {
  document.getElementById('modalBackdrop').classList.remove('open');
  document.getElementById('modalContainer').classList.remove('open');
}

// ── Toast Notifications ──
function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = {
    success: '✓',
    error:   '✕',
    info:    '●',
  };
  toast.innerHTML = `<span style="font-size:14px">${icons[type]||'●'}</span> ${message}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = 'all 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── Keyboard shortcuts ──
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  // Cmd/Ctrl + P → print current
  if ((e.metaKey || e.ctrlKey) && e.key === 'p' && AppState.currentPage === 'print') {
    e.preventDefault();
    if (typeof printCurrentCheck === 'function') printCurrentCheck();
  }
});
