import { Avatar } from '../components/Avatar.jsx';
import { Form, FormError } from '../components/Form.jsx';
import { Icon } from '../components/Icon.jsx';
import { Select } from '../components/ui.jsx';
import { REQUEST_TYPES, ROLES, STATUS } from '../data/constants.js';
import {
  MONTHS,
  addDays,
  createId,
  formatDate,
  formatDateTime,
  nowISO,
  parseTime,
  today,
} from '../lib/utils.js';
import {
  approverRolesFor,
  can,
  canDecide,
  countWorkdays,
  currentUser,
  dayInfo,
  employeeById,
  isWorkday,
  leaveBalance,
  nameOf,
  pendingLeaveDays,
  requestLabel,
  roleHolders,
} from '../store/engine.js';
import { reqWhenText } from '../store/labels.js';
import { closeModal, openModal, toast } from '../store/overlay.js';
import { db } from '../store/state.js';
import { audit, commit, notify } from '../store/store.js';

export function cancelRequest(d) {
  const user = currentUser();
  const r = db.requests.find((x) => x.id === d.id) || db.corrections.find((x) => x.id === d.id);
  if (!r || r.empId !== user.id || r.status !== 'pending') return;
  const doCancel = () => {
    commit(() => {
      r.history.push({
        status: 'cancelled',
        prev: 'pending',
        by: user.id,
        role: user.role,
        at: nowISO(),
        remarks: 'Cancelled by employee',
      });
      r.status = 'cancelled';
    });
    closeModal();
    toast('Request cancelled');
  };
  openModal(
    'Cancel this request?',
    <p className="mt0">
      Are you sure you want to cancel your pending <b>{requestLabel(r)}</b> ({reqWhenText(r)})? This
      action cannot be undone.
    </p>,
    <>
      <button onClick={closeModal} className="btn gh">
        Keep request
      </button>
      <button onClick={doCancel} className="btn bad">
        Cancel request
      </button>
    </>,
  );
}

export function viewRequest(d) {
  const r = db.requests.find((x) => x.id === d.id) || db.corrections.find((x) => x.id === d.id);
  if (!r) return;
  const e = employeeById(r.empId);
  openModal(
    `${requestLabel(r)} — ${e.name}`,
    <>
      <dl className="kv">
        {[
          ['Employee', `${e.name} (${e.code})`],
          ['Type', requestLabel(r)],
          ['When', reqWhenText(r)],
          ['Status', (STATUS[r.status] || [r.status])[0]],
          ['Routed to', r.routeTo.map((x) => ROLES[x]).join(' / ')],
          ['Attachment', r.attachment || '—'],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <h4 style={{ margin: '16px 0 6px' }}>Reason</h4>
      <p className="mt0">{r.reason}</p>
      <h4 style={{ margin: '16px 0 6px' }}>Decision history</h4>
      <div className="hist">
        {r.history.map((h, index) => (
          <div key={index}>
            <b>
              {(STATUS[h.status] || [h.status])[0]}
              {h.override ? ' (management override)' : ''}
            </b>{' '}
            — {nameOf(h.by)}, {ROLES[h.role] || ''}
            <small>
              {formatDateTime(h.at)}
              {h.prev ? ` · previous status: ${(STATUS[h.prev] || [h.prev])[0]}` : ''}
              {h.remarks ? ' · ' + h.remarks : ''}
            </small>
          </div>
        ))}
      </div>
    </>,
    <button onClick={closeModal} className="btn">
      Close
    </button>,
  );
}

export function openDecision(d) {
  const user = currentUser();
  const r = db.requests.find((x) => x.id === d.id) || db.corrections.find((x) => x.id === d.id);
  if (!r || !canDecide(user, r))
    return toast('You are not authorised to decide this request.', 'bad');
  const e = employeeById(r.empId);
  const ok = d.v === 'approved';
  let warn = '',
    short = false;
  if (ok && r.type === 'leave' && r.leaveType !== 'LOP') {
    const b = leaveBalance(r.empId, r.leaveType);
    if (b < r.days) {
      short = true;
      warn = (
        <p className="note bad">
          <Icon name="alert" />
          <span>
            Insufficient balance: {b} day(s) left for {r.days} requested. Reject, or ask the
            employee to apply as Loss of pay.
          </span>
        </p>
      );
    }
  }
  if (ok && r.type === 'permission') {
    const n = db.requests.filter(
      (x) =>
        x.empId === r.empId &&
        x.type === 'permission' &&
        x.status === 'approved' &&
        x.date.slice(0, 7) === r.date.slice(0, 7),
    ).length;
    if (n >= db.policy.permPerMonth)
      warn = (
        <p className="note warn">
          <Icon name="alert" />
          <span>
            {e.name} has already used {n} of {db.policy.permPerMonth} permissions this month.
          </span>
        </p>
      );
  }
  openModal(
    `${ok ? 'Approve' : 'Reject'} ${requestLabel(r).toLowerCase()}`,
    <Form onSubmit={submitDecision} id="fdec">
      <input type="hidden" name="id" defaultValue={r.id} />
      <input type="hidden" name="v" defaultValue={d.v} />
      <div className="who" style={{ marginBottom: '12px' }}>
        <Avatar employee={e} size={42} />
        <span>
          <b>{e.name}</b>
          <small>
            {e.code} · {e.dept}
          </small>
        </span>
      </div>
      <p className="mt0">
        <b>{requestLabel(r)}</b> · {reqWhenText(r)}
      </p>
      <p className="muted">{r.reason}</p>
      {warn}
      <label className="fld">
        <span>Remarks {ok ? '(optional)' : '(required)'}</span>
        <textarea
          name="remarks"
          required={!ok}
          placeholder={ok ? 'Add a note for the employee' : 'Explain why this is being rejected'}
        />
      </label>
      <FormError />
      <small className="muted">
        Recorded with your name, role ({ROLES[user.role]}) and the time.
      </small>
    </Form>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className={`btn ${ok ? 'ok' : 'bad'}`} type="submit" form="fdec" disabled={short}>
        {ok ? 'Approve' : 'Reject'}
      </button>
    </>,
  );
}

export function openOverride(d) {
  const user = currentUser();
  const r = db.requests.find((x) => x.id === d.id);
  if (!r || !can('override', user)) return;
  const e = employeeById(r.empId);
  openModal(
    'Management override',
    <Form onSubmit={submitOverride} id="fov">
      <input type="hidden" name="id" defaultValue={r.id} />
      <p className="mt0">
        {e.name} · {requestLabel(r)} · currently <b>{STATUS[r.status][0]}</b>. Overrides are
        recorded as a separate audited action.
      </p>
      <label className="fld">
        <span>New status</span>
        <Select
          name="v"
          options={[
            ['approved', 'Approved'],
            ['rejected', 'Rejected'],
            ['cancelled', 'Cancelled'],
          ].filter((x) => x[0] !== r.status)}
        />
      </label>
      <label className="fld">
        <span>Reason for override (required)</span>
        <textarea name="remarks" required />
      </label>
      <FormError />
    </Form>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="fov">
        Apply override
      </button>
    </>,
  );
}

export const hasOverlap = (eid, a, b, types = ['leave', 'wfh']) =>
  db.requests.some(
    (r) =>
      r.empId === eid &&
      types.includes(r.type) &&
      ['pending', 'approved'].includes(r.status) &&
      r.from <= b &&
      r.to >= a,
  );

export function submitLeave(f, fail) {
  const user = currentUser();
  const lt = f.leaveType.value,
    a = f.from.value,
    b = f.half.checked ? f.from.value : f.to.value,
    reason = f.reason.value.trim();
  const T = today();
  if (!a || !b) return fail('Choose the dates.');
  if (b < a) return fail('“To” date is before “From” date.');
  if (a < T) return fail('Leave can’t start in the past. Use attendance correction for past days.');
  const days = f.half.checked ? 0.5 : countWorkdays(a, b);
  if (!days) return fail('These dates are all holidays or week-offs.');
  if (reason.length < 4) return fail('Please add a short reason.');
  if (hasOverlap(user.id, a, b))
    return fail('You already have a leave or WFH request on these dates.');
  const b0 = leaveBalance(user.id, lt);
  if (b0 != null && b0 - pendingLeaveDays(user.id, lt) < days)
    return fail(
      `Not enough ${lt} balance (${b0} left, ${pendingLeaveDays(user.id, lt)} pending). Choose another type or Loss of pay.`,
    );
  const file = f.att.files[0];
  if (lt === 'SL' && days > db.policy.slDocDays && !file)
    return fail(`A medical document is required for sick leave over ${db.policy.slDocDays} days.`);
  createRequest(user, {
    type: 'leave',
    leaveType: lt,
    from: a,
    to: b,
    days,
    half: f.half.checked,
    reason,
    attachment: file ? file.name : '',
  });
}

export function submitPermission(f, fail) {
  const user = currentUser();
  const d = f.date.value,
    a = parseTime(f.fromT.value),
    b = parseTime(f.toT.value),
    reason = f.reason.value.trim();
  if (!d || a == null || b == null) return fail('Choose the date and time.');
  if (b <= a) return fail('End time must be after start time.');
  if (b - a > db.policy.permMaxMin)
    return fail(`Permission can be up to ${db.policy.permMaxMin / 60} hours.`);
  if (!isWorkday(d)) return fail('That date isn’t a working day.');
  if (reason.length < 4) return fail('Please add a short reason.');
  if (
    db.requests.some(
      (r) =>
        r.empId === user.id &&
        r.type === 'permission' &&
        r.date === d &&
        ['pending', 'approved'].includes(r.status),
    )
  )
    return fail('You already have a permission request for that date.');
  const file = f.att.files[0];
  createRequest(user, {
    type: 'permission',
    date: d,
    fromT: a,
    toT: b,
    reason,
    attachment: file ? file.name : '',
  });
}

export function submitWfh(f, fail) {
  const user = currentUser();
  const a = f.from.value,
    b = f.to.value,
    reason = f.reason.value.trim();
  if (!a || !b) return fail('Choose the dates.');
  if (b < a) return fail('“To” date is before “From” date.');
  const days = countWorkdays(a, b);
  if (!days) return fail('These dates are all holidays or week-offs.');
  if (reason.length < 4) return fail('Please add a short reason.');
  if (hasOverlap(user.id, a, b))
    return fail('You already have a leave or WFH request on these dates.');
  const want = {};
  for (let d = a; d <= b; d = addDays(d, 1))
    if (isWorkday(d)) want[d.slice(0, 7)] = (want[d.slice(0, 7)] || 0) + 1;
  for (const mo in want) {
    let n = 0;
    for (const r of db.requests)
      if (r.empId === user.id && r.type === 'wfh' && ['pending', 'approved'].includes(r.status))
        for (let d = r.from; d <= r.to; d = addDays(d, 1))
          if (d.slice(0, 7) === mo && isWorkday(d)) n++;
    if (n + want[mo] > db.policy.wfhPerMonth)
      return fail(
        `The WFH limit is ${db.policy.wfhPerMonth} days a month. You have ${Math.max(0, db.policy.wfhPerMonth - n)} left in ${MONTHS[mo.slice(5) - 1]}, counting pending requests, and this asks for ${want[mo]}.`,
      );
  }
  const file = f.att.files[0];
  createRequest(user, {
    type: 'wfh',
    from: a,
    to: b,
    days,
    reason,
    attachment: file ? file.name : '',
  });
}

export function createRequest(user, o) {
  const rt = approverRolesFor(user);
  commit(() => {
    const r = {
      id: createId(),
      empId: user.id,
      routeTo: rt,
      status: 'pending',
      createdAt: nowISO(),
      history: [
        { status: 'pending', by: user.id, role: user.role, at: nowISO(), remarks: 'Submitted' },
      ],
      ...o,
    };
    db.requests.push(r);
    notify(
      roleHolders(rt),
      `${user.name} requested ${requestLabel(r).toLowerCase()} (${o.type === 'permission' ? formatDate(o.date) : formatDate(o.from)}).`,
      rt.includes('hr') ? 'q-' + o.type : rt.includes('admin') ? 'q-admin' : 'approvals',
    );
  });
  location.hash = 'history';
  toast(`${REQUEST_TYPES[o.type]} request sent to ${rt.map((x) => ROLES[x])[0]}`, 'ok');
}

export function submitDecision(f, fail) {
  const user = currentUser();
  const id = f.id.value,
    v = f.v.value,
    remarks = f.remarks.value.trim();
  const r = db.requests.find((x) => x.id === id) || db.corrections.find((x) => x.id === id);
  if (!r || !canDecide(user, r)) return fail('This request can’t be decided by you.');
  if (v === 'rejected' && remarks.length < 3) return fail('Add remarks explaining the rejection.');
  if (
    v === 'approved' &&
    r.type === 'leave' &&
    r.leaveType !== 'LOP' &&
    leaveBalance(r.empId, r.leaveType) < r.days
  )
    return fail('Insufficient balance.');
  commit(() => {
    const prev = r.status;
    r.status = v;
    r.decision = { by: user.id, role: user.role, at: nowISO(), remarks };
    r.history.push({ status: v, prev, by: user.id, role: user.role, at: nowISO(), remarks });
    if (r.type === 'correction' && v === 'approved') {
      const k = r.empId + '|' + r.date;
      const i = dayInfo(employeeById(r.empId), r.date);
      const old = db.att[k];
      db.att[k] = {
        in: r.newIn,
        out: r.newOut,
        src: 'correction',
        orig: old && old.orig ? old.orig : { in: i.in, out: i.out },
        by: user.id,
        at: nowISO(),
      };
    }
    audit(
      `${v === 'approved' ? 'Approved' : 'Rejected'} ${requestLabel(r).toLowerCase()}`,
      `${nameOf(r.empId)} (${employeeById(r.empId).code})`,
      remarks,
    );
    notify(
      [r.empId],
      `Your ${requestLabel(r).toLowerCase()} request was ${v} by ${user.name}${remarks ? ': ' + remarks : ''}.`,
      r.type === 'correction' ? 'attendance' : 'history',
    );
  });
  closeModal();
  toast(`${requestLabel(r)} ${v}`, v === 'approved' ? 'ok' : '');
}

export function submitOverride(f, fail) {
  const user = currentUser();
  const r = db.requests.find((x) => x.id === f.id.value);
  const v = f.v.value,
    remarks = f.remarks.value.trim();
  if (!can('override', user) || !r) return;
  if (remarks.length < 3) return fail('A reason is required for overrides.');
  if (v === 'approved' && r.type === 'leave' && r.leaveType !== 'LOP') {
    const b = leaveBalance(r.empId, r.leaveType);
    if (b < r.days) return fail(`Insufficient balance (${b} left).`);
  }
  commit(() => {
    const prev = r.status;
    r.status = v;
    r.decision = { by: user.id, role: user.role, at: nowISO(), remarks, override: true };
    r.history.push({
      status: v,
      prev,
      by: user.id,
      role: user.role,
      at: nowISO(),
      remarks,
      override: true,
    });
    audit(
      'Management override',
      `${nameOf(r.empId)} · ${requestLabel(r)}`,
      `${STATUS[prev][0]} → ${STATUS[v][0]}: ${remarks}`,
    );
    notify(
      [r.empId],
      `Your ${requestLabel(r).toLowerCase()} request was changed to ${v} by ${user.name} (management override).`,
      'history',
    );
  });
  closeModal();
  toast('Override applied and audited', 'ok');
}
