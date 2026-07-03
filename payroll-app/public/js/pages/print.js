// ═══════════════════════════════════════
//  Print Checks Page
// ═══════════════════════════════════════

let printState = {
  employees: [],
  currentIdx: 0,
  startCheckNum: 10001,
  printVoid: false,
};

function renderPrintPage() {
  const el = document.getElementById('page-print');
  el.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Print Checks</div>
        <div class="page-sub">Upload a 7shifts payroll PDF to generate and print checks</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:300px 1fr;gap:20px;align-items:start">

      <!-- LEFT PANEL -->
      <div style="display:flex;flex-direction:column;gap:16px">

        <!-- Upload -->
        <div class="card">
          <div class="card-title">Payroll PDF</div>
          <div class="upload-zone" id="pUploadZone" onclick="document.getElementById('pFileInput').click()"
            ondragover="event.preventDefault();this.classList.add('dragover')"
            ondragleave="this.classList.remove('dragover')"
            ondrop="handlePrintDrop(event)">
            <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" style="margin:0 auto 8px"><path d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
            <strong>Upload Payroll PDF</strong>
            <p>Drag & drop or click · Each page = one employee</p>
          </div>
          <input type="file" id="pFileInput" accept="application/pdf" style="display:none" onchange="handlePrintFile(this.files[0])">
          <div id="pFileInfo" style="margin-top:10px;font-size:11px;color:var(--text-muted);display:none"></div>
        </div>

        <!-- Employee Navigator -->
        <div class="card" id="pEmpPanel" style="display:none">
          <div class="card-title" id="pEmpTitle">Employees</div>
          
          <div class="switch-container">
            <span class="switch-label">Print VOID Checks</span>
            <label class="switch">
              <input type="checkbox" id="pPrintVoidToggle" ${printState.printVoid ? 'checked' : ''} onchange="handlePrintVoidToggle(this.checked)">
              <span class="slider"></span>
            </label>
          </div>

          <div id="pEmpList" style="display:flex;flex-direction:column;gap:6px;max-height:280px;overflow-y:auto"></div>
          <div style="margin-top:14px;display:flex;flex-direction:column;gap:8px">
            <button class="btn btn-primary btn-sm w-full" onclick="printCurrentCheck()">
              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z"/></svg>
              Print This Check
            </button>
            <button class="btn btn-secondary btn-sm w-full" onclick="printAllChecks()">
              Print All (${0}) Checks
            </button>
            <button class="btn btn-success btn-sm w-full" onclick="commitPayrollRun()">
              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M5 13l4 4L19 7"/></svg>
              Save & Commit Run
            </button>
          </div>
        </div>
      </div>

      <!-- CHECK PREVIEW -->
      <div>
        <div id="pCheckPreview">
          <div class="empty-msg" style="padding:80px 0">
            <svg width="64" height="64" fill="none" viewBox="0 0 24 24" stroke="#334155" stroke-width="1" style="margin:0 auto 16px;display:block"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M7 15h2M11 15h4"/></svg>
            <h3>No Checks Loaded</h3>
            <p>Upload a payroll PDF to preview checks</p>
          </div>
        </div>
      </div>
    </div>`;
}

async function handlePrintDrop(e) {
  e.preventDefault();
  document.getElementById('pUploadZone').classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file?.type === 'application/pdf') await handlePrintFile(file);
}

async function handlePrintFile(file) {
  if (!file) return;
  const info = document.getElementById('pFileInfo');
  info.style.display = 'block';
  info.textContent = `Parsing ${file.name}…`;

  try {
    printState.employees = await parsePDF(file);
    printState.currentIdx = 0;
    printState.startCheckNum = await getNextCheckNum();
    printState.printVoid = false;

    // Reset toggle checkbox in DOM if it exists
    const toggle = document.getElementById('pPrintVoidToggle');
    if (toggle) toggle.checked = false;

    info.textContent = `✓ ${file.name} — ${printState.employees.length} employee${printState.employees.length!==1?'s':''}`;
    renderPrintEmployeeList();
    renderPrintPreview();
    document.getElementById('pEmpPanel').style.display = 'block';

    // Update print all button
    const allBtn = document.querySelector('#pEmpPanel .btn-secondary');
    if (allBtn) allBtn.textContent = `Print All (${printState.employees.length}) Checks`;
  } catch(e) {
    info.textContent = `Error: ${e.message}`;
    showToast('Failed to parse PDF: ' + e.message, 'error');
  }
}

function handlePrintVoidToggle(checked) {
  printState.printVoid = checked;
  renderPrintPreview();
}

function renderPrintEmployeeList() {
  const list = document.getElementById('pEmpList');
  document.getElementById('pEmpTitle').textContent = `Employees (${printState.employees.length})`;
  list.innerHTML = printState.employees.map((emp, i) => {
    const initials = (emp.name||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();
    const chkNum = printState.startCheckNum + i;
    return `
    <div onclick="selectPrintEmp(${i})" style="display:flex;align-items:center;gap:10px;padding:8px;border-radius:6px;border:1px solid ${i===printState.currentIdx?'var(--amber)':'var(--border-light)'};background:${i===printState.currentIdx?'var(--amber-dim)':'var(--surface)'};cursor:pointer;transition:all 0.1s">
      <div style="width:30px;height:30px;border-radius:50%;background:var(--ledger-light);color:var(--amber);font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0">${initials}</div>
      <div style="flex:1;min-width:0">
        <div style="font-size:12px;font-weight:600;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${emp.name||'Employee '+(i+1)}</div>
        <div style="font-size:11px;color:var(--text-muted)">#${chkNum} · $${parseFloat(emp.netPay||0).toFixed(2)}</div>
      </div>
    </div>`;
  }).join('');
}

function selectPrintEmp(i) {
  printState.currentIdx = i;
  renderPrintEmployeeList();
  renderPrintPreview();
}

function renderPrintPreview() {
  const emp = printState.employees[printState.currentIdx];
  if (!emp) return;
  const checkNum = printState.startCheckNum + printState.currentIdx;
  document.getElementById('pCheckPreview').innerHTML = `
    <div style="margin-bottom:12px;display:flex;align-items:center;justify-content:space-between">
      <span style="font-size:13px;color:var(--text-muted)">
        Preview — ${emp.name||'Employee'} (${printState.currentIdx+1}/${printState.employees.length})
      </span>
      <div style="display:flex;gap:8px">
        ${printState.currentIdx > 0 ? `<button class="btn btn-ghost btn-sm" onclick="selectPrintEmp(${printState.currentIdx-1})">← Prev</button>` : ''}
        ${printState.currentIdx < printState.employees.length-1 ? `<button class="btn btn-ghost btn-sm" onclick="selectPrintEmp(${printState.currentIdx+1})">Next →</button>` : ''}
      </div>
    </div>
    <div class="check-preview-wrap" style="overflow-x:auto">
      ${renderCheckHTML(emp, checkNum, AppState.settings, { printVoid: printState.printVoid })}
    </div>`;
}

async function printCurrentCheck() {
  const emp = printState.employees[printState.currentIdx];
  if (!emp) return showToast('No employee selected', 'error');
  const checkNum = printState.startCheckNum + printState.currentIdx;
  openPrintWindow(renderCheckHTML(emp, checkNum, AppState.settings, { printVoid: printState.printVoid }));
  await logAudit('print', `Printed check #${checkNum} for ${emp.name}${printState.printVoid ? ' (VOID)' : ''}`, `Net: $${emp.netPay}`);
}

async function printAllChecks() {
  if (!printState.employees.length) return showToast('No employees loaded', 'error');
  const checksHTML = printState.employees.map((emp, i) =>
    renderCheckHTML(emp, printState.startCheckNum + i, AppState.settings, { printVoid: printState.printVoid })
  ).join('');
  openPrintWindow(checksHTML);
  await logAudit('print', `Printed all ${printState.employees.length} checks${printState.printVoid ? ' (VOID)' : ''}`, `Run starting at #${printState.startCheckNum}`);
}

async function commitPayrollRun() {
  if (!printState.employees.length) return showToast('No employees loaded', 'error');
  if (!confirm(`Commit this payroll run?\n\nThis will:\n• Save ${printState.employees.length} checks to the register\n• Update YTD totals for each employee\n• Reserve check numbers ${printState.startCheckNum}–${printState.startCheckNum + printState.employees.length - 1}\n\nThis cannot be undone.`)) return;

  showToast('Committing payroll run…', 'info');

  try {
    const emp0 = printState.employees[0];
    const runId = await savePayrollRun({
      payPeriod: emp0.payPeriod,
      payDate:   emp0.payDate,
      date:      emp0.payDate,
      empCount:  printState.employees.length,
      startCheck:printState.startCheckNum,
      totalNet:  printState.employees.reduce((s,e) => s + parseFloat(e.netPay||0), 0).toFixed(2),
      totalGross:printState.employees.reduce((s,e) => s + parseFloat(e.grossPay||0), 0).toFixed(2),
    });

    for (let i = 0; i < printState.employees.length; i++) {
      const emp = printState.employees[i];
      const checkNum = printState.startCheckNum + i;

      // Upsert employee
      const empId = await upsertEmployee({
        name:    emp.name,
        address: emp.address,
        address2:emp.address2,
        ssn:     emp.ssn,
      });

      // Save check
      await saveCheck({
        checkNum:      checkNum,
        empId:         empId,
        empName:       emp.name,
        payPeriod:     emp.payPeriod,
        payDate:       emp.payDate,
        netPay:        emp.netPay,
        grossPay:      emp.grossPay,
        taxesWithheld: emp.taxesWithheld,
        totalHours:    emp.totalHours,
        earnings:      emp.earnings,
        taxes:         emp.taxes,
        memo:          emp.memo,
        runId:         runId,
        status:        'issued',
      });

      // Update YTD
      await updateEmployeeYTD(empId, emp.netPay, emp.grossPay, emp.taxesWithheld, emp.totalHours);
    }

    // Advance check counter
    await reserveCheckNumbers(printState.employees.length);

    await logAudit('system', `Payroll run committed: ${printState.employees.length} employees`, `Period: ${emp0.payPeriod}`);
    showToast(`✓ Payroll run committed — ${printState.employees.length} checks saved`, 'success');

    // Reset
    printState.employees = [];
    renderPrintPage();

  } catch(e) {
    console.error(e);
    showToast('Error committing run: ' + e.message, 'error');
  }
}
