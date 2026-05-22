// ═══════════════════════════════════════
//  PDF Parser — 7shifts Payroll Format
// ═══════════════════════════════════════

async function parsePDF(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const employees = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map(item => item.str).join(' ');
    const emp = parseEmployeePage(text, i);
    employees.push(emp);
  }
  return employees;
}

function parseEmployeePage(text, pageNum) {
  const emp = {
    page: pageNum,
    name: '',
    address: '',
    address2: '',
    ssn: '',
    netPay: '',
    grossPay: '',
    taxesWithheld: '',
    payPeriod: '',
    payDate: '',
    totalHours: '',
    earnings: [],
    taxes: [],
    memo: '',
    writtenAmount: '',
  };

  // ── Name (appears near Pay summary block) ──
  const namePatterns = [
    /Pay summary\s+([\w\s\-\.\'\,]+?)\s+XXX-XX/i,
    /([A-Z][a-z]+(?:\s+[A-Z][a-z\-\'\.]+){1,3})\s+XXX-XX-\d{4}/,
    /(\w+\s+\w+(?:\s+-\s+\w+)?)\s+\d+\.\d{2}\s+.*?Net pay/i,
  ];
  for (const p of namePatterns) {
    const m = text.match(p);
    if (m && m[1] && m[1].trim().length > 2) {
      emp.name = m[1].trim();
      break;
    }
  }

  // ── SSN ──
  const ssnM = text.match(/XXX-XX-(\d{4})/);
  if (ssnM) emp.ssn = `XXX-XX-${ssnM[1]}`;

  // ── Net / Gross / Taxes ──
  const netM   = text.match(/Net pay\s+\$?([\d,]+\.\d{2})/i);
  const grossM = text.match(/Gross earnings\s+\$?([\d,]+\.\d{2})/i);
  const taxM   = text.match(/Employee taxes withheld\s+\$?([\d,]+\.\d{2})/i);
  if (netM)   emp.netPay        = netM[1].replace(/,/g,'');
  if (grossM) emp.grossPay      = grossM[1].replace(/,/g,'');
  if (taxM)   emp.taxesWithheld = taxM[1].replace(/,/g,'');

  // ── Pay period / date / hours ──
  const periodM = text.match(/Pay period:\s*([\d\/\-]+\s*[-–]\s*[\d\/\-]+)/i);
  const dateM   = text.match(/Pay date:\s*([\d\/\-]+)/i);
  const hoursM  = text.match(/Total hours:\s*([\d\.]+)/i);
  if (periodM) emp.payPeriod  = periodM[1].trim();
  if (dateM)   emp.payDate    = dateM[1].trim();
  if (hoursM)  emp.totalHours = hoursM[1];

  // ── Address ──
  const addrM = text.match(/(\d+\s+[\w\s]+(?:drive|rd|road|street|ave|avenue|blvd|lane|ln|ct|circle|dr|way|st|estates|hwy|highway|apt\s+\d+)[^,\n]+)/i);
  if (addrM) emp.address = addrM[1].trim();
  const cityM = text.match(/((?:Phenix City|Columbus|Smiths Station|[A-Za-z\s]+),?\s+(?:AL|GA|FL|TN|MS)\s+\d{5})/i);
  if (cityM) emp.address2 = cityM[1].trim();

  // ── Written amount ──
  const writtenM = text.match(/([A-Z][a-z\-\s]+? and \d+ (?:cents?|\/100))/i);
  if (writtenM) emp.writtenAmount = writtenM[1].trim();

  // ── Earnings lines ──
  const earnRx = /Hourly\s*\(Regular\)\s+([\w\s]+?)\s+\$([\d\.]+)\s+([\d\.]+)\s+\$([\d\.]+)/g;
  let em;
  while ((em = earnRx.exec(text)) !== null) {
    emp.earnings.push({ type: `Regular (${em[1].trim()})`, rate: em[2], hours: em[3], amount: em[4] });
  }
  const otM = text.match(/Overtime\s+[\w]+\s+\$([\d\.]+)\s+([\d\.]+)\s+\$([\d\.]+)/);
  if (otM) emp.earnings.push({ type: 'Overtime', rate: otM[1], hours: otM[2], amount: otM[3] });
  const tipsM = text.match(/Cash tips[\s—\-]+—[\s—\-]+\$([\d\.]+)/);
  if (tipsM) emp.earnings.push({ type: 'Cash Tips', rate: '—', hours: '—', amount: tipsM[1] });

  // ── Tax lines ──
  const ssM  = text.match(/Social Security Tax\s+\$([\d\.]+)/);
  const medM = text.match(/Medicare\s+\$([\d\.]+)/);
  const alM  = text.match(/Alabama State Tax\s+\$([\d\.]+)/);
  if (ssM)  emp.taxes.push({ name: 'Social Security',   amount: ssM[1] });
  if (medM) emp.taxes.push({ name: 'Medicare',           amount: medM[1] });
  if (alM)  emp.taxes.push({ name: 'Alabama State Tax', amount: alM[1] });

  // ── Memo ──
  emp.memo = emp.payPeriod ? `Payroll ${emp.payPeriod}` : 'Payroll';

  return emp;
}

// ── Number → Written Words ──
function numberToWords(n) {
  if (!n) return '';
  const num   = parseFloat(n);
  const dollars = Math.floor(num);
  const cents   = Math.round((num - dollars) * 100);
  const ones    = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine',
                   'Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen',
                   'Seventeen','Eighteen','Nineteen'];
  const tens_   = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];

  function chunk(n) {
    if (n === 0) return '';
    if (n < 20)  return ones[n] + ' ';
    if (n < 100) return tens_[Math.floor(n/10)] + (n%10 ? '-'+ones[n%10] : '') + ' ';
    return ones[Math.floor(n/100)] + ' Hundred ' + chunk(n % 100);
  }

  let words = '';
  if (dollars >= 1000000) words += chunk(Math.floor(dollars/1000000)) + 'Million ';
  if (dollars >= 1000)    words += chunk(Math.floor((dollars%1000000)/1000)) + 'Thousand ';
  words += chunk(dollars % 1000);
  words = words.trim() || 'Zero';
  return `${words} and ${cents.toString().padStart(2,'0')}/100`;
}
