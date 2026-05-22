// ═══════════════════════════════════════
//  Dashboard Page
// ═══════════════════════════════════════

async function renderDashboard() {
  const el = document.getElementById('page-dashboard');
  el.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Dashboard</div>
        <div class="page-sub">The Station Payroll Overview — ${new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" onclick="navigate('print')">
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z"/></svg>
          New Payroll Run
        </button>
      </div>
    </div>

    <div class="stats-grid" id="dashStats">
      <div class="stat-card"><div class="stat-label">Loading…</div><div class="stat-value">—</div></div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
      <div class="card">
        <div class="card-title">Recent Payroll Runs</div>
        <div id="recentRuns"><div class="empty-msg">Loading…</div></div>
      </div>
      <div class="card">
        <div class="card-title">Recent Checks</div>
        <div id="recentChecks"><div class="empty-msg">Loading…</div></div>
      </div>
    </div>`;

  // Load stats async
  try {
    const stats = await getDashboardStats();
    const recentChecks = await getChecks({ limit: 6 });

    document.getElementById('dashStats').innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total Checks Issued</div>
        <div class="stat-value">${stats.checkCount}</div>
        <div class="stat-sub">This tax year</div>
      </div>
      <div class="stat-card green">
        <div class="stat-label">Total Net Payroll</div>
        <div class="stat-value">$${parseFloat(stats.totalNet).toLocaleString('en-US',{minimumFractionDigits:2})}</div>
        <div class="stat-sub">YTD issued</div>
      </div>
      <div class="stat-card blue">
        <div class="stat-label">Total Gross</div>
        <div class="stat-value">$${parseFloat(stats.totalGross).toLocaleString('en-US',{minimumFractionDigits:2})}</div>
        <div class="stat-sub">Before taxes</div>
      </div>
      <div class="stat-card purple">
        <div class="stat-label">Active Employees</div>
        <div class="stat-value">${stats.empCount}</div>
        <div class="stat-sub">On file</div>
      </div>`;

    // Recent runs
    if (stats.recentRuns.length) {
      document.getElementById('recentRuns').innerHTML = stats.recentRuns.map(r => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border)">
          <div>
            <div style="font-size:13px;font-weight:600">${r.payPeriod || 'Payroll Run'}</div>
            <div style="font-size:11px;color:var(--text-muted)">${r.empCount} employees · ${r.date || ''}</div>
          </div>
          <div style="font-family:var(--mono);font-size:13px;color:#4ade80">$${parseFloat(r.totalNet||0).toLocaleString('en-US',{minimumFractionDigits:2})}</div>
        </div>`).join('');
    } else {
      document.getElementById('recentRuns').innerHTML = '<div class="empty-msg">No payroll runs yet</div>';
    }

    // Recent checks
    if (recentChecks.length) {
      document.getElementById('recentChecks').innerHTML = recentChecks.map(c => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)">
          <div>
            <div style="font-size:12px;font-weight:600">${c.empName}</div>
            <div style="font-size:11px;color:var(--text-muted)">Check #${c.checkNum} · ${c.payDate||''}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <span class="badge badge-${c.status}">${c.status}</span>
            <span style="font-family:var(--mono);font-size:12px;color:#e2e8f0">$${parseFloat(c.netPay||0).toFixed(2)}</span>
          </div>
        </div>`).join('');
    } else {
      document.getElementById('recentChecks').innerHTML = '<div class="empty-msg">No checks yet. <a onclick="navigate(\'print\')" style="color:var(--amber);cursor:pointer">Print your first check →</a></div>';
    }
  } catch(e) {
    console.error(e);
  }
}
