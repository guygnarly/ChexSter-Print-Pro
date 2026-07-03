// ═══════════════════════════════════════
//  Database Layer — Firestore Operations
// ═══════════════════════════════════════

// ── Settings ──
async function getSettings() {
  const doc = await db.collection('settings').doc('company').get();
  return doc.exists ? doc.data() : getDefaultSettings();
}

async function saveSettings(data) {
  await db.collection('settings').doc('company').set(data, { merge: true });
  AppState.settings = { ...AppState.settings, ...data };
  showToast('Settings saved', 'success');
}

function getDefaultSettings() {
  return {
    companyName:  'Check Chaser LLC / The Station',
    companyAddr1: '7633 Lee Rd 240, Ste A',
    companyAddr2: 'Phenix City, AL 36870',
    companyPhone: '(334) 384-9021',
    bankName:     '',
    bankCity:     '',
    routingNum:   '',
    accountNum:   '',
    fractionCode: '',
    nextCheckNum: 10001,
    defaultMemo:  'Payroll',
    signatoryName:'',
  };
}

// ── Check Number ──
async function getNextCheckNum() {
  const s = await getSettings();
  return s.nextCheckNum || 10001;
}

async function reserveCheckNumbers(count) {
  const current = await getNextCheckNum();
  const nextNum = current + count;
  await db.collection('settings').doc('company').set(
    { nextCheckNum: nextNum }, { merge: true }
  );
  if (AppState && AppState.settings) {
    AppState.settings.nextCheckNum = nextNum;
  }
  return current; // first number in the reserved range
}

// ── Employees ──
async function getAllEmployees() {
  const snap = await db.collection('employees').orderBy('name').get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function getEmployee(id) {
  const doc = await db.collection('employees').doc(id).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

async function upsertEmployee(data) {
  // Match by name (normalized)
  const key = data.name.trim().toLowerCase().replace(/\s+/g, '_');
  const ref  = db.collection('employees').doc(key);
  const doc  = await ref.get();

  if (doc.exists) {
    await ref.set({ ...doc.data(), ...data, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
  } else {
    await ref.set({
      ...data,
      id: key,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      ytdGross:  0,
      ytdTaxes:  0,
      ytdNet:    0,
      ytdHours:  0,
      checkCount: 0,
    });
  }
  return key;
}

async function saveEmployee(id, data) {
  await db.collection('employees').doc(id).set(
    { ...data, updatedAt: firebase.firestore.FieldValue.serverTimestamp() },
    { merge: true }
  );
}

async function updateEmployeeYTD(empId, netPay, grossPay, taxes, hours) {
  await db.collection('employees').doc(empId).update({
    ytdGross:  firebase.firestore.FieldValue.increment(parseFloat(grossPay) || 0),
    ytdTaxes:  firebase.firestore.FieldValue.increment(parseFloat(taxes)    || 0),
    ytdNet:    firebase.firestore.FieldValue.increment(parseFloat(netPay)   || 0),
    ytdHours:  firebase.firestore.FieldValue.increment(parseFloat(hours)    || 0),
    checkCount:firebase.firestore.FieldValue.increment(1),
    lastPayDate: firebase.firestore.FieldValue.serverTimestamp(),
  });
}

// ── Checks ──
async function saveCheck(data) {
  const ref = await db.collection('checks').add({
    ...data,
    status:    data.status || 'issued',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
  });
  return ref.id;
}

async function getChecks(filters = {}) {
  let q = db.collection('checks').orderBy('createdAt', 'desc');
  if (filters.status) q = q.where('status', '==', filters.status);
  if (filters.empId)  q = q.where('empId',  '==', filters.empId);
  if (filters.limit)  q = q.limit(filters.limit);
  const snap = await q.get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function getCheck(id) {
  const doc = await db.collection('checks').doc(id).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

async function voidCheck(id, reason) {
  const check = await getCheck(id);
  if (!check) return;
  await db.collection('checks').doc(id).update({ status: 'void', voidReason: reason, voidedAt: firebase.firestore.FieldValue.serverTimestamp() });
  // Reverse YTD
  await db.collection('employees').doc(check.empId).update({
    ytdGross:  firebase.firestore.FieldValue.increment(-(parseFloat(check.grossPay) || 0)),
    ytdTaxes:  firebase.firestore.FieldValue.increment(-(parseFloat(check.taxesWithheld) || 0)),
    ytdNet:    firebase.firestore.FieldValue.increment(-(parseFloat(check.netPay) || 0)),
    ytdHours:  firebase.firestore.FieldValue.increment(-(parseFloat(check.totalHours) || 0)),
    checkCount:firebase.firestore.FieldValue.increment(-1),
  });
  await logAudit('void', `Check #${check.checkNum} voided for ${check.empName}`, reason);
  showToast(`Check #${check.checkNum} voided`, 'info');
}

async function updateCheckStatus(id, status) {
  await db.collection('checks').doc(id).update({ status, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
}

// ── Payroll Runs ──
async function savePayrollRun(data) {
  const ref = await db.collection('payrollRuns').add({
    ...data,
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
  });
  return ref.id;
}

async function getPayrollRuns() {
  const snap = await db.collection('payrollRuns').orderBy('createdAt', 'desc').limit(20).get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ── Audit Log ──
async function logAudit(type, action, detail = '') {
  await db.collection('auditLog').add({
    type, action, detail,
    user: auth.currentUser?.email || 'system',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
  });
}

async function getAuditLog(limitN = 50) {
  const snap = await db.collection('auditLog')
    .orderBy('createdAt', 'desc')
    .limit(limitN)
    .get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ── Dashboard Stats ──
async function getDashboardStats() {
  const [checks, employees, runs] = await Promise.all([
    db.collection('checks').where('status','!=','void').get(),
    db.collection('employees').get(),
    db.collection('payrollRuns').orderBy('createdAt','desc').limit(5).get(),
  ]);

  let totalNet = 0, totalGross = 0;
  checks.forEach(d => {
    const c = d.data();
    totalNet   += parseFloat(c.netPay)    || 0;
    totalGross += parseFloat(c.grossPay)  || 0;
  });

  return {
    checkCount:   checks.size,
    empCount:     employees.size,
    totalNet:     totalNet.toFixed(2),
    totalGross:   totalGross.toFixed(2),
    recentRuns:   runs.docs.map(d => ({ id: d.id, ...d.data() })),
  };
}
