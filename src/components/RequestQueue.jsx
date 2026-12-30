import { openDecision, openOverride, viewRequest } from '../actions/requests.jsx';
import { Person } from './Avatar.jsx';
import { DataTable } from './DataTable.jsx';
import { Icon } from './Icon.jsx';
import { Approver, Badge, Card, PageHeader, RequestWhen, Tabs } from './ui.jsx';
import { ROLES } from '../data/constants.js';
import { formatDateTime, formatDuration, formatTime } from '../lib/utils.js';
import {
  can,
  canDecide,
  dayInfo,
  employeeById,
  leaveBalance,
  requestLabel,
  wfhUsed,
} from '../store/engine.js';
import { db, ui } from '../store/state.js';

export function RequestQueue({ user, types, title, description: desc, readOnly: ro }) {
  const f = ui.tab['q' + types.join()] || 'pending';
  let list = [
    ...db.requests.filter((r) => types.includes(r.type)),
    ...(types.includes('correction') ? db.corrections : []),
  ];
  const mine = (r) => r.routeTo.includes(user.role);
  if (!ro && !['gm', 'ceo', 'cofounder'].includes(user.role))
    list = list.filter((r) => mine(r) || r.empId === user.id);
  const pendL = list.filter((r) => r.status === 'pending');
  const shown = (f === 'pending' ? pendL : list.filter((r) => r.status !== 'pending')).sort(
    (a, b) =>
      f === 'pending'
        ? a.createdAt.localeCompare(b.createdAt)
        : (b.decision ? b.decision.at : b.createdAt).localeCompare(
            a.decision ? a.decision.at : a.createdAt,
          ),
  );
  const elig = (r) => {
    if (r.type === 'leave') {
      if (r.leaveType === 'LOP') return <small className="muted">Unpaid — no balance used</small>;
      const b = leaveBalance(r.empId, r.leaveType);
      return b >= r.days ? (
        <small style={{ color: 'var(--ok)' }}>
          Balance {b} → {b - r.days}
        </small>
      ) : (
        <small style={{ color: 'var(--bad)' }}>Insufficient: {b} left</small>
      );
    }
    if (r.type === 'permission') {
      const n = db.requests.filter(
        (x) =>
          x.empId === r.empId &&
          x.type === 'permission' &&
          x.status === 'approved' &&
          x.date.slice(0, 7) === r.date.slice(0, 7),
      ).length;
      const mins = r.toT - r.fromT;
      return (
        <small
          className={n >= db.policy.permPerMonth || mins > db.policy.permMaxMin ? '' : 'muted'}
          style={
            n >= db.policy.permPerMonth || mins > db.policy.permMaxMin
              ? { color: 'var(--bad)' }
              : undefined
          }
        >
          {n} of {db.policy.permPerMonth} used · {formatDuration(mins)}
        </small>
      );
    }
    if (r.type === 'correction') {
      const i = dayInfo(employeeById(r.empId), r.date);
      return (
        <small className="muted">
          Recorded {formatTime(i.in)} – {formatTime(i.out)}
        </small>
      );
    }
    const wu = wfhUsed(r.empId, r.from.slice(0, 7)),
      ov = r.status === 'pending' && wu + r.days > db.policy.wfhPerMonth;
    return (
      <small className={ov ? '' : 'muted'} style={ov ? { color: 'var(--bad)' } : undefined}>
        {wu} of {db.policy.wfhPerMonth} WFH days used
      </small>
    );
  };
  return (
    <>
      <PageHeader title={title} subtitle={desc} />
      {ro ? (
        <p className="note">
          <Icon name="lock" />
          <span>Read-only access. Decisions are made by the assigned approver.</span>
        </p>
      ) : null}
      <Card>
        <div className="tt">
          <Tabs
            name={'q' + types.join()}
            items={[
              ['pending', `Pending (${pendL.length})`],
              ['decided', 'Decided'],
            ]}
            current={f}
          />
        </div>
        <DataTable
          columns={[
            { l: 'Employee' },
            { l: 'Request' },
            { l: 'When' },
            { l: 'Reason' },
            { l: 'Eligibility' },
            { l: f === 'pending' ? 'Routed to' : 'Decision' },
            { l: '' },
          ]}
          rows={shown.map((r) => {
            const e = employeeById(r.empId);
            const dec = !ro && canDecide(user, r);
            const self = r.empId === user.id;
            return {
              cells: [
                <Person employee={e} />,
                <>
                  <b>{requestLabel(r)}</b>
                  <br />
                  <small className="muted">{formatDateTime(r.createdAt)}</small>
                </>,
                <RequestWhen request={r} />,
                <>
                  {r.reason}
                  {r.attachment ? (
                    <>
                      <br />
                      <small className="muted">📎 {r.attachment}</small>
                    </>
                  ) : null}
                </>,
                elig(r),
                f === 'pending' ? (
                  <>
                    <small>{r.routeTo.map((x) => ROLES[x]).join(' / ')}</small>
                    {self ? (
                      <>
                        <br />
                        <small style={{ color: 'var(--bad)' }}>Your own request</small>
                      </>
                    ) : null}
                  </>
                ) : (
                  <>
                    <Badge status={r.status} />
                    <br />
                    <Approver request={r} />
                  </>
                ),
                <div className="ra">
                  {dec ? (
                    <>
                      <button
                        onClick={() => openDecision({ v: 'approved', id: r.id })}
                        className="btn sm ok"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => openDecision({ v: 'rejected', id: r.id })}
                        className="btn sm bad"
                      >
                        Reject
                      </button>
                    </>
                  ) : null}
                  <button onClick={() => viewRequest({ id: r.id })} className="btn sm gh">
                    Details
                  </button>
                  {can('override', user) &&
                  r.status !== 'pending' &&
                  r.type !== 'correction' &&
                  !ro ? (
                    <button onClick={() => openOverride({ id: r.id })} className="btn sm gh">
                      Override
                    </button>
                  ) : null}
                </div>,
              ],
            };
          })}
          search="Search employee or reason"
          empty={
            f === 'pending'
              ? 'All caught up — nothing waiting for a decision.'
              : 'No decided requests yet.'
          }
        />
      </Card>
    </>
  );
}
