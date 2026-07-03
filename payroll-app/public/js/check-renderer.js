// ═══════════════════════════════════════
//  Check Renderer
// ═══════════════════════════════════════

function renderCheckHTML(emp, checkNum, settings, options) {
  const s = settings || AppState.settings;
  const opts = options || {};
  const writtenAmt = emp.writtenAmount || numberToWords(emp.netPay);
  const displayDate = emp.payDate || new Date().toLocaleDateString('en-US');
  const netFormatted = emp.netPay
    ? parseFloat(emp.netPay).toLocaleString('en-US', {minimumFractionDigits:2})
    : '0.00';
  const grossFormatted = emp.grossPay
    ? parseFloat(emp.grossPay).toLocaleString('en-US', {minimumFractionDigits:2})
    : '0.00';
  const taxFormatted = emp.taxesWithheld
    ? parseFloat(emp.taxesWithheld).toLocaleString('en-US', {minimumFractionDigits:2})
    : '0.00';

  const checkNumPadded = String(checkNum).padStart(5, '0');
  const routingFmt = s.routingNum || 'XXXXXXXXX';
  const accountFmt = (s.accountNum || 'XXXXXXXXXX').padStart(10, '0');

  const earningRows = emp.earnings.map(e =>
    `<tr><td>${e.type}</td><td>${e.hours}</td><td>$${e.amount}</td></tr>`
  ).join('');

  const taxRows = emp.taxes.map(t =>
    `<tr><td>${t.name}</td><td>$${t.amount}</td></tr>`
  ).join('');

  return `
<div class="check-wrapper">

  <!-- ═══ CHECK FACE ═══ -->
  <div class="check-face">
    <div class="check-marble"></div>
    <div class="check-security-bar"></div>
    ${opts.printVoid ? `<div class="check-void-overlay">VOID</div>` : ''}
    <div class="check-inner">

      <div class="check-row1">
        <div>
          <div class="check-company-name">${esc(s.companyName)}</div>
          <div class="check-company-addr">
            ${esc(s.companyAddr1)}<br>
            ${esc(s.companyAddr2)}<br>
            ${esc(s.companyPhone)}
          </div>
        </div>
        <div class="check-bank-block">
          <div class="check-bank-name">${esc(s.bankName || 'Wells Fargo Bank, N.A.')}</div>
          <div class="check-bank-addr">${esc(s.bankCity || 'CITY, STATE')}</div>
          <div class="check-fraction">${esc(s.fractionCode || 'XX-XXXX/XXXX')}</div>
        </div>
        <div>
          <div class="check-num">${checkNumPadded}</div>
        </div>
      </div>

      <div class="check-date-line">
        <span class="check-date-label">DATE</span>
        <strong>${displayDate}</strong>
      </div>

      <div class="check-payto-row">
        <div class="check-payto-label">PAY TO THE<br>ORDER OF</div>
        <div class="check-payto-name">${esc(emp.name) || '________________________________'}</div>
        <div class="check-amount-box">$${netFormatted}</div>
      </div>

      <div class="check-written-row">
        <div class="check-written">${esc(writtenAmt) || '________________________________'}</div>
        <div class="check-dollars-label">DOLLARS</div>
      </div>

      <div class="check-memo-sig">
        <div class="check-memo-block">
          <div class="check-field-label">Memo</div>
          <div class="check-memo-text">${esc(emp.memo)}</div>
        </div>
        <div class="check-sig-block">
          <div class="check-field-label">Authorized Signature</div>
          <div class="check-sig-name">${esc(s.signatoryName || '')}</div>
        </div>
      </div>

      <div class="check-micr">
        A${routingFmt}A&nbsp;&nbsp;&nbsp;&nbsp;${accountFmt}C&nbsp;&nbsp;&nbsp;&nbsp;C${checkNumPadded}C
      </div>

    </div>
  </div>

  <!-- ═══ EARNINGS STUB ═══ -->
  <div class="check-stub1">
    <div class="stub-header">
      <span>${esc(emp.name)} — Pay Period: ${esc(emp.payPeriod)}</span>
      <span>Check #${checkNumPadded} &nbsp;|&nbsp; Pay Date: ${esc(displayDate)}</span>
    </div>
    <div class="stub-body">
      <div class="stub-earnings-grid">
        <div>
          <div class="stub-section-title">Earnings</div>
          <table class="stub-tbl">
            <tr><td><b>Description</b></td><td><b>Hrs</b></td><td style="text-align:right"><b>Amount</b></td></tr>
            ${earningRows || '<tr><td colspan="3" style="color:#999">No earnings data</td></tr>'}
          </table>
        </div>
        <div>
          <div class="stub-section-title">Taxes Withheld</div>
          <table class="stub-tbl">
            <tr><td><b>Description</b></td><td style="text-align:right"><b>Amount</b></td></tr>
            ${taxRows || '<tr><td colspan="2" style="color:#999">No tax data</td></tr>'}
          </table>
        </div>
      </div>
    </div>
    <div class="stub-summary-bar">
      <div class="stub-sum-item">
        <div class="sl">Gross Pay</div>
        <div class="sv">$${grossFormatted}</div>
      </div>
      <div class="stub-sum-item">
        <div class="sl">Taxes Withheld</div>
        <div class="sv red">-$${taxFormatted}</div>
      </div>
      <div class="stub-sum-item">
        <div class="sl">Net Pay</div>
        <div class="sv">$${netFormatted}</div>
      </div>
      <div class="stub-sum-item">
        <div class="sl">Total Hours</div>
        <div class="sv blue">${emp.totalHours || '—'}</div>
      </div>
    </div>
  </div>

  <!-- ═══ EMPLOYEE DETAIL STUB ═══ -->
  <div class="check-stub2">
    <div class="stub2-header">
      <div>
        <div class="stub2-name">${esc(emp.name)}</div>
        <div class="stub2-detail">${esc(emp.address)} &nbsp; ${esc(emp.address2)}</div>
      </div>
      <div style="text-align:right;font-size:10px;color:#666">
        SSN: ${esc(emp.ssn)}<br>
        Check #${checkNumPadded}
      </div>
    </div>
    <div class="stub2-grid">
      <div class="stub2-field"><label>Pay Period</label><div class="val">${esc(emp.payPeriod)}</div></div>
      <div class="stub2-field"><label>Pay Date</label><div class="val">${esc(displayDate)}</div></div>
      <div class="stub2-field"><label>Total Hours</label><div class="val">${emp.totalHours || '—'}</div></div>
      <div class="stub2-field"><label>Gross Earnings</label><div class="val">$${grossFormatted}</div></div>
      <div class="stub2-field"><label>Taxes Withheld</label><div class="val">$${taxFormatted}</div></div>
      <div class="stub2-field"><label>Net Pay</label><div class="val big">$${netFormatted}</div></div>
    </div>
  </div>

</div>`;
}

function esc(s) {
  if (!s) return '';
  return String(s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function openPrintWindow(checksHTML) {
  const w = window.open('', '_blank');
  w.document.write(`<!DOCTYPE html><html><head>
    <meta charset="UTF-8">
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="${window.location.origin}/css/app.css">
    <style>
      @font-face {
        font-family: 'MICR Encoding';
        src: url('${window.location.origin}/fonts/micr-e13b.ttf') format('truetype');
        font-weight: normal;
        font-style: normal;
      }
      *{box-sizing:border-box;margin:0;padding:0}
      body{font-family:'IBM Plex Sans',sans-serif;background:white}
      @page{size:letter;margin:0}
      .check-wrapper{page-break-after:always;width:816px}
      .check-wrapper:last-child{page-break-after:avoid}
    </style>
  </head><body>
    ${checksHTML}
    <script>window.onload=()=>{window.print();}<\/script>
  </body></html>`);
  w.document.close();
}
