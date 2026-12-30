/* Writes the payslip PDF directly, so no PDF library is needed. */
import { MONTHS } from './utils.js';
import { employeeById, netPay } from '../store/engine.js';

export function buildPayslipPdf(run, l) {
  const e = employeeById(l.empId),
    [y, m] = run.month.split('-'),
    o = [];
  const cl = (s) =>
    String(s)
      .replace(/[^\x20-\x7e]/g, (c) => ({ '—': '-', '–': '-', '’': "'" })[c] || '?')
      .replace(/[\\()]/g, '\\$&');
  const num = (n) => (n < 0 ? '-' : '') + Math.abs(Math.round(n)).toLocaleString('en-IN');
  const wd = (s, z) =>
    ([...s].reduce((t, c) => t + (c === ',' ? 278 : c === '-' ? 333 : 556), 0) * z) / 1000;
  const tx = (x, yy, s, z = 10, b = 0, c = '0.04 0.08 0.2') =>
      o.push(`BT /F${b ? 2 : 1} ${z} Tf ${c} rg ${x} ${yy} Td (${cl(s)}) Tj ET`),
    rt = (yy, n, z = 10, b = 0) => tx((545 - wd(num(n), z)).toFixed(1), yy, num(n), z, b),
    ln = (yy, c = '0.85 0.88 0.95') => o.push(`${c} RG 0.8 w 50 ${yy} m 545 ${yy} l S`);
  o.push('0.043 0.122 0.361 rg 0 770 595 72 re f');
  tx(50, 808, 'ANS OCEANVERSE TECHNOLOGIES PVT. LTD.', 15, 1, '1 1 1');
  tx(
    50,
    788,
    'Innovate - Build - Connect - Grow   |   Miyapur, Hyderabad 500049',
    9,
    0,
    '0.8 0.87 1',
  );
  tx(50, 738, `Payslip for ${MONTHS[m - 1]} ${y}`, 16, 1);
  if (run.status !== 'published') tx(400, 738, 'DRAFT - NOT RELEASED', 10, 1, '0.79 0.16 0.23');
  let q = 710;
  [
    ['Employee', e.name, 'Employee ID', e.code],
    ['Designation', e.desig, 'Department', e.dept],
    ['Paid days', `${l.paid} of ${l.tw}`, 'Loss of pay days', l.lop || 0],
  ].forEach((r) => {
    tx(50, q, r[0], 9, 0, '0.36 0.4 0.53');
    tx(130, q, r[1], 10, 1);
    tx(320, q, r[2], 9, 0, '0.36 0.4 0.53');
    tx(410, q, r[3], 10, 1);
    q -= 20;
  });
  const sec = (t, rows, tl, tv) => {
    q -= 14;
    tx(50, q, t, 11, 1);
    tx(478, q, 'Amount (INR)', 9.5, 1);
    q -= 8;
    ln(q, '0.04 0.36 0.96');
    rows.forEach(([a, b]) => {
      q -= 18;
      tx(50, q, a);
      rt(q, b);
      ln(q - 6);
    });
    q -= 20;
    tx(50, q, tl, 10.5, 1);
    rt(q, tv, 10.5, 1);
    q -= 12;
  };
  sec(
    'Earnings',
    [
      ['Basic', l.earn.basic],
      ['House rent allowance', l.earn.hra],
      ['Conveyance', l.earn.conveyance],
      ['Special allowance', l.earn.special],
    ],
    'Gross earnings',
    l.gross,
  );
  sec(
    'Deductions and adjustments',
    [
      ['Provident fund', l.ded.pf],
      ['ESI', l.ded.esi],
      ['Professional tax', l.ded.pt],
      ...l.adj.map((a) => [a.label.slice(0, 60), -a.amount]),
    ],
    'Total deductions',
    l.gross - netPay(l),
  );
  q -= 34;
  o.push(`0.93 0.96 1 rg 50 ${q - 12} 495 36 re f`);
  tx(62, q, 'Net pay (INR)', 12, 1);
  tx((533 - wd(num(netPay(l)), 15)).toFixed(1), q - 1, num(netPay(l)), 15, 1);
  tx(
    50,
    60,
    'Computer-generated payslip from the ANS portal. Sample data, not a real salary record.',
    8.5,
    0,
    '0.36 0.4 0.53',
  );
  const st = o.join('\n'),
    ob = [
      '<</Type/Catalog/Pages 2 0 R>>',
      '<</Type/Pages/Kids[3 0 R]/Count 1>>',
      '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 5 0 R/F2 6 0 R>>>>/Contents 4 0 R>>',
      `<</Length ${st.length}>>\nstream\n${st}\nendstream`,
      '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
      '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold>>',
    ];
  let p = '%PDF-1.4\n';
  const of = [];
  ob.forEach((b, i) => {
    of.push(p.length);
    p += `${i + 1} 0 obj\n${b}\nendobj\n`;
  });
  const xr = p.length;
  p += `xref\n0 ${ob.length + 1}\n0000000000 65535 f \n${of.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${ob.length + 1}/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`;
  return new Blob([p], { type: 'application/pdf' });
}
