import { openDecision, openOverride, viewRequest } from '../actions/requests.jsx';
import { Person } from './Avatar.jsx';
import { DataTable } from './DataTable.jsx';
import { Icon } from './Icon.jsx';
import { Approver, Badge, Card, PageHeader, RequestWhen, Select, StatCard, Tabs } from './ui.jsx';
import { DEPARTMENTS, ROLES } from '../data/constants.js';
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

import { useState } from 'react';

export function RequestQueue({ user, types, title, description: desc, readOnly: ro }) {
  const f = ui.tab['q' + types.join()] || 'pending';
  const [typeFilter, setTypeFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  let list = [
    ...db.requests.filter((r) => types.includes(r.type)),
    ...(types.includes('correction') ? db.corrections : []),
  ];
  const mine = (r) => r.routeTo.includes(user.role);
  if (!ro && !['gm', 'ceo', 'cofounder'].includes(user.role)) {
    list = list.filter((r) => mine(r) || r.empId === user.id);
  }

  const pendL = list.filter((r) => r.status === 'pending');
  const apprL = list.filter((r) => r.status === 'approved');
  const rejL = list.filter((r) => r.status === 'rejected');

  let shown = (
    f === 'pending' ? pendL : f === 'decided' ? list.filter((r) => r.status !== 'pending') : list
  ).sort((a, b) =>
    f === 'pending'
      ? a.createdAt.localeCompare(b.createdAt)
      : (b.decision ? b.decision.at : b.createdAt).localeCompare(
          a.decision ? a.decision.at : a.createdAt,
        ),
  );

  if (typeFilter) shown = shown.filter((r) => r.type === typeFilter);
  if (deptFilter) shown = shown.filter((r) => employeeById(r.empId)?.dept === deptFilter);
  if (statusFilter) shown = shown.filter((r) => r.status === statusFilter);
  if (fromDate) shown = shown.filter((r) => (r.from || r.date || r.createdAt.slice(0, 10)) >= fromDate);
  if (toDate) shown = shown.filter((r) => (r.to || r.date || r.createdAt.slice(0, 10)) <= toDate);

  const hasFilters = Boolean(typeFilter || deptFilter || statusFilter || fromDate || toDate);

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
    const wu = wfhUsed(r.empId, r.from.slice(0, 7));
    const ov = r.status === 'pending' && wu + r.days > db.policy.wfhPerMonth;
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

      <div className="stats">
        <StatCard label="Total requests" value={list.length} icon="hist" />
        <StatCard label="Pending approvals" value={pendL.length} tone="warn" icon="clock" />
        <StatCard label="Approved" value={apprL.length} tone="ok" icon="check" />
        <StatCard label="Rejected" value={rejL.length} tone="bad" icon="x" />
      </div>

      <Card>
        <div className="tt" style={{ justifyContent: 'space-between' }}>
          <Tabs
            name={'q' + types.join()}
            items={[
              ['pending', `Pending (${pendL.length})`],
              ['decided', `Decided (${list.length - pendL.length})`],
              ['all', `All (${list.length})`],
            ]}
            current={f}
          />
        </div>
        <DataTable
          columns={[
            { l: 'Request ID' },
            { l: 'Employee' },
            { l: 'Department' },
            { l: 'Request Type' },
            { l: 'Applied' },
            { l: 'When' },
            { l: 'Eligibility' },
            { l: f === 'pending' ? 'Pending Stage' : 'Status & Decision' },
            { l: '' },
          ]}
          rows={shown.map((r) => {
            const e = employeeById(r.empId);
            const dec = !ro && canDecide(user, r);
            const self = r.empId === user.id;
            return {
              onClick: () => viewRequest({ id: r.id }),
              cells: [
                <code style={{ fontSize: '12px', fontWeight: 600 }}>{r.id}</code>,
                <Person employee={e} detail={e?.code} />,
                e?.dept || '—',
                <>
                  <b>{requestLabel(r)}</b>
                  {r.attachment ? (
                    <>
                      <br />
                      <small className="muted">📎 {r.attachment}</small>
                    </>
                  ) : null}
                </>,
                <span className="nowrap">{formatDateTime(r.createdAt)}</span>,
                <RequestWhen request={r} />,
                elig(r),
                r.status === 'pending' ? (
                  <>
                    <Badge status="pending" />
                    <br />
                    <small className="muted">
                      Awaiting {r.routeTo.map((x) => ROLES[x]).join(' / ')}
                    </small>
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
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          openDecision({ v: 'approved', id: r.id });
                        }}
                        className="btn sm ok"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          openDecision({ v: 'rejected', id: r.id });
                        }}
                        className="btn sm bad"
                      >
                        Reject
                      </button>
                    </>
                  ) : null}
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      viewRequest({ id: r.id });
                    }}
                    className="btn sm gh"
                  >
                    Details
                  </button>
                  {can('override', user) &&
                  r.status !== 'pending' &&
                  r.type !== 'correction' &&
                  !ro ? (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openOverride({ id: r.id });
                      }}
                      className="btn sm gh"
                    >
                      Override
                    </button>
                  ) : null}
                </div>,
              ],
            };
          })}
          search="Search by ID, employee or reason"
          empty={
            hasFilters
              ? 'No requests match the selected filters.'
              : f === 'pending'
                ? 'All caught up — nothing waiting for a decision.'
                : 'No decided requests yet.'
          }
          tools={
            <>
              {types.length > 1 && (
                <Select
                  name="qtype"
                  options={[
                    ['', 'All types'],
                    ...types.map((t) => [
                      t,
                      t === 'leave'
                        ? 'Leave'
                        : t === 'permission'
                          ? 'Permission'
                          : t === 'wfh'
                            ? 'WFH'
                            : 'Attendance correction',
                    ]),
                  ]}
                  value={typeFilter}
                  onChange={(event) => setTypeFilter(event.target.value)}
                  aria-label="Request type"
                />
              )}
              <Select
                name="qdept"
                options={[['', 'All departments'], ...DEPARTMENTS]}
                value={deptFilter}
                onChange={(event) => setDeptFilter(event.target.value)}
                aria-label="Department"
              />
              {f !== 'pending' && (
                <Select
                  name="qstatus"
                  options={[
                    ['', 'All statuses'],
                    ['approved', 'Approved'],
                    ['rejected', 'Rejected'],
                    ['cancelled', 'Cancelled'],
                  ]}
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Status"
                />
              )}
              <input
                type="date"
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
                aria-label="From date"
                title="From date"
              />
              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                aria-label="To date"
                title="To date"
              />
              {hasFilters && (
                <button
                  type="button"
                  className="btn sm gh"
                  onClick={() => {
                    setTypeFilter('');
                    setDeptFilter('');
                    setStatusFilter('');
                    setFromDate('');
                    setToDate('');
                  }}
                >
                  Clear filters
                </button>
              )}
            </>
          }
        />
      </Card>
    </>
  );
}
