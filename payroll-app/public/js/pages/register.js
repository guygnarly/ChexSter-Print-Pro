// ═══════════════════════════════════════
//  Check Register Page
// ═══════════════════════════════════════

async function renderRegisterPage() {
  const el = document.getElementById('page-register');
  el.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Check Register</div>
        <div class="page-sub">All issued checks with full history</div>
      </div>
    </div>

    <div class="filter-bar">
      <div class="search-input-wrap">
        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <input class="form-input search-input" id="regSearch" placeholder="Search name, check #, amount…" oninput="filterRegister()">
      </div>
      <select class="form-select" id="regStatusFilter" onchange="filterRegister()" style="width:160px">
        <option value="">All Statuses</option>
        <option value="issued">Issued</option>
        <option value="cleared">Cleared</option>
        <option value="void">Void</option>
      </select>
      <button class="btn btn-ghost btn-sm" onclick="renderRegisterPage()">↺ Refresh</button>
    </div>

    <div class="table-wrap">
      <table id="regTable">
        <thead>
          <tr>
            <th>Check #</th>
            <th>Employee</th>
            <th>Pay Period</th>
            <th>Pay Date</th>
            <th>Gross</th>
            <th>Net Pay</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="regBody">
          <tr><td colspan="8" class="empty-msg">Loading…</td></tr>
        </tbody>
      </table>
    </div>`;

  await loadRegisterData();
}

let allChecks = [];

async function loadRegisterData() {
  allChecks = await getChecks({});
  renderRegisterRows(allChecks);
}

function renderRegisterRows(checks) {
  const tbody = document.getElementById('regBody');
  if (!checks.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-msg">No checks found</td></tr>`;
    return;
  }
  tbody.innerHTML = checks.map(c => `
    <tr>
      <td class="td-mono">${String(c.checkNum).padStart(5,'0')}</td>
      <td style="font-weight:600">${c.empName}</td>
      <td class="td-muted">${c.payPeriod||'—'}</td>
      <td class="td-muted td-mono">${c.payDate||'—'}</td>
      <td class="td-mono">$${parseFloat(c.grossPay||0).toFixed(2)}</td>
      <td class="td-mono text-green">$${parseFloat(c.netPay||0).toFixed(2)}</td>
      <td><span class="badge badge-${c.status}">${c.status}</span></td>
      <td>
        <div style="display:flex;gap:6px">
          <button class="btn btn-ghost btn-xs" onclick="reprintCheck('${c.id}')">Reprint</button>
          ${c.status !== 'void' ? `
            ${c.status !== 'cleared' ? `<button class="btn btn-ghost btn-xs" onclick="markCleared('${c.id}')">Mark Cleared</button>` : ''}
            <button class="btn btn-danger btn-xs" onclick="showVoidModal('${c.id}')">Void</button>
          ` : '<span style="color:var(--text-dim);font-size:11px">Voided</span>'}
        </div>
      </td>
    </tr>`).join('');
}

function filterRegister() {
  const q = document.getElementById('regSearch')?.value.toLowerCase() || '';
  const status = document.getElementById('regStatusFilter')?.value || '';
  const filtered = allChecks.filter(c => {
    const matchQ = !q ||
      (c.empName||'').toLowerCase().includes(q) ||
      String(c.checkNum).includes(q) ||
      (c.netPay||'').includes(q) ||
      (c.payPeriod||'').toLowerCase().includes(q);
    const matchStatus = !status || c.status === status;
    return matchQ && matchStatus;
  });
  renderRegisterRows(filtered);
}

async function reprintCheck(id) {
  const check = await getCheck(id);
  if (!check) return showToast('Check not found', 'error');
  if (!confirm(`Reprint check #${check.checkNum} for ${check.empName}?`)) return;
  const emp = {
    name: check.empName, payPeriod: check.payPeriod, payDate: check.payDate,
    netPay: check.netPay, grossPay: check.grossPay, taxesWithheld: check.taxesWithheld,
    totalHours: check.totalHours, earnings: check.earnings||[], taxes: check.taxes||[],
    memo: check.memo, address: '', address2: '', ssn: '',
    writtenAmount: numberToWords(check.netPay),
  };
  openPrintWindow(renderCheckHTML(emp, check.checkNum, AppState.settings, { printVoid: check.status === 'void' }));
  await logAudit('print', `Reprinted check #${check.checkNum} for ${check.empName}`, '');
}

async function markCleared(id) {
  const check = await getCheck(id);
  if (!confirm(`Mark check #${check?.checkNum} as cleared?`)) return;
  await updateCheckStatus(id, 'cleared');
  await logAudit('system', `Check #${check?.checkNum} marked cleared`, check?.empName);
  showToast('Check marked as cleared', 'success');
  await loadRegisterData();
}

function showVoidModal(id) {
  openModal(`
    <div class="modal-header">
      <div class="modal-title">Void Check</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>
    <p style="margin-bottom:16px;color:var(--text-muted);font-size:13px">
      This will mark the check as void and reverse all YTD amounts for this employee.
      This action cannot be undone.
    </p>
    <div class="form-group">
      <label class="form-label">Reason for Voiding</label>
      <textarea class="form-textarea" id="voidReason" placeholder="e.g. Lost check, issued in error, replacement issued…"></textarea>
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-danger" onclick="confirmVoid('${id}')">Void Check</button>
    </div>`);
}

async function confirmVoid(id) {
  const reason = document.getElementById('voidReason').value.trim();
  if (!reason) return showToast('Please enter a reason', 'error');
  closeModal();
  await voidCheck(id, reason);
  await loadRegisterData();
}
