import { Form, FormError } from '../components/Form.jsx';
import { ROLES } from '../data/constants.js';
import { saveFile } from '../lib/download.js';
import {
  createId,
  formatDate,
  formatDay,
  formatDuration,
  formatTime,
  nowISO,
  nowMinutes,
  parseTime,
  toTimeInput,
  today,
} from '../lib/utils.js';
import {
  approverRolesFor,
  breakMinutes,
  currentUser,
  dayInfo,
  monthSummary,
  roleHolders,
} from '../store/engine.js';
import { closeModal, openModal, toast } from '../store/overlay.js';
import { db } from '../store/state.js';
import { commit, notify } from '../store/store.js';

export function checkIn() {
  const user = currentUser(),
    T = today(),
    k = user.id + '|' + T;
  if (db.att[k] && db.att[k].in != null) return;
  const m = Math.floor(nowMinutes());
  commit(() => {
    db.att[k] = { in: m, out: null, inAt: nowISO(), src: 'punch' };
  });
  toast(`Checked in at ${formatTime(m)}`, 'ok');
}

export function checkInAgain() {
  const user = currentUser(),
    T = today(),
    k = user.id + '|' + T,
    o = db.att[k];
  if (!o || o.in == null || o.out == null) return;
  const m = Math.max(o.out, Math.floor(nowMinutes())),
    g = m - o.out;
  commit(() => {
    (o.breaks || (o.breaks = [])).push({ out: o.out, in: m, outAt: o.outAt, inAt: nowISO() });
    o.out = null;
    delete o.outAt;
  });
  toast(
    `Checked in at ${formatTime(m)}${g ? ` · ${formatDuration(g)} out is not counted` : ''}`,
    'ok',
  );
}

export function checkOut() {
  const user = currentUser(),
    T = today(),
    k = user.id + '|' + T;
  const m = Math.floor(nowMinutes());
  const early = m < db.policy.shiftEnd;
  const doIt = () => {
    commit(() => {
      db.att[k].out = m;
      db.att[k].outAt = nowISO();
    });
    closeModal();
    toast(
      `Checked out at ${formatTime(m)} · worked ${formatDuration(m - db.att[k].in - breakMinutes(db.att[k]))}`,
      'ok',
    );
  };
  if (early) {
    openModal(
      'Check out early?',
      <p className="mt0">
        It’s {formatTime(m)}, before shift end at {formatTime(db.policy.shiftEnd)}. This day will be
        marked <b>early out</b> unless you have approved permission. You can check in later today if
        you need to.
      </p>,
      <>
        <button onClick={closeModal} className="btn gh">
          Stay checked in
        </button>
        <button onClick={doIt} className="btn">
          Check out now
        </button>
      </>,
    );
  } else doIt();
}

export function openCorrection(d) {
  const user = currentUser();
  const i = dayInfo(user, d.d);
  const P = db.policy;
  if (db.corrections.some((c) => c.empId === user.id && c.date === d.d && c.status === 'pending'))
    return toast('You already have a pending correction for this day.', 'bad');
  openModal(
    'Request attendance correction',
    <Form onSubmit={submitCorrection} id="fcor">
      <input type="hidden" name="date" defaultValue={d.d} />
      <p className="mt0">
        {formatDay(d.d)} — recorded check-in <b>{formatTime(i.in)}</b>, check-out{' '}
        <b>{formatTime(i.out)}</b>. Original values are kept on record.
      </p>
      <div className="fr">
        <label className="fld">
          <span>Correct check-in</span>
          <input
            type="time"
            name="in"
            defaultValue={toTimeInput(i.in != null ? i.in : P.shiftStart)}
            required
          />
        </label>
        <label className="fld">
          <span>Correct check-out</span>
          <input
            type="time"
            name="out"
            defaultValue={toTimeInput(i.out != null ? i.out : P.shiftEnd)}
            required
          />
        </label>
      </div>
      <label className="fld">
        <span>Reason</span>
        <textarea name="reason" required placeholder="What happened?" />
      </label>
      <FormError />
    </Form>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="fcor">
        Submit to {approverRolesFor(user).map((r) => ROLES[r])[0]}
      </button>
    </>,
  );
}

export async function downloadAttendanceCsv() {
  const T = today();
  const ym = T.slice(0, 7);
  const rows = [['Employee ID', 'Name', 'Department', 'Present', 'Late', 'Absent', 'Leave', 'WFH']];
  const [y, m] = ym.split('-').map(Number);
  for (const e of db.employees) {
    const c = monthSummary(e, y, m - 1, T);
    rows.push([e.code, e.name, e.dept, c.present, c.late, c.absent, c.leave, c.wfh]);
  }
  const csv = rows
    .map((r) =>
      r.map((v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(','),
    )
    .join('\n');
  await saveFile(`ANS-attendance-${ym}.csv`, new Blob(['\ufeff' + csv], { type: 'text/csv' }));
}

export function submitCorrection(f, fail) {
  const user = currentUser();
  const d = f.date.value,
    a = parseTime(f.in.value),
    b = parseTime(f.out.value),
    reason = f.reason.value.trim();
  if (a == null || b == null || b <= a) return fail('Check-out must be after check-in.');
  if (reason.length < 4) return fail('Please explain what happened.');
  const i = dayInfo(user, d);
  const rt = approverRolesFor(user);
  commit(() => {
    db.corrections.push({
      id: createId(),
      type: 'correction',
      empId: user.id,
      date: d,
      newIn: a,
      newOut: b,
      origIn: i.in,
      origOut: i.out,
      reason,
      routeTo: rt,
      status: 'pending',
      createdAt: nowISO(),
      history: [
        { status: 'pending', by: user.id, role: user.role, at: nowISO(), remarks: 'Submitted' },
      ],
    });
    notify(
      roleHolders(rt),
      `${user.name} requested an attendance correction for ${formatDate(d)}.`,
      rt.includes('hr') ? 'q-correction' : rt.includes('admin') ? 'q-admin' : 'approvals',
    );
  });
  closeModal();
  toast('Correction request submitted', 'ok');
}
