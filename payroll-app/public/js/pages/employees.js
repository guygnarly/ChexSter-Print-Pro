// ═══════════════════════════════════════
//  Employees Page
// ═══════════════════════════════════════

async function renderEmployeesPage() {
  const el = document.getElementById('page-employees');
  el.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Employees</div>
        <div class="page-sub">Staff profiles, pay history, and contact info</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" onclick="showAddEmployeeModal()">+ Add Employee</button>
      </div>
    </div>

    <div class="filter-bar">
      <div class="search-input-wrap">
        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <input class="form-input search-input" id="empSearch" placeholder="Search employees…" oninput="filterEmployees()">
      </div>
    </div>

    <div class="emp-grid" id="empGrid">
      <div class="empty-msg">Loading employees…</div>
    </div>`;

  await loadEmployees();
}

let allEmployees = [];

async function loadEmployees() {
  allEmployees = await getAllEmployees();
  renderEmployeeCards(allEmployees);
}

function renderEmployeeCards(emps) {
  const grid = document.getElementById('empGrid');
  if (!emps.length) {
    grid.innerHTML = `<div class="empty-msg" style="grid-column:1/-1">
      <h3>No employees on file</h3>
      <p>Employees are added automatically when you commit a payroll run, or add them manually.</p>
    </div>`;
    return;
  }
  grid.innerHTML = emps.map(emp => {
    const initials = (emp.name||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();
    return `
    <div class="emp-card" onclick="showEmployeeDetail('${emp.id}')">
      <div class="emp-card-header">
        <div class="emp-avatar">${initials}</div>
        <div>
          <div class="emp-card-name">${emp.name}</div>
          <div class="emp-card-role">${emp.role||'Staff'} · ${emp.address2||''}</div>
        </div>
      </div>
      <div class="emp-card-stats">
        <div class="emp-stat">
          <div class="emp-stat-label">YTD Gross</div>
          <div class="emp-stat-val">$${parseFloat(emp.ytdGross||0).toFixed(2)}</div>
        </div>
        <div class="emp-stat">
          <div class="emp-stat-label">YTD Net</div>
          <div class="emp-stat-val">$${parseFloat(emp.ytdNet||0).toFixed(2)}</div>
        </div>
        <div class="emp-stat">
          <div class="emp-stat-label">YTD Taxes</div>
          <div class="emp-stat-val">$${parseFloat(emp.ytdTaxes||0).toFixed(2)}</div>
        </div>
        <div class="emp-stat">
          <div class="emp-stat-label">Checks Issued</div>
          <div class="emp-stat-val">${emp.checkCount||0}</div>
        </div>
      </div>
    </div>`;
  }).join('');
}

function filterEmployees() {
  const q = document.getElementById('empSearch')?.value.toLowerCase() || '';
  const filtered = allEmployees.filter(e =>
    !q || (e.name||'').toLowerCase().includes(q) || (e.address2||'').toLowerCase().includes(q)
  );
  renderEmployeeCards(filtered);
}

async function showEmployeeDetail(id) {
  const emp = await getEmployee(id);
  if (!emp) return;
  const checks = await getChecks({ empId: id });

  const checksHTML = checks.length ? checks.map(c => `
    <tr>
      <td class="td-mono">${String(c.checkNum).padStart(5,'0')}</td>
      <td class="td-muted">${c.payPeriod||'—'}</td>
      <td class="td-muted td-mono">${c.payDate||'—'}</td>
      <td class="td-mono">$${parseFloat(c.netPay||0).toFixed(2)}</td>
      <td><span class="badge badge-${c.status}">${c.status}</span></td>
    </tr>`).join('') :
    '<tr><td colspan="5" class="empty-msg">No checks on file</td></tr>';

  openModal(`
    <div class="modal-header">
      <div class="modal-title">${emp.name}</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <div class="tabs">
      <div class="tab active" onclick="empDetailTab(this,'edt-info')">Info</div>
      <div class="tab" onclick="empDetailTab(this,'edt-ytd')">YTD Summary</div>
      <div class="tab" onclick="empDetailTab(this,'edt-history')">Check History</div>
    </div>

    <div id="edt-info" class="tab-content active">
      <div class="form-group">
        <label class="form-label">Full Name</label>
        <input class="form-input" id="edt-name" value="${emp.name||''}">
      </div>
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">Role / Position</label>
          <select class="form-select" id="edt-role">
            <option ${emp.role==='Bartender'?'selected':''}>Bartender</option>
            <option ${emp.role==='Server'?'selected':''}>Server</option>
            <option ${emp.role==='Cook'?'selected':''}>Cook</option>
            <option ${emp.role==='Manager'?'selected':''}>Manager</option>
            <option ${emp.role==='Host'?'selected':''}>Host</option>
            <option ${emp.role==='Staff'?'selected':''}>Staff</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">SSN (masked)</label>
          <input class="form-input" value="${emp.ssn||''}" readonly style="opacity:0.6">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Address</label>
        <input class="form-input" id="edt-addr" value="${emp.address||''}">
      </div>
      <div class="form-group">
        <label class="form-label">City, State ZIP</label>
        <input class="form-input" id="edt-addr2" value="${emp.address2||''}">
      </div>
      <div class="form-group">
        <label class="form-label">Email</label>
        <input class="form-input" id="edt-email" type="email" value="${emp.email||''}" placeholder="employee@email.com">
      </div>
      <div class="form-group">
        <label class="form-label">Phone</label>
        <input class="form-input" id="edt-phone" value="${emp.phone||''}" placeholder="(555) 000-0000">
      </div>
      <div class="form-group">
        <label class="form-label">Notes</label>
        <textarea class="form-textarea" id="edt-notes">${emp.notes||''}</textarea>
      </div>
    </div>

    <div id="edt-ytd" class="tab-content">
      <div class="stats-grid" style="margin-bottom:16px">
        <div class="stat-card"><div class="stat-label">YTD Gross</div><div class="stat-value" style="font-size:20px">$${parseFloat(emp.ytdGross||0).toLocaleString('en-US',{minimumFractionDigits:2})}</div></div>
        <div class="stat-card green"><div class="stat-label">YTD Net</div><div class="stat-value" style="font-size:20px">$${parseFloat(emp.ytdNet||0).toLocaleString('en-US',{minimumFractionDigits:2})}</div></div>
        <div class="stat-card"><div class="stat-label">YTD Taxes</div><div class="stat-value" style="font-size:20px">$${parseFloat(emp.ytdTaxes||0).toLocaleString('en-US',{minimumFractionDigits:2})}</div></div>
        <div class="stat-card blue"><div class="stat-label">YTD Hours</div><div class="stat-value" style="font-size:20px">${parseFloat(emp.ytdHours||0).toFixed(2)}</div></div>
      </div>
      <div style="font-size:12px;color:var(--text-muted)">Tax Year ${TAX_YEAR} · ${emp.checkCount||0} checks issued</div>
    </div>

    <div id="edt-history" class="tab-content">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Check #</th><th>Pay Period</th><th>Pay Date</th><th>Net Pay</th><th>Status</th></tr></thead>
          <tbody>${checksHTML}</tbody>
        </table>
      </div>
    </div>

    <div class="modal-footer">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="saveEmployeeFromModal('${id}')">Save Changes</button>
    </div>`, '680px');
}

function empDetailTab(el, targetId) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  document.getElementById(targetId).classList.add('active');
}

async function saveEmployeeFromModal(id) {
  const data = {
    name:    document.getElementById('edt-name').value.trim(),
    role:    document.getElementById('edt-role').value,
    address: document.getElementById('edt-addr').value.trim(),
    address2:document.getElementById('edt-addr2').value.trim(),
    email:   document.getElementById('edt-email').value.trim(),
    phone:   document.getElementById('edt-phone').value.trim(),
    notes:   document.getElementById('edt-notes').value.trim(),
  };
  await saveEmployee(id, data);
  await logAudit('employee', `Updated employee profile: ${data.name}`, '');
  showToast('Employee saved', 'success');
  closeModal();
  await loadEmployees();
}

function showAddEmployeeModal() {
  openModal(`
    <div class="modal-header">
      <div class="modal-title">Add Employee</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>
    <div class="form-group"><label class="form-label">Full Name *</label><input class="form-input" id="ae-name" placeholder="First Last"></div>
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Role</label>
        <select class="form-select" id="ae-role">
          <option>Bartender</option><option>Server</option><option>Cook</option>
          <option>Manager</option><option>Host</option><option>Staff</option>
        </select>
      </div>
      <div class="form-group"><label class="form-label">SSN (masked)</label><input class="form-input" id="ae-ssn" placeholder="XXX-XX-XXXX"></div>
    </div>
    <div class="form-group"><label class="form-label">Address</label><input class="form-input" id="ae-addr"></div>
    <div class="form-group"><label class="form-label">City, State ZIP</label><input class="form-input" id="ae-addr2"></div>
    <div class="form-grid">
      <div class="form-group"><label class="form-label">Email</label><input class="form-input" id="ae-email" type="email"></div>
      <div class="form-group"><label class="form-label">Phone</label><input class="form-input" id="ae-phone"></div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="addEmployeeSubmit()">Add Employee</button>
    </div>`);
}

async function addEmployeeSubmit() {
  const name = document.getElementById('ae-name').value.trim();
  if (!name) return showToast('Name is required', 'error');
  const data = {
    name, role: document.getElementById('ae-role').value,
    ssn: document.getElementById('ae-ssn').value.trim(),
    address: document.getElementById('ae-addr').value.trim(),
    address2: document.getElementById('ae-addr2').value.trim(),
    email: document.getElementById('ae-email').value.trim(),
    phone: document.getElementById('ae-phone').value.trim(),
  };
  await upsertEmployee(data);
  await logAudit('employee', `Added employee: ${name}`, '');
  showToast(`${name} added`, 'success');
  closeModal();
  await loadEmployees();
}
