import { Form, FormError } from '../components/Form.jsx';
import { Icon } from '../components/Icon.jsx';
import { Payslip } from '../components/Payslip.jsx';
import { STATUS } from '../data/constants.js';
import { saveFile } from '../lib/download.js';
import { buildPayslipPdf } from '../lib/payslipPdf.js';
import { MONTHS, createId, nowISO } from '../lib/utils.js';
import {
  calcPayrollRun,
  can,
  currentUser,
  employeeById,
  nameOf,
  roleHolders,
} from '../store/engine.js';
import { closeModal, openModal, toast } from '../store/overlay.js';
import { db, refresh, ui } from '../store/state.js';
import { audit, commit, notify } from '../store/store.js';

export function viewPayslip(d) {
  const run = db.payroll.find((r) => r.id === d.run);
  const user = currentUser();
  if (!run) return;
  if (d.emp !== user.id && !can('payroll', user)) return toast('Not authorised', 'bad');
  if (d.emp === user.id && run.status !== 'published' && !can('payroll', user)) return;
  const l = run.lines.find((x) => x.empId === d.emp);
  if (!l) return;
  ui.slip = { run, l };
  refresh();
  openModal(
    'Payslip',
    <Payslip run={run} line={l} />,
    <>
      <button onClick={copyPayslip} className="btn gh">
        <Icon name="copy" />
        Copy
      </button>
      <button onClick={printPayslip} className="btn gh">
        <Icon name="print" />
        Print
      </button>
      <button onClick={() => downloadPayslip({ run: run.id, emp: d.emp })} className="btn">
        <Icon name="down" />
        Download PDF
      </button>
    </>,
    { wide: true },
  );
}

export function printPayslip() {
  try {
    window.print();
  } catch {
    toast('Printing was blocked by the browser.', 'bad');
  }
}

export async function copyPayslip() {
  try {
    await navigator.clipboard.writeText(document.querySelector('.mbody .pay').innerText);
    toast('Payslip copied', 'ok');
  } catch {
    toast('Copy was blocked by the browser', 'bad');
  }
}

export function calculatePayroll(d) {
  const user = currentUser();
  if (user.role !== 'hr') return;
  commit(() => {
    let r = db.payroll.find((x) => x.month === d.m);
    const lines = calcPayrollRun(d.m);
    if (r) {
      const old = Object.fromEntries(r.lines.map((l) => [l.empId, l.adj]));
      lines.forEach((l) => {
        l.adj = old[l.empId] || [];
      });
      r.lines = lines;
      if (r.status === 'returned') r.status = 'draft';
    } else {
      r = { id: createId(), month: d.m, status: 'draft', lines, history: [] };
      db.payroll.push(r);
    }
    r.history.push({
      status: 'draft',
      by: user.id,
      role: user.role,
      at: nowISO(),
      remarks: `Calculated ${lines.length} lines from attendance`,
    });
    audit('Calculated payroll', d.m, `${lines.length} employees`);
  });
  toast('Payroll calculated from attendance', 'ok');
}

export function movePayroll(m, to, remarks, msg, notifyRoles) {
  const user = currentUser();
  const r = db.payroll.find((x) => x.month === m);
  if (!r) return;
  commit(() => {
    const prev = r.status;
    r.status = to;
    r.history.push({ status: to, prev, by: user.id, role: user.role, at: nowISO(), remarks });
    audit(`Payroll ${(STATUS[to] || [to])[0].toLowerCase()}`, m, remarks);
    const [y, mm] = m.split('-');
    if (notifyRoles)
      notify(roleHolders(notifyRoles), `${MONTHS[mm - 1]} ${y} payroll: ${msg}`, 'payroll');
    if (to === 'published')
      notify(
        r.lines.map((l) => l.empId),
        `Your ${MONTHS[mm - 1]} ${y} payslip has been published.`,
        'payslips',
      );
  });
  closeModal();
  toast(msg, 'ok');
}

export function submitPayroll(d) {
  return movePayroll(
    d.m,
    'prepared',
    'Prepared from verified attendance and submitted for verification',
    'submitted to GM for verification',
    ['gm'],
  );
}

export function verifyPayroll(d) {
  return movePayroll(d.m, 'verified', 'Verified', 'verified and sent for CEO approval', ['ceo']);
}

export function publishPayroll(d) {
  return movePayroll(
    d.m,
    'published',
    'Approved. Payslips released.',
    'approved and payslips published',
    ['hr', 'gm'],
  );
}

export function openReturnPayroll(d) {
  return openModal(
    'Return payroll to HR',
    <Form onSubmit={submitPayrollReturn} id="fpr">
      <input type="hidden" name="m" defaultValue={d.m} />
      <label className="fld">
        <span>What needs fixing? (required)</span>
        <textarea name="remarks" required />
      </label>
      <FormError />
    </Form>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn bad" type="submit" form="fpr">
        Return to HR
      </button>
    </>,
  );
}

export function openPayAdjustment(d) {
  const e = employeeById(d.emp);
  openModal(
    `Payroll adjustment — ${e.name}`,
    <Form onSubmit={submitPayAdjustment} id="fpa">
      <input type="hidden" name="run" defaultValue={d.run} />
      <input type="hidden" name="emp" defaultValue={d.emp} />
      <label className="fld">
        <span>Label</span>
        <input type="text" name="label" placeholder="e.g. Salary advance recovery" required />
      </label>
      <label className="fld">
        <span>Amount (₹, negative to deduct)</span>
        <input type="number" name="amount" step="1" required />
      </label>
      <label className="fld">
        <span>Reason (required, audited)</span>
        <input type="text" name="reason" required />
      </label>
      <FormError />
    </Form>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="fpa">
        Add adjustment
      </button>
    </>,
  );
}

export function submitPayrollReturn(f, fail) {
  const r = f.remarks.value.trim();
  if (r.length < 3) return fail('Explain what needs fixing.');
  movePayroll(f.m.value, 'returned', r, 'returned to HR', ['hr']);
}

export function submitPayAdjustment(f, fail) {
  const user = currentUser();
  const run = db.payroll.find((r) => r.id === f.run.value);
  if (!run || user.role !== 'hr' || !['draft', 'returned'].includes(run.status)) return;
  const amt = Math.round(parseFloat(f.amount.value));
  if (!amt) return fail('Enter a non-zero amount.');
  if (f.reason.value.trim().length < 3 || !f.label.value.trim())
    return fail('Label and reason are required.');
  const l = run.lines.find((x) => x.empId === f.emp.value);
  commit(() => {
    l.adj.push({
      label: f.label.value.trim(),
      amount: amt,
      reason: f.reason.value.trim(),
      by: user.id,
      at: nowISO(),
    });
    audit(
      'Payroll adjustment',
      `${nameOf(l.empId)} · ${run.month}`,
      `${f.label.value.trim()}: ${amt > 0 ? '+' : ''}${amt} — ${f.reason.value.trim()}`,
    );
  });
  closeModal();
  toast('Adjustment added', 'ok');
}

export function downloadPayslip(d) {
  const user = currentUser(),
    run = db.payroll.find((r) => r.id === d.run);
  if (!run || (!can('payroll', user) && (d.emp !== user.id || run.status !== 'published')))
    return toast('Not authorised', 'bad');
  const l = run.lines.find((x) => x.empId === d.emp);
  if (l)
    saveFile(`ANS-Payslip-${employeeById(d.emp).code}-${run.month}.pdf`, buildPayslipPdf(run, l));
}
