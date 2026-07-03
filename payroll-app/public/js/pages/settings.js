// ═══════════════════════════════════════
//  Settings Page
// ═══════════════════════════════════════

async function renderSettingsPage() {
  let s = AppState.settings;
  try {
    s = await getSettings();
    AppState.settings = s;
  } catch (err) {
    console.error("Failed to load latest settings from Firestore:", err);
    showToast("Error loading latest settings: " + err.message, "error");
  }

  const el = document.getElementById('page-settings');
  el.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Settings</div>
        <div class="page-sub">Company info, bank details, and check configuration</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" onclick="saveAllSettings()">Save All Settings</button>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start">

      <!-- Company Info -->
      <div class="card">
        <div class="card-title">Company Information</div>
        <div class="form-group"><label class="form-label">Company Name</label>
          <input class="form-input" id="s-companyName" value="${s.companyName||''}"></div>
        <div class="form-group"><label class="form-label">Address Line 1</label>
          <input class="form-input" id="s-companyAddr1" value="${s.companyAddr1||''}"></div>
        <div class="form-group"><label class="form-label">City, State ZIP</label>
          <input class="form-input" id="s-companyAddr2" value="${s.companyAddr2||''}"></div>
        <div class="form-group"><label class="form-label">Phone</label>
          <input class="form-input" id="s-companyPhone" value="${s.companyPhone||''}"></div>
        <div class="form-group"><label class="form-label">EIN (Employer ID)</label>
          <input class="form-input" id="s-ein" value="${s.ein||''}" placeholder="XX-XXXXXXX">
          <div class="form-hint">Required for W-2 forms (Box b)</div>
        </div>
      </div>

      <!-- Bank Info -->
      <div class="card">
        <div class="card-title">Bank & Account Information</div>
        <div class="form-group"><label class="form-label">Bank Name</label>
          <input class="form-input" id="s-bankName" value="${s.bankName||''}" placeholder="e.g. First Bank of Alabama"></div>
        <div class="form-group"><label class="form-label">Bank City, State</label>
          <input class="form-input" id="s-bankCity" value="${s.bankCity||''}" placeholder="e.g. Columbus, GA"></div>
        <div class="form-grid">
          <div class="form-group"><label class="form-label">ABA Routing Number</label>
            <input class="form-input" id="s-routingNum" value="${s.routingNum||''}" placeholder="9 digits" maxlength="9">
            <div class="form-hint">9-digit routing number</div>
          </div>
          <div class="form-group"><label class="form-label">Account Number</label>
            <input class="form-input" id="s-accountNum" value="${s.accountNum||''}" placeholder="Up to 17 digits" type="password">
            <div class="form-hint">Stored securely</div>
          </div>
        </div>
        <div class="form-group"><label class="form-label">Fraction Code</label>
          <input class="form-input" id="s-fractionCode" value="${s.fractionCode||''}" placeholder="e.g. 11-5678/1234">
          <div class="form-hint">Bank fraction code (top right of check)</div>
        </div>
      </div>

      <!-- Check Config -->
      <div class="card">
        <div class="card-title">Check Configuration</div>
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Next Check Number</label>
            <input class="form-input" id="s-nextCheckNum" type="number" value="${s.nextCheckNum||10001}">
            <div class="form-hint">Auto-increments with each run</div>
          </div>
          <div class="form-group"><label class="form-label">Default Memo</label>
            <input class="form-input" id="s-defaultMemo" value="${s.defaultMemo||'Payroll'}"></div>
        </div>
        <div class="form-group"><label class="form-label">Authorized Signatory Name</label>
          <input class="form-input" id="s-signatoryName" value="${s.signatoryName||''}" placeholder="Printed under signature line">
        </div>
        <div class="form-group"><label class="form-label">Check Paper Layout</label>
          <select class="form-select" id="s-layout">
            <option value="top" ${s.layout==='top'?'selected':''}>Check on Top (DocuGard standard)</option>
            <option value="middle" ${s.layout==='middle'?'selected':''}>Check in Middle</option>
          </select>
        </div>
      </div>

      <!-- Danger Zone -->
      <div class="card" style="border-color:#7f1d1d">
        <div class="card-title" style="color:#f87171">Danger Zone</div>
        <p style="font-size:12px;color:var(--text-muted);margin-bottom:16px">
          These actions are irreversible. Proceed with caution.
        </p>
        <div style="display:flex;flex-direction:column;gap:10px">
          <button class="btn btn-danger btn-sm" onclick="confirmResetYTD()">
            Reset All YTD Totals (New Tax Year)
          </button>
          <button class="btn btn-danger btn-sm" onclick="confirmClearChecks()">
            Clear Entire Check Register
          </button>
        </div>
        <div style="margin-top:12px;font-size:11px;color:var(--text-dim)">
          App Version ${APP_VERSION} · Tax Year ${TAX_YEAR}
        </div>
      </div>
    </div>`;
}

async function saveAllSettings() {
  const saveBtn = document.querySelector('#page-settings .btn-primary');
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';
  }

  try {
    const data = {
      companyName:   document.getElementById('s-companyName').value.trim(),
      companyAddr1:  document.getElementById('s-companyAddr1').value.trim(),
      companyAddr2:  document.getElementById('s-companyAddr2').value.trim(),
      companyPhone:  document.getElementById('s-companyPhone').value.trim(),
      ein:           document.getElementById('s-ein').value.trim(),
      bankName:      document.getElementById('s-bankName').value.trim(),
      bankCity:      document.getElementById('s-bankCity').value.trim(),
      routingNum:    document.getElementById('s-routingNum').value.trim(),
      accountNum:    document.getElementById('s-accountNum').value.trim(),
      fractionCode:  document.getElementById('s-fractionCode').value.trim(),
      nextCheckNum:  parseInt(document.getElementById('s-nextCheckNum').value)||10001,
      defaultMemo:   document.getElementById('s-defaultMemo').value.trim(),
      signatoryName: document.getElementById('s-signatoryName').value.trim(),
      layout:        document.getElementById('s-layout').value,
    };
    await saveSettings(data);
    await logAudit('system', 'Settings updated', '');
  } catch (error) {
    console.error('Failed to save settings:', error);
    showToast('Failed to save settings: ' + error.message, 'error');
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save All Settings';
    }
  }
}

async function confirmResetYTD() {
  const input = prompt(`Type "RESET ${TAX_YEAR}" to confirm resetting all YTD totals for a new tax year:`);
  if (input !== `RESET ${TAX_YEAR}`) return showToast('Cancelled', 'info');
  
  try {
    showToast('Resetting YTD totals…', 'info');
    const employees = await getAllEmployees();
    for (const emp of employees) {
      await db.collection('employees').doc(emp.id).update({
        ytdGross: 0, ytdTaxes: 0, ytdNet: 0, ytdHours: 0, checkCount: 0,
      });
    }
    await logAudit('system', `YTD totals reset for new tax year`, `${employees.length} employees reset`);
    showToast(`YTD totals reset for all ${employees.length} employees`, 'success');
  } catch (error) {
    console.error('Failed to reset YTD totals:', error);
    showToast('Failed to reset YTD totals: ' + error.message, 'error');
  }
}

async function confirmClearChecks() {
  if (prompt('Type "CLEAR" to delete the entire check register:') !== 'CLEAR') return showToast('Cancelled', 'info');
  
  try {
    showToast('Clearing check register…', 'info');
    const snap = await db.collection('checks').get();
    const batch = db.batch();
    snap.docs.forEach(d => batch.delete(d.ref));
    await batch.commit();
    await logAudit('system', 'Entire check register cleared', `${snap.size} checks deleted`);
    showToast('Check register cleared', 'info');
  } catch (error) {
    console.error('Failed to clear check register:', error);
    showToast('Failed to clear check register: ' + error.message, 'error');
  }
}
