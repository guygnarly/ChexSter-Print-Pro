// ═══════════════════════════════════════
//  Audit Log Page
// ═══════════════════════════════════════

async function renderAuditPage() {
  const el = document.getElementById('page-audit');
  el.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Audit Log</div>
        <div class="page-sub">Complete history of all system actions</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost" onclick="renderAuditPage()">↺ Refresh</button>
      </div>
    </div>

    <div class="card">
      <div id="auditLogList"><div class="empty-msg">Loading…</div></div>
    </div>`;

  try {
    const logs = await getAuditLog(100);
    const container = document.getElementById('auditLogList');
    if (!logs.length) {
      container.innerHTML = '<div class="empty-msg">No audit entries yet</div>';
      return;
    }
    container.innerHTML = logs.map(log => {
      const iconMap = {
        print:    { cls: 'print',    icon: '<svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z"/></svg>' },
        void:     { cls: 'void',     icon: '<svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>' },
        employee: { cls: 'employee', icon: '<svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' },
        system:   { cls: 'system',   icon: '<svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>' },
      };
      const ic = iconMap[log.type] || iconMap.system;
      const ts = log.createdAt?.toDate ? log.createdAt.toDate().toLocaleString('en-US') : '—';
      return `
      <div class="audit-item">
        <div class="audit-icon ${ic.cls}">${ic.icon}</div>
        <div class="audit-text">
          <div class="audit-action">${log.action}</div>
          <div class="audit-detail">${log.detail || ''} · ${log.user}</div>
        </div>
        <div class="audit-time">${ts}</div>
      </div>`;
    }).join('');
  } catch(e) {
    document.getElementById('auditLogList').innerHTML =
      `<div class="empty-msg">Error loading audit log: ${e.message}</div>`;
  }
}
