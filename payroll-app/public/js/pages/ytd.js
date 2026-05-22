// ═══════════════════════════════════════
//  YTD & Reports Page
// ═══════════════════════════════════════

async function renderYTDPage() {
  const el = document.getElementById('page-ytd');
  el.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">YTD & Reports</div>
        <div class="page-sub">Year-to-date earnings, taxes, and payroll summaries — Tax Year ${TAX_YEAR}</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost" onclick="exportYTDCSV()">↓ Export CSV</button>
        <button class="btn btn-primary" onclick="printYTDReport()">Print W-2 Prep Report</button>
      </div>
    </div>

    <div class="stats-grid" id="ytdGlobalStats">
      <div class="stat-card"><div class="stat-label">Loading…</div><div class="stat-value">—</div></div>
    </div>

    <div class="card mb-20">
      <div class="card-title">Employee YTD Summary — ${TAX_YEAR}</div>
      <div class="table-wrap">
        <table id="ytdTable">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Role</th>
              <th>Checks</th>
              <th>YTD Hours</th>
              <th>YTD Gross</th>
              <th>Soc. Security</th>
              <th>Medicare</th>
              <th>State Tax</th>
              <th>YTD Taxes</th>
              <th>YTD Net</th>
            </tr>
          </thead>
          <tbody id="ytdBody">
            <tr><td colspan="10" class="empty-msg">Loading…</td></tr>
          </tbody>
          <tfoot id="ytdFoot"></tfoot>
        </table>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
      <div class="card">
        <div class="card-title">Payroll Run History</div>
        <div id="ytdRunHistory"><div class="empty-msg">Loading…</div></div>
      </div>
      <div class="card">
        <div class="card-title">W-2 Preparation Checklist</div>
        ${renderW2Checklist()}
      </div>
    </div>`;

  await loadYTDData();
}

async function loadYTDData() {
  const [employees, checks, runs] = await Promise.all([
    getAllEmployees(),
    getChecks({}),
    getPayrollRuns(),
  ]);

  // Build per-employee tax breakdown from check data
  const empTaxBreakdown = {};
  for (const c of checks) {
    if (c.status === 'void') continue;
    if (!empTaxBreakdown[c.empId]) empTaxBreakdown[c.empId] = { ss: 0, med: 0, al: 0 };
    for (const t of (c.taxes||[])) {
      if (t.name.includes('Social')) empTaxBreakdown[c.empId].ss  += parseFloat(t.amount)||0;
      if (t.name.includes('Medicare')) empTaxBreakdown[c.empId].med += parseFloat(t.amount)||0;
      if (t.name.includes('Alabama')) empTaxBreakdown[c.empId].al  += parseFloat(t.amount)||0;
    }
  }

  // Global stats
  const totalGross = employees.reduce((s,e) => s + parseFloat(e.ytdGross||0), 0);
  const totalNet   = employees.reduce((s,e) => s + parseFloat(e.ytdNet||0),   0);
  const totalTax   = employees.reduce((s,e) => s + parseFloat(e.ytdTaxes||0), 0);
  const totalHours = employees.reduce((s,e) => s + parseFloat(e.ytdHours||0), 0);

  document.getElementById('ytdGlobalStats').innerHTML = `
    <div class="stat-card">
      <div class="stat-label">YTD Total Gross</div>
      <div class="stat-value">$${totalGross.toLocaleString('en-US',{minimumFractionDigits:2})}</div>
      <div class="stat-sub">${employees.length} employees</div>
    </div>
    <div class="stat-card green">
      <div class="stat-label">YTD Total Net</div>
      <div class="stat-value">$${totalNet.toLocaleString('en-US',{minimumFractionDigits:2})}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">YTD Taxes Withheld</div>
      <div class="stat-value">$${totalTax.toLocaleString('en-US',{minimumFractionDigits:2})}</div>
    </div>
    <div class="stat-card blue">
      <div class="stat-label">Total Hours Paid</div>
      <div class="stat-value">${totalHours.toFixed(2)}</div>
    </div>`;

  // Employee rows
  let totGross = 0, totNet = 0, totTax = 0, totHours = 0, totSS = 0, totMed = 0, totAL = 0;
  const tbody = document.getElementById('ytdBody');
  if (!employees.length) {
    tbody.innerHTML = '<tr><td colspan="10" class="empty-msg">No employee data yet</td></tr>';
    return;
  }
  tbody.innerHTML = employees.map(emp => {
    const breakdown = empTaxBreakdown[emp.id] || { ss:0, med:0, al:0 };
    totGross  += parseFloat(emp.ytdGross||0);
    totNet    += parseFloat(emp.ytdNet||0);
    totTax    += parseFloat(emp.ytdTaxes||0);
    totHours  += parseFloat(emp.ytdHours||0);
    totSS     += breakdown.ss;
    totMed    += breakdown.med;
    totAL     += breakdown.al;
    return `
    <tr>
      <td style="font-weight:600">${emp.name}</td>
      <td class="td-muted">${emp.role||'—'}</td>
      <td class="td-mono text-right">${emp.checkCount||0}</td>
      <td class="td-mono">${parseFloat(emp.ytdHours||0).toFixed(2)}</td>
      <td class="td-mono">$${parseFloat(emp.ytdGross||0).toFixed(2)}</td>
      <td class="td-mono">$${breakdown.ss.toFixed(2)}</td>
      <td class="td-mono">$${breakdown.med.toFixed(2)}</td>
      <td class="td-mono">$${breakdown.al.toFixed(2)}</td>
      <td class="td-mono text-red">$${parseFloat(emp.ytdTaxes||0).toFixed(2)}</td>
      <td class="td-mono text-green">$${parseFloat(emp.ytdNet||0).toFixed(2)}</td>
    </tr>`;
  }).join('');

  document.getElementById('ytdFoot').innerHTML = `
    <tr style="background:var(--ledger);font-weight:700">
      <td colspan="2" style="padding:10px 14px;color:var(--amber)">TOTALS</td>
      <td class="td-mono" style="padding:10px 14px;color:#fff"></td>
      <td class="td-mono" style="padding:10px 14px;color:#fff">${totHours.toFixed(2)}</td>
      <td class="td-mono" style="padding:10px 14px;color:#fff">$${totGross.toFixed(2)}</td>
      <td class="td-mono" style="padding:10px 14px;color:#fff">$${totSS.toFixed(2)}</td>
      <td class="td-mono" style="padding:10px 14px;color:#fff">$${totMed.toFixed(2)}</td>
      <td class="td-mono" style="padding:10px 14px;color:#fff">$${totAL.toFixed(2)}</td>
      <td class="td-mono" style="padding:10px 14px;color:#f87171">$${totTax.toFixed(2)}</td>
      <td class="td-mono" style="padding:10px 14px;color:#4ade80">$${totNet.toFixed(2)}</td>
    </tr>`;

  // Run history
  const runEl = document.getElementById('ytdRunHistory');
  if (runs.length) {
    runEl.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Pay Period</th><th>Employees</th><th>Total Net</th><th>Date</th></tr></thead>
          <tbody>${runs.map(r => `
            <tr>
              <td style="font-size:12px;font-weight:600">${r.payPeriod||'Payroll Run'}</td>
              <td class="td-mono">${r.empCount}</td>
              <td class="td-mono text-green">$${parseFloat(r.totalNet||0).toFixed(2)}</td>
              <td class="td-muted td-mono">${r.payDate||r.date||'—'}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  } else {
    runEl.innerHTML = '<div class="empty-msg">No payroll runs yet</div>';
  }
}

function renderW2Checklist() {
  const items = [
    { done: true,  text: 'Employee names and SSNs on file' },
    { done: true,  text: 'Gross wages tracked (Box 1)' },
    { done: true,  text: 'Social Security wages (Box 3)' },
    { done: true,  text: 'Medicare wages (Box 5)' },
    { done: false, text: 'Social Security tips (Box 7) — verify cash tips' },
    { done: false, text: 'Federal income tax withheld (Box 2) — add federal withholding' },
    { done: true,  text: 'State wages tracked (Box 16)' },
    { done: true,  text: 'Alabama state tax withheld (Box 17)' },
    { done: false, text: 'EIN / Employer ID configured in Settings' },
    { done: false, text: 'W-2 forms ordered (order by January 15)' },
  ];
  return items.map(item => `
    <div style="display:flex;align-items:flex-start;gap:10px;padding:7px 0;border-bottom:1px solid var(--border);font-size:12px">
      <span style="color:${item.done?'#4ade80':'#f87171'};font-size:14px;line-height:1.4">${item.done?'✓':'○'}</span>
      <span style="color:${item.done?'var(--text)':'var(--text-muted)'}">${item.text}</span>
    </div>`).join('');
}

async function exportYTDCSV() {
  const employees = await getAllEmployees();
  const rows = [
    ['Name','Role','Checks','YTD Hours','YTD Gross','YTD SS Tax','YTD Medicare','YTD AL Tax','YTD Total Tax','YTD Net']
  ];

  const checks = await getChecks({});
  const empTax = {};
  for (const c of checks) {
    if (c.status==='void') continue;
    if (!empTax[c.empId]) empTax[c.empId] = { ss:0, med:0, al:0 };
    for (const t of (c.taxes||[])) {
      if (t.name.includes('Social')) empTax[c.empId].ss  += parseFloat(t.amount)||0;
      if (t.name.includes('Medicare')) empTax[c.empId].med += parseFloat(t.amount)||0;
      if (t.name.includes('Alabama')) empTax[c.empId].al  += parseFloat(t.amount)||0;
    }
  }

  employees.forEach(e => {
    const b = empTax[e.id] || { ss:0, med:0, al:0 };
    rows.push([
      e.name, e.role||'',
      e.checkCount||0,
      parseFloat(e.ytdHours||0).toFixed(2),
      parseFloat(e.ytdGross||0).toFixed(2),
      b.ss.toFixed(2), b.med.toFixed(2), b.al.toFixed(2),
      parseFloat(e.ytdTaxes||0).toFixed(2),
      parseFloat(e.ytdNet||0).toFixed(2),
    ]);
  });

  const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `TheStation_YTD_${TAX_YEAR}.csv`;
  a.click();
  showToast('YTD report exported', 'success');
  await logAudit('system', `Exported YTD CSV for ${TAX_YEAR}`, '');
}

function printYTDReport() {
  window.print();
  logAudit('print', `Printed YTD W-2 prep report for ${TAX_YEAR}`, '');
}
