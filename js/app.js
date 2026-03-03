// ============================================
// SafeGuard Pro — App Logic (with Auth Gate)
// ============================================

// ── SESSION ──
function getSession() {
  const s = sessionStorage.getItem('sg_session');
  return s ? JSON.parse(s) : null;
}
function setSession(user) {
  sessionStorage.setItem('sg_session', JSON.stringify(user));
}
function clearSession() {
  sessionStorage.removeItem('sg_session');
}
function isManager() {
  const s = getSession();
  return s && (s.role === 'Manager' || s.role === 'Owner');
}

// ── INIT ──
document.addEventListener('DOMContentLoaded', async () => {
  await db.ready;
  await db.seed();
  checkAuth();
});

function checkAuth() {
  const user = getSession();
  if (user) {
    showApp(user);
  } else {
    showAuthScreen();
  }
}

// ── AUTH SCREEN ──
function showAuthScreen() {
  document.getElementById('auth-screen').style.display = 'flex';
  document.getElementById('app-shell').style.display = 'none';
  document.getElementById('login-form').style.display = 'block';
  document.getElementById('signup-form').style.display = 'none';
  document.getElementById('auth-error').textContent = '';
  lucide.createIcons();
}

function switchToSignup() {
  document.getElementById('login-form').style.display = 'none';
  document.getElementById('signup-form').style.display = 'block';
  document.getElementById('auth-error').textContent = '';
}
function switchToLogin() {
  document.getElementById('login-form').style.display = 'block';
  document.getElementById('signup-form').style.display = 'none';
  document.getElementById('auth-error').textContent = '';
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('l-email').value.trim();
  const password = document.getElementById('l-password').value;
  const errEl = document.getElementById('auth-error');
  const btn = e.target.querySelector('button[type="submit"]');
  errEl.textContent = '';

  if (!email || !password) { errEl.textContent = 'Please fill in all fields.'; return; }

  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Signing in...';

  try {
    const user = await db.login(email, password);
    setSession(user);
    showApp(user);
  } catch (err) {
    errEl.textContent = err.message;
  }
  btn.disabled = false;
  btn.innerHTML = '<i data-lucide="log-in" style="width:14px;height:14px"></i> Sign In';
  lucide.createIcons();
}

async function handleSignup(e) {
  e.preventDefault();
  const name = document.getElementById('s-name').value.trim();
  const email = document.getElementById('s-email').value.trim();
  const password = document.getElementById('s-password').value;
  const role = document.getElementById('s-role').value;
  const errEl = document.getElementById('auth-error');
  const btn = e.target.querySelector('button[type="submit"]');
  errEl.textContent = '';

  if (!name || !email || !password) { errEl.textContent = 'Please fill in all fields.'; return; }
  if (password.length < 6) { errEl.textContent = 'Password must be at least 6 characters.'; return; }

  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Creating account...';

  try {
    const user = await db.signup(name, email, password, role);
    setSession(user);
    showApp(user);
  } catch (err) {
    errEl.textContent = err.message;
  }
  btn.disabled = false;
  btn.innerHTML = '<i data-lucide="user-plus" style="width:14px;height:14px"></i> Create Account';
  lucide.createIcons();
}

// ── SHOW APP ──
function showApp(user) {
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app-shell').style.display = 'flex';

  // Update sidebar user
  const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  document.querySelector('.sidebar-footer .avatar').textContent = initials;
  document.querySelector('.sidebar-footer .u-name').textContent = user.name;
  document.querySelector('.sidebar-footer .u-role').textContent = user.role;

  // Update welcome
  const welcomeEl = document.querySelector('#page-overview h2');
  if (welcomeEl) welcomeEl.textContent = 'Welcome back, ' + user.name.split(' ')[0];

  // Show/hide manager-only elements
  document.querySelectorAll('.mgr-only').forEach(el => {
    el.style.display = isManager() ? '' : 'none';
  });

  // Init everything
  initNavigation();
  initRoleCards();
  initEquipmentForm();
  loadApprovalTable();
  loadComplianceList();
  lucide.createIcons();

  // Init AI Chatbot
  if (!window.chatbot) window.chatbot = new SafeGuardAI();

  setTimeout(() => animateCurrentPage(), 300);
}

function handleLogout() {
  clearSession();
  showAuthScreen();
}

// ── NAVIGATION ──
function initNavigation() {
  document.querySelectorAll('.nav-btn[data-page]').forEach(btn => {
    btn.addEventListener('click', () => goToPage(btn.dataset.page));
  });
}

function goToPage(id) {
  document.querySelectorAll('.nav-btn[data-page]').forEach(n => n.classList.remove('active'));
  const active = document.querySelector(`.nav-btn[data-page="${id}"]`);
  if (active) active.classList.add('active');

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById('page-' + id);
  if (page) { page.classList.add('active'); page.style.animation = 'none'; page.offsetHeight; page.style.animation = ''; }

  window.scrollTo({ top: 0, behavior: 'smooth' });
  animateCurrentPage();

  if (id === 'records') { refreshRecords(); showStore('workers'); }
  if (id === 'equipment') { loadMyRequests(); }
}

// ── ANIMATED COUNTERS ──
async function animateCurrentPage() {
  const active = document.querySelector('.page.active');
  if (!active) return;

  if (active.id === 'page-dashboard' || active.id === 'page-overview') {
    try {
      const stats = await db.getStats();
      animateNum('stat-workers', 0, stats.activeWorkers, 1000);
      animateNum('stat-compliance', 0, stats.complianceScore, 1000, '%');
      animateNum('stat-alerts', 0, stats.openAlerts, 600);
      animateNum('stat-inspections', 0, stats.inspections, 800);
      animateNum('ov-workers', 0, stats.activeWorkers, 1000);
      animateNum('ov-pending', 0, stats.pendingRequests, 800);
    } catch { }
  }

  if (active.id === 'page-compliance') {
    try {
      const stats = await db.getStats();
      animateGauge(stats.complianceScore);
      animateNum('c-insp', 0, stats.inspections, 800);
      animateNum('c-certs', 0, stats.totalCerts, 800);
      animateNum('c-pend', 0, stats.totalCerts - stats.activeCerts, 600);
    } catch { animateGauge(80); }
  }
}

function animateNum(id, from, to, dur, sfx) {
  sfx = sfx || '';
  const el = document.getElementById(id);
  if (!el) return;
  let start = null;
  function step(ts) {
    if (!start) start = ts;
    const p = Math.min((ts - start) / dur, 1);
    el.textContent = Math.floor(from + (to - from) * (1 - Math.pow(1 - p, 3))) + sfx;
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function animateGauge(pct) {
  const c = document.getElementById('gauge-fg');
  const l = document.getElementById('gauge-pct');
  if (!c || !l) return;
  const r = 80, circ = 2 * Math.PI * r;
  c.style.strokeDasharray = circ;
  c.style.strokeDashoffset = circ;
  let start = null;
  function step(ts) {
    if (!start) start = ts;
    const p = Math.min((ts - start) / 1500, 1);
    c.style.strokeDashoffset = circ - (circ * p * pct / 100);
    l.textContent = Math.floor(p * pct) + '%';
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ── ROLE CARDS ──
function initRoleCards() {
  document.querySelectorAll('.rc').forEach(c => {
    c.addEventListener('click', () => {
      document.querySelectorAll('.rc').forEach(x => x.classList.remove('selected'));
      c.classList.add('selected');
    });
  });
}

// ── CHIPS (legacy — now handled by initEquipmentForm) ──


// ── APPROVAL TABLE (DB-driven) ──
async function loadApprovalTable() {
  try {
    const requests = await db.getAll('equipment_requests');
    const tbody = document.getElementById('approval-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    const canApprove = isManager();

    requests.forEach(r => {
      const urgColors = { high: { bg: 'var(--red-500)', label: 'High' }, medium: { bg: 'var(--amber-500)', label: 'Medium' }, low: { bg: 'var(--green-500)', label: 'Low' } };
      const u = urgColors[r.urgency] || urgColors.low;
      const statusClass = { pending: 'pill-p', approved: 'pill-a', rejected: 'pill-r' }[r.status] || 'pill-p';
      const isPending = r.status === 'pending';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="font-weight:600">#${r.reqId}</td>
        <td>${r.worker}</td>
        <td>${r.items}</td>
        <td>${r.zone}</td>
        <td><span class="urgency"><span class="dot" style="background:${u.bg}"></span>${u.label}</span></td>
        <td class="status-cell"><span class="pill ${statusClass}">${r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span></td>
        <td class="actions-cell">${isPending && canApprove ?
          `<button class="btn btn-success btn-sm" data-action="approve" data-id="${r.id}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Approve</button> <button class="btn btn-danger-ghost btn-sm" data-action="reject" data-id="${r.id}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg> Reject</button>` :
          isPending ? '<span style="color:var(--slate-400)">Awaiting manager</span>' :
            '<span style="color:var(--slate-400)">—</span>'}</td>`;
      tbody.appendChild(tr);
    });

    bindApprovalActions();
  } catch { }
}

function bindApprovalActions() {
  document.querySelectorAll('[data-action="approve"]').forEach(btn => {
    btn.onclick = async () => {
      const id = Number(btn.dataset.id);
      const item = await db.get('equipment_requests', id);
      if (item) { item.status = 'approved'; await db.update('equipment_requests', item); }
      await db.add('activity_log', { type: 'approval', message: `Request #${item?.reqId} approved by ${getSession().name}`, timestamp: new Date().toISOString() });
      await loadApprovalTable();
    };
  });
  document.querySelectorAll('[data-action="reject"]').forEach(btn => {
    btn.onclick = async () => {
      const id = Number(btn.dataset.id);
      const item = await db.get('equipment_requests', id);
      if (item) { item.status = 'rejected'; await db.update('equipment_requests', item); }
      await db.add('activity_log', { type: 'rejection', message: `Request #${item?.reqId} rejected by ${getSession().name}`, timestamp: new Date().toISOString() });
      await loadApprovalTable();
    };
  });
}

// ── COMPLIANCE LIST (DB-driven) ──
async function loadComplianceList() {
  try {
    const items = await db.getAll('compliance');
    const certs = items.filter(c => c.type === 'certification');
    const container = document.getElementById('cert-list');
    if (!container) return;
    container.innerHTML = '';

    certs.forEach(c => {
      const icons = { active: { bg: 'var(--green-50)', color: 'var(--green-600)', icon: '✓', pill: 'pill-a', label: 'Active' }, pending: { bg: 'var(--amber-50)', color: 'var(--amber-600)', icon: '⏳', pill: 'pill-p', label: 'Pending' }, expired: { bg: 'var(--red-50)', color: 'var(--red-600)', icon: '✕', pill: 'pill-e', label: 'Expired' } };
      const s = icons[c.status] || icons.pending;
      const div = document.createElement('div');
      div.className = 'ci';
      div.innerHTML = `<div class="ci-l"><div class="ci-ic" style="background:${s.bg};color:${s.color}">${s.icon}</div><div><div class="ci-n">${c.name}</div><div class="ci-d">${c.status === 'active' ? 'Completed' : c.status === 'pending' ? 'Due' : 'Expired'} · ${c.date}</div></div></div><span class="pill ${s.pill}">${s.label}</span>`;
      container.appendChild(div);
    });
  } catch { }
}

// ── DATABASE RECORDS PAGE (Manager CRUD) ──
let currentStore = 'workers';

async function refreshRecords() {
  const wc = await db.count('workers');
  const rc = await db.count('equipment_requests');
  const cc = await db.count('compliance');
  const uc = await db.count('users');
  document.getElementById('db-workers').textContent = wc;
  document.getElementById('db-requests').textContent = rc;
  document.getElementById('db-compliance').textContent = cc;
  if (document.getElementById('db-users')) document.getElementById('db-users').textContent = uc;
}

async function showStore(name) {
  currentStore = name;
  const data = await db.getAll(name);
  const thead = document.getElementById('records-head');
  const tbody = document.getElementById('records-body');
  const canCrud = isManager();

  // Highlight active store card
  document.querySelectorAll('.st-card-btn').forEach(el => el.classList.remove('st-active'));
  const activeBtn = document.querySelector(`.st-card-btn[data-store="${name}"]`);
  if (activeBtn) activeBtn.classList.add('st-active');

  if (!data.length) {
    thead.innerHTML = '';
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:2rem;color:var(--slate-400)">No records found</td></tr>';
    return;
  }

  const skipKeys = ['createdAt', 'password'];
  const keys = Object.keys(data[0]).filter(k => !skipKeys.includes(k));
  thead.innerHTML = keys.map(k => `<th>${k}</th>`).join('') + (canCrud ? '<th>Actions</th>' : '');
  tbody.innerHTML = data.map(row => {
    const cells = keys.map(k => `<td>${row[k] ?? '—'}</td>`).join('');
    const actions = canCrud ? `<td><button class="btn btn-outline btn-sm" onclick="editRecord(${row.id})"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg> Edit</button> <button class="btn btn-danger-ghost btn-sm" onclick="deleteRecord(${row.id})"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg> Delete</button></td>` : '';
    return '<tr>' + cells + actions + '</tr>';
  }).join('');
}

async function deleteRecord(id) {
  if (!isManager()) return;
  if (!confirm('Are you sure you want to delete this record?')) return;
  await db.delete(currentStore, id);
  await db.add('activity_log', { type: 'delete', message: `Record #${id} deleted from ${currentStore} by ${getSession().name}`, timestamp: new Date().toISOString() });
  await showStore(currentStore);
  await refreshRecords();
}

async function editRecord(id) {
  if (!isManager()) return;
  const record = await db.get(currentStore, id);
  if (!record) return;
  openRecordModal(record, 'edit');
}

function addNewRecord() {
  if (!isManager()) return;
  openRecordModal(null, 'add');
}

function openRecordModal(record, mode) {
  const skipKeys = ['id', 'createdAt', 'password'];
  let fields;

  if (mode === 'edit') {
    fields = Object.keys(record).filter(k => !skipKeys.includes(k));
  } else {
    // Determine fields from store
    const fieldMap = {
      workers: ['name', 'role', 'empId', 'status', 'zone'],
      equipment_requests: ['reqId', 'worker', 'items', 'zone', 'urgency', 'status', 'date'],
      compliance: ['name', 'type', 'status', 'date', 'expiry'],
      users: ['name', 'email', 'role']
    };
    fields = fieldMap[currentStore] || ['name'];
  }

  const backdrop = document.getElementById('modal-backdrop');
  const modal = document.getElementById('record-modal');
  const title = document.getElementById('modal-title');
  const body = document.getElementById('modal-body');

  title.textContent = mode === 'edit' ? `Edit Record #${record.id}` : `Add New ${currentStore.replace('_', ' ')}`;

  body.innerHTML = fields.map(k => `
    <div class="form-group">
      <label class="form-label">${k.charAt(0).toUpperCase() + k.slice(1)}</label>
      <input class="form-input" name="${k}" value="${mode === 'edit' ? (record[k] || '') : ''}" placeholder="Enter ${k}">
    </div>`).join('');

  // Save button
  const saveBtn = document.getElementById('modal-save');
  saveBtn.onclick = async () => {
    const inputs = body.querySelectorAll('input');
    const data = {};
    inputs.forEach(inp => { data[inp.name] = inp.value; });

    if (mode === 'edit') {
      data.id = record.id;
      data.createdAt = record.createdAt;
      if (record.password) data.password = record.password;
      await db.update(currentStore, data);
      await db.add('activity_log', { type: 'edit', message: `Record #${record.id} in ${currentStore} updated by ${getSession().name}`, timestamp: new Date().toISOString() });
    } else {
      await db.add(currentStore, data);
      await db.add('activity_log', { type: 'add', message: `New record added to ${currentStore} by ${getSession().name}`, timestamp: new Date().toISOString() });
    }

    closeModal();
    await showStore(currentStore);
    await refreshRecords();
  };

  backdrop.style.display = 'block';
  modal.style.display = 'block';
  setTimeout(() => { backdrop.classList.add('show'); modal.classList.add('show'); }, 10);
}

function closeModal() {
  const backdrop = document.getElementById('modal-backdrop');
  const modal = document.getElementById('record-modal');
  backdrop.classList.remove('show');
  modal.classList.remove('show');
  setTimeout(() => { backdrop.style.display = 'none'; modal.style.display = 'none'; }, 200);
}

async function exportRecords() {
  const all = {
    workers: await db.getAll('workers'),
    equipment_requests: await db.getAll('equipment_requests'),
    compliance: await db.getAll('compliance'),
    users: (await db.getAll('users')).map(u => ({ ...u, password: '***' })),
    activity_log: await db.getAll('activity_log')
  };
  const blob = new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'safeguard_db_export.json';
  a.click();
}

// ══════════════════════════════════════════
// EQUIPMENT REQUEST — 4-Step Form Wizard
// ══════════════════════════════════════════

let eqStep = 1;

function initEquipmentForm() {
  // Chip selection
  document.querySelectorAll('.eq-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('chip-on');
      updateChipCount();
    });
  });

  // Character counter for reason textarea
  const reason = document.getElementById('eq-reason');
  if (reason) {
    reason.addEventListener('input', () => {
      const n = reason.value.length;
      const counter = document.getElementById('eq-char-num');
      if (counter) counter.textContent = n;
      counter.style.color = n >= 20 ? 'var(--green-600)' : 'var(--red-600)';
    });
  }

  // Set today's date as default
  const dateInput = document.getElementById('eq-date');
  if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
  }

  // Load request history
  loadMyRequests();
}

function updateChipCount() {
  const selected = document.querySelectorAll('.eq-chip.chip-on');
  const el = document.getElementById('eq-sel-count');
  if (el) {
    el.textContent = selected.length + ' item' + (selected.length !== 1 ? 's' : '') + ' selected';
    el.style.color = selected.length > 0 ? 'var(--green-600)' : 'var(--slate-400)';
  }
}

function getSelectedItems() {
  return Array.from(document.querySelectorAll('.eq-chip.chip-on')).map(c => c.dataset.item);
}

function eqShowStep(step) {
  eqStep = step;

  // Hide all panels
  for (let i = 1; i <= 4; i++) {
    const panel = document.getElementById('eq-step-' + i);
    if (panel) { panel.classList.remove('eq-panel-active'); panel.style.display = 'none'; }
  }
  const success = document.getElementById('eq-step-success');
  if (success) success.style.display = 'none';

  // Show current panel
  const current = document.getElementById('eq-step-' + step);
  if (current) { current.style.display = 'block'; current.classList.add('eq-panel-active'); }

  // Update progress bar
  const fill = document.getElementById('eq-fill');
  if (fill) fill.style.width = (step * 25) + '%';

  // Update step indicators
  document.querySelectorAll('.eq-s').forEach(s => {
    const sNum = parseInt(s.dataset.eqs);
    s.classList.remove('eq-s-active', 'eq-s-done');
    if (sNum === step) s.classList.add('eq-s-active');
    else if (sNum < step) s.classList.add('eq-s-done');
  });

  // If step 4, build review summary
  if (step === 4) buildReview();

  lucide.createIcons();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function eqNext() {
  if (!eqValidate(eqStep)) return;
  if (eqStep < 4) eqShowStep(eqStep + 1);
}

function eqPrev() {
  if (eqStep > 1) eqShowStep(eqStep - 1);
}

function eqValidate(step) {
  if (step === 1) {
    const items = getSelectedItems();
    if (items.length === 0) { eqAlert('Please select at least 1 PPE item.'); return false; }
  }
  if (step === 2) {
    const zone = document.getElementById('eq-zone').value;
    const floor = document.getElementById('eq-floor').value;
    const worktype = document.getElementById('eq-worktype').value;
    const hazard = document.getElementById('eq-hazard').value;
    if (!zone || !floor || !worktype || !hazard) { eqAlert('Please fill in all work details.'); return false; }
  }
  if (step === 3) {
    const reason = document.getElementById('eq-reason').value.trim();
    const urgency = document.getElementById('eq-urgency').value;
    if (reason.length < 20) { eqAlert('Justification must be at least 20 characters.'); return false; }
    if (!urgency) { eqAlert('Please select an urgency level.'); return false; }
  }
  return true;
}

function eqAlert(msg) {
  // Use a toast-like alert
  const toast = document.createElement('div');
  toast.className = 'eq-toast';
  toast.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> ' + msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add('eq-toast-show'), 10);
  setTimeout(() => { toast.classList.remove('eq-toast-show'); setTimeout(() => toast.remove(), 300); }, 3000);
}

function buildReview() {
  const items = getSelectedItems();
  const zone = document.getElementById('eq-zone').value;
  const floor = document.getElementById('eq-floor').value;
  const worktype = document.getElementById('eq-worktype').value;
  const hazard = document.getElementById('eq-hazard').value;
  const reason = document.getElementById('eq-reason').value.trim();
  const urgency = document.getElementById('eq-urgency').value;
  const date = document.getElementById('eq-date').value;
  const user = getSession();

  const urgencyLabels = { low: 'Low', medium: 'Medium', high: 'High' };
  const urgencyColors = { low: 'var(--green-600)', medium: 'var(--amber-600)', high: 'var(--red-600)' };

  const body = document.getElementById('eq-review-body');
  if (!body) return;

  body.innerHTML = `
    <div class="eq-rv-section">
      <div class="eq-rv-label">Requested By</div>
      <div class="eq-rv-val">${user ? user.name : 'Unknown'} · ${user ? user.role : ''}</div>
    </div>
    <div class="eq-rv-section">
      <div class="eq-rv-label">PPE Items (${items.length})</div>
      <div class="eq-rv-chips">${items.map(i => '<span class="eq-rv-chip">' + i + '</span>').join('')}</div>
    </div>
    <div class="eq-rv-section">
      <div class="eq-rv-label">Work Location</div>
      <div class="eq-rv-val">${zone} — ${floor}</div>
    </div>
    <div class="eq-rv-section">
      <div class="eq-rv-label">Work Type</div>
      <div class="eq-rv-val">${worktype}</div>
    </div>
    <div class="eq-rv-section">
      <div class="eq-rv-label">Hazard Level</div>
      <div class="eq-rv-val" style="color:${urgencyColors[hazard?.toLowerCase()] || 'inherit'}">${hazard}</div>
    </div>
    <div class="eq-rv-section">
      <div class="eq-rv-label">Justification</div>
      <div class="eq-rv-val" style="font-style:italic;color:var(--slate-600)">"${reason}"</div>
    </div>
    <div class="eq-rv-section">
      <div class="eq-rv-label">Urgency</div>
      <div class="eq-rv-val" style="color:${urgencyColors[urgency] || 'inherit'};font-weight:600">${urgencyLabels[urgency] || urgency}</div>
    </div>
    <div class="eq-rv-section">
      <div class="eq-rv-label">Needed By</div>
      <div class="eq-rv-val">${date || 'Not specified'}</div>
    </div>`;
}

async function eqSubmit() {
  if (!document.getElementById('eq-ack').checked) {
    eqAlert('Please check the acknowledgement box to confirm.');
    return;
  }

  const btn = document.getElementById('eq-submit-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Submitting...';

  const items = getSelectedItems();
  const zone = document.getElementById('eq-zone').value;
  const floor = document.getElementById('eq-floor').value;
  const urgency = document.getElementById('eq-urgency').value;
  const date = document.getElementById('eq-date').value;
  const user = getSession();

  // Generate request ID
  const existing = await db.getAll('equipment_requests');
  const nextNum = 1043 + existing.length;
  const reqId = 'REQ-' + nextNum;

  const record = {
    reqId,
    worker: user ? user.name : 'Unknown',
    items: items.join(', '),
    zone: zone + ' — ' + floor,
    urgency,
    status: 'pending',
    date: date || new Date().toISOString().split('T')[0],
    workType: document.getElementById('eq-worktype').value,
    hazardLevel: document.getElementById('eq-hazard').value,
    reason: document.getElementById('eq-reason').value.trim()
  };

  await db.add('equipment_requests', record);
  await db.add('activity_log', {
    type: 'request',
    message: `Equipment request ${reqId} submitted by ${user ? user.name : 'Unknown'}`,
    timestamp: new Date().toISOString()
  });

  // Show success
  setTimeout(() => {
    // Hide all panels
    for (let i = 1; i <= 4; i++) {
      const panel = document.getElementById('eq-step-' + i);
      if (panel) { panel.style.display = 'none'; panel.classList.remove('eq-panel-active'); }
    }

    const fill = document.getElementById('eq-fill');
    if (fill) fill.style.width = '100%';

    document.querySelectorAll('.eq-s').forEach(s => s.classList.add('eq-s-done'));

    const success = document.getElementById('eq-step-success');
    if (success) success.style.display = 'block';
    document.getElementById('eq-success-id').textContent = '#' + reqId;

    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="send" style="width:14px;height:14px"></i> Submit Request';
    lucide.createIcons();

    loadMyRequests();
  }, 800);
}

function eqReset() {
  eqStep = 1;

  // Clear all selections
  document.querySelectorAll('.eq-chip').forEach(c => c.classList.remove('chip-on'));
  updateChipCount();

  // Reset selects
  ['eq-zone', 'eq-floor', 'eq-worktype', 'eq-hazard', 'eq-urgency'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.selectedIndex = 0;
  });

  // Reset textarea
  const reason = document.getElementById('eq-reason');
  if (reason) reason.value = '';
  const charNum = document.getElementById('eq-char-num');
  if (charNum) { charNum.textContent = '0'; charNum.style.color = 'var(--red-600)'; }

  // Reset date
  const dateInput = document.getElementById('eq-date');
  if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];

  // Reset ack
  const ack = document.getElementById('eq-ack');
  if (ack) ack.checked = false;

  // Show step 1
  eqShowStep(1);
}

async function loadMyRequests() {
  const tbody = document.getElementById('eq-history-tbody');
  if (!tbody) return;
  try {
    const requests = await db.getAll('equipment_requests');
    const user = getSession();

    // Show all requests (or filter by current user name)
    const myReqs = requests.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    if (myReqs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:1.5rem;color:var(--slate-400)">No requests yet. Submit your first one above!</td></tr>';
      return;
    }

    const urgColors = { high: 'var(--red-600)', medium: 'var(--amber-600)', low: 'var(--green-600)' };
    const statusPill = { pending: 'pill-p', approved: 'pill-a', rejected: 'pill-r' };

    tbody.innerHTML = myReqs.map(r => `
      <tr>
        <td style="font-weight:600">#${r.reqId}</td>
        <td>${r.items}</td>
        <td>${r.zone}</td>
        <td><span style="color:${urgColors[r.urgency] || 'inherit'};font-weight:600">${(r.urgency || '').charAt(0).toUpperCase() + (r.urgency || '').slice(1)}</span></td>
        <td><span class="pill ${statusPill[r.status] || 'pill-p'}">${(r.status || '').charAt(0).toUpperCase() + (r.status || '').slice(1)}</span></td>
        <td>${r.date || '—'}</td>
      </tr>`).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:1.5rem;color:var(--slate-400)">Error loading requests</td></tr>';
  }
}

