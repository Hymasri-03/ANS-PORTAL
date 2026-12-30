import { Avatar } from '../components/Avatar.jsx';
import { EmployeeForm } from '../components/EmployeeForm.jsx';
import { Form, FormError } from '../components/Form.jsx';
import { Icon } from '../components/Icon.jsx';
import { Badge, DayBadge, Select } from '../components/ui.jsx';
import { ROLES } from '../data/constants.js';
import { formatDate, formatDuration, formatINR, formatTime, MONTHS, createId, nowISO, parseDate, today } from '../lib/utils.js';
import {
  can,
  currentUser,
  dayInfo,
  employeeById,
  leaveBalance,
  monthSummary,
  nameOf,
  requestLabel,
} from '../store/engine.js';
import { closeModal, openModal, toast } from '../store/overlay.js';
import { db } from '../store/state.js';
import { audit, commit } from '../store/store.js';

export function openEmployee(id) {
  const user = currentUser(),
    e = employeeById(id);
  if (!e) return;
  const T = today();
  const d = parseDate(T);
  const ms = monthSummary(e, d.getFullYear(), d.getMonth(), T);
  const reqs = [
    ...db.requests.filter((r) => r.empId === id),
    ...db.corrections.filter((c) => c.empId === id),
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);
  const docs = db.requests
    .filter((r) => r.empId === id && r.doc)
    .map((r) => ({ name: r.doc, label: `${requestLabel(r)} · ${formatDate(r.from || r.date)}` }));
  const todayInfo = dayInfo(e, T, T);
  const s = db.salary[id];
  const body = (
    <>
      <div className="who" style={{ marginBottom: '16px', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div className="who">
          <Avatar employee={e} size={56} />
          <span>
            <b style={{ fontSize: '18px' }}>{e.name}</b>
            <small>
              {e.code} · {e.desig}
            </small>
          </span>
        </div>
        <Badge status={e.status} />
      </div>

      <h4 style={{ margin: '14px 0 8px' }}>Personal &amp; Contact Information</h4>
      <dl className="kv">
        {[
          ['Employee ID', e.code],
          ['Email', e.email],
          ['Phone', e.phone || '—'],
          ['Work location', e.loc || '—'],
          ['Emergency contact', e.emergency || 'Not added'],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      <h4 style={{ margin: '18px 0 8px' }}>Professional &amp; Employment Details</h4>
      <dl className="kv">
        {[
          ['Department', e.dept],
          ['Designation', e.desig],
          ['Portal role', ROLES[e.role]],
          ['Reporting manager', nameOf(e.mgr)],
          ['Employment type', e.type || 'Full-time'],
          ['Joining date', formatDate(e.join)],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      <h4 style={{ margin: '18px 0 8px' }}>Today’s Attendance</h4>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <DayBadge day={todayInfo} />
        {todayInfo.in != null && (
          <small className="muted">
            {formatTime(todayInfo.in)} – {todayInfo.out != null ? formatTime(todayInfo.out) : 'now'} ·{' '}
            {formatDuration(todayInfo.worked)}
          </small>
        )}
      </div>
      <h4 style={{ margin: '18px 0 8px' }}>{MONTHS[d.getMonth()]} attendance</h4>
      <div className="sum3">
        <div>
          <b>{ms.present}</b>
          <span>Present</span>
        </div>
        <div>
          <b>{ms.late}</b>
          <span>Late</span>
        </div>
        <div>
          <b>{ms.absent}</b>
          <span>Absent</span>
        </div>
        <div>
          <b>{ms.leave}</b>
          <span>Leave</span>
        </div>
        <div>
          <b>{ms.wfh}</b>
          <span>WFH</span>
        </div>
        <div>
          <b>{ms.hol}</b>
          <span>Holidays</span>
        </div>
      </div>
      <h4 style={{ margin: '18px 0 8px' }}>Leave balances</h4>
      <div className="sum3">
        {db.policy.leaveTypes
          .filter((l) => l.days != null)
          .map((l) => (
            <div key={l.code}>
              <b>{leaveBalance(id, l.code)}</b>
              <span>{l.name}</span>
            </div>
          ))}
      </div>
      {can('salary', user) && s ? (
        <>
          <h4 style={{ margin: '18px 0 8px' }}>
            Salary structure <Badge status="pending" text="Restricted" />
          </h4>
          <div className="sum3">
            <div>
              <b>{formatINR(s.basic + s.hra + s.conveyance + s.special)}</b>
              <span>Monthly gross</span>
            </div>
            <div>
              <b>{formatINR(s.basic)}</b>
              <span>Basic</span>
            </div>
            <div>
              <b>
                {[s.pf && 'PF', s.esi && 'ESI', s.pt && 'PT'].filter(Boolean).join(', ') || 'None'}
              </b>
              <span>Statutory</span>
            </div>
          </div>
        </>
      ) : null}
      <h4 style={{ margin: '18px 0 8px' }}>Employee Documents</h4>
      {docs.length ? (
        <div className="list">
          {docs.map((doc, idx) => (
            <div key={idx} className="li">
              <Icon name="report" size={16} />
              <div className="grow">
                <b>{doc.name}</b>
                <small>{doc.label}</small>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-s">No supporting documents attached.</div>
      )}
      <h4 style={{ margin: '18px 0 8px' }}>Recent requests</h4>
      {reqs.length ? (
        <div className="list">
          {reqs.map((r, index) => (
            <div key={index} className="li">
              <div className="grow">
                <b>{requestLabel(r)}</b>
                <small>
                  {r.type === 'permission' || r.type === 'correction'
                    ? formatDate(r.date)
                    : formatDate(r.from)}
                </small>
              </div>
              <Badge status={r.status} />
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-s">No requests.</div>
      )}
    </>
  );
  const foot = (
    <>
      {can('editEmp', user) ? (
        <button onClick={() => openEditEmployee({ id: id })} className="btn gh">
          <Icon name="edit" />
          Edit record
        </button>
      ) : null}
      {can('salary', user) && user.role === 'hr' ? (
        <button onClick={() => openSalaryStructure({ id: id })} className="btn gh">
          <Icon name="rupee" />
          Salary structure
        </button>
      ) : null}
      <button onClick={closeModal} className="btn">
        Done
      </button>
    </>
  );
  openModal(e.name, body, foot, { drawer: true });
}

export function openNewEmployee() {
  return openModal(
    'Add employee',
    <EmployeeForm />,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="femp">
        Add employee
      </button>
    </>,
    { wide: true },
  );
}

export function openEmployeeDrawer(d) {
  return openEmployee(d.id);
}

export function openEditEmployee(d) {
  return openModal(
    'Edit employee record',
    <EmployeeForm employee={employeeById(d.id)} />,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="femp">
        Save changes
      </button>
    </>,
    { wide: true },
  );
}

export function openSalaryStructure(d) {
  const e = employeeById(d.id),
    s = db.salary[d.id];
  openModal(
    `Salary structure — ${e.name}`,
    <Form onSubmit={submitSalary} id="fsal">
      <input type="hidden" name="id" defaultValue={e.id} />
      <div className="fr">
        {[
          ['basic', 'Basic'],
          ['hra', 'House rent allowance'],
          ['conveyance', 'Conveyance'],
          ['special', 'Special allowance'],
        ].map(([k, l]) => (
          <label key={k} className="fld">
            <span>{l} (monthly ₹)</span>
            <input type="number" name={k} min="0" defaultValue={s[k]} required />
          </label>
        ))}
      </div>
      <div className="fld">
        <span>Statutory items for this employee</span>
        {[
          ['pf', 'Provident fund'],
          ['esi', 'ESI'],
          ['pt', 'Professional tax'],
        ].map(([k, l]) => (
          <label key={k} className="chk">
            <input type="checkbox" name={k} defaultChecked={s[k]} /> {l}
          </label>
        ))}
      </div>
      <p className="note warn">
        <Icon name="lock" />
        <span>
          Restricted data. Visible to HR, GM, Co-Founder and CEO only. Changes are audited.
        </span>
      </p>
    </Form>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="fsal">
        Save structure
      </button>
    </>,
  );
}

export function openBalanceAdjustment(d) {
  const e = employeeById(d.id);
  openModal(
    `Adjust leave balance — ${e.name}`,
    <Form onSubmit={submitBalanceAdjustment} id="fba">
      <input type="hidden" name="id" defaultValue={e.id} />
      <div className="fr">
        <label className="fld">
          <span>Leave type</span>
          <Select
            name="code"
            options={db.policy.leaveTypes
              .filter((l) => l.days != null)
              .map((l) => [l.code, `${l.name} (${leaveBalance(e.id, l.code)} left)`])}
            defaultValue="CL"
          />
        </label>
        <label className="fld">
          <span>Days (+ to add, − to deduct)</span>
          <input type="number" name="days" step="0.5" defaultValue="1" required />
        </label>
      </div>
      <label className="fld">
        <span>Reason (required)</span>
        <input type="text" name="reason" required />
      </label>
      <FormError />
    </Form>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="fba">
        Apply adjustment
      </button>
    </>,
  );
}

export function submitEmployee(f, fail) {
  const user = currentUser();
  if (!can('editEmp', user)) return;
  const id = f.id.value;
  const v = {
    name: f.name.value.trim(),
    email: f.email.value.trim().toLowerCase(),
    phone: f.phone.value.trim(),
    join: f.join.value,
    dept: f.dept.value,
    desig: f.desig.value.trim(),
    mgr: f.mgr.value || null,
    status: f.status.value,
    type: f.type.value,
  };
  if (can('roleChange', user)) v.role = f.role.value;
  if (v.name.length < 3 || !v.email.includes('@') || !v.desig || !v.join)
    return fail('Fill in name, a valid email, designation and joining date.');
  if (db.employees.some((e) => e.email === v.email && e.id !== id))
    return fail('Another employee already uses this email.');
  if (id) {
    const e = employeeById(id);
    const ch = Object.keys(v).filter((k) => String(e[k] ?? '') !== String(v[k] ?? ''));
    if (!ch.length) {
      closeModal();
      return;
    }
    commit(() => {
      audit(
        'Updated employee record',
        `${e.name} (${e.code})`,
        ch
          .map(
            (k) =>
              `${k}: ${k === 'mgr' ? nameOf(e[k]) : e[k]} → ${k === 'mgr' ? nameOf(v[k]) : v[k]}`,
          )
          .join('; '),
      );
      Object.assign(e, v);
    });
    closeModal();
    toast('Record updated and audited', 'ok');
  } else {
    const n = Math.max(...db.employees.map((e) => +e.code.slice(4))) + 1;
    commit(() => {
      const e = { id: 'e' + n, code: 'ANS-' + n, role: 'emp', loc: 'Hyderabad', ...v };
      db.employees.push(e);
      db.salary[e.id] = {
        basic: 15000,
        hra: 6000,
        conveyance: 1600,
        special: 7400,
        pf: true,
        esi: false,
        pt: true,
      };
      audit('Added employee', `${e.name} (${e.code})`, `${e.dept} · ${e.desig}`);
    });
    closeModal();
    toast('Employee added', 'ok');
  }
}

export function submitSalary(f) {
  const user = currentUser();
  if (!can('salary', user)) return;
  const e = employeeById(f.id.value);
  const s = {
    basic: +f.basic.value,
    hra: +f.hra.value,
    conveyance: +f.conveyance.value,
    special: +f.special.value,
    pf: f.pf.checked,
    esi: f.esi.checked,
    pt: f.pt.checked,
  };
  if (
    Object.values(s)
      .slice(0, 4)
      .some((x) => !(x >= 0))
  )
    return toast('Enter valid amounts', 'bad');
  commit(() => {
    db.salary[e.id] = s;
    audit('Updated salary structure', `${e.name} (${e.code})`, 'Amounts changed (restricted)');
  });
  closeModal();
  toast('Salary structure saved', 'ok');
}

export function submitBalanceAdjustment(f, fail) {
  const user = currentUser();
  if (!can('balAdj', user)) return;
  const e = employeeById(f.id.value);
  const days = parseFloat(f.days.value),
    reason = f.reason.value.trim();
  if (!days) return fail('Enter a non-zero number of days.');
  if (reason.length < 3) return fail('A reason is required.');
  commit(() => {
    db.balAdj.push({
      id: createId(),
      empId: e.id,
      code: f.code.value,
      days,
      reason,
      by: user.id,
      at: nowISO(),
    });
    audit(
      'Adjusted leave balance',
      `${e.name} (${e.code})`,
      `${f.code.value} ${days > 0 ? '+' : ''}${days} day(s): ${reason}`,
    );
  });
  closeModal();
  toast('Balance adjusted', 'ok');
}
