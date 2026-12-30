import { selectPayrollMonth } from '../actions/navigation.js';
import { openDecision, viewRequest } from '../actions/requests.jsx';
import { openRequirementDecision } from '../actions/requirements.jsx';
import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import {
  Approver,
  Badge,
  Card,
  PageHeader,
  RequestWhen,
  Select,
  StatCard,
  Tabs,
} from '../components/ui.jsx';
import { DEPARTMENTS, ROLES } from '../data/constants.js';
import { MONTHS, formatDate, formatDateTime, formatINR } from '../lib/utils.js';
import { can, canDecide, employeeById, myQueue, requestLabel } from '../store/engine.js';
import { db, ui } from '../store/state.js';

import { useState } from 'react';

export function ApprovalsPage({ user }) {
  const q = myQueue(user, ['leave', 'permission', 'wfh', 'correction']);
  const canReq = can('reqDecide', user);
  const canPay = can('payroll', user);
  const rq = canReq ? db.requirements.filter((r) => r.status === 'pending') : [];
  const pr = canPay
    ? db.payroll.filter(
        (r) =>
          (user.role === 'gm' && r.status === 'prepared') ||
          (db.policy.payrollFinal.includes(user.role) && r.status === 'verified'),
      )
    : [];

  const cat = ui.tab.apprCat || 'all';
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const routedHistory = [
    ...db.requests.filter((r) => r.routeTo.includes(user.role) && r.empId !== user.id),
    ...db.corrections.filter((c) => c.routeTo.includes(user.role) && c.empId !== user.id),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const approvedCount = routedHistory.filter((r) => r.status === 'approved').length;
  const rejectedCount = routedHistory.filter((r) => r.status === 'rejected').length;

  const leavePend = q.filter((r) => r.type === 'leave').length;
  const permPend = q.filter((r) => r.type === 'permission').length;
  const wfhPend = q.filter((r) => r.type === 'wfh').length;
  const corrPend = q.filter((r) => r.type === 'correction').length;

  const catItems = [
    ['all', `All Requests (${q.length})`],
    ['leave', `Leave (${leavePend})`],
    ['permission', `Permission (${permPend})`],
    ['wfh', `WFH (${wfhPend})`],
    ['correction', `Corrections (${corrPend})`],
  ];
  if (canReq) catItems.push(['requirements', `Requirements (${rq.length})`]);
  if (canPay) catItems.push(['payroll', `Payroll (${pr.length})`]);

  const showReqTable = !['requirements', 'payroll'].includes(cat);
  let tableRows = routedHistory;
  if (['leave', 'permission', 'wfh', 'correction'].includes(cat)) {
    tableRows = tableRows.filter((r) => r.type === cat);
  }
  if (statusFilter) tableRows = tableRows.filter((r) => r.status === statusFilter);
  if (deptFilter) tableRows = tableRows.filter((r) => employeeById(r.empId)?.dept === deptFilter);
  if (fromDate) {
    tableRows = tableRows.filter((r) => (r.from || r.date || r.createdAt.slice(0, 10)) >= fromDate);
  }
  if (toDate) {
    tableRows = tableRows.filter((r) => (r.to || r.date || r.createdAt.slice(0, 10)) <= toDate);
  }
  const hasFilters = Boolean(deptFilter || statusFilter !== 'pending' || fromDate || toDate);

  return (
    <>
      <PageHeader
        title="Approvals"
        subtitle="Everything waiting on you: HR’s own requests, escalations, requirements and payroll."
      />
      <div className="stats">
        <StatCard
          label="Total routed"
          value={routedHistory.length}
          note="In your approval scope"
          icon="hist"
        />
        <StatCard
          label="Pending approvals"
          value={q.length + rq.length + pr.length}
          note="Requires your action"
          tone="warn"
          icon="clock"
        />
        <StatCard label="Approved" value={approvedCount} tone="ok" icon="check" />
        <StatCard label="Rejected" value={rejectedCount} tone="bad" icon="x" />
        {canReq && (
          <StatCard
            label="Requirements"
            value={rq.length}
            note="From Admin"
            icon="box"
            to="requirements"
          />
        )}
        {canPay && (
          <StatCard
            label="Payroll"
            value={pr.length}
            note={pr.length ? 'Needs your action' : 'Nothing pending'}
            tone="ok"
            icon="pay"
            to="payroll"
          />
        )}
      </div>

      <Card>
        <div className="tt">
          <Tabs name="apprCat" items={catItems} current={cat} />
        </div>

        {showReqTable && (
          <DataTable
            columns={[
              { l: 'Request ID' },
              { l: 'Employee' },
              { l: 'Department' },
              { l: 'Request Type' },
              { l: 'Applied' },
              { l: 'When' },
              { l: 'Status' },
              { l: 'Approval Stage' },
              { l: '' },
            ]}
            rows={tableRows.map((r) => {
              const e = employeeById(r.empId);
              const dec = canDecide(user, r);
              return {
                onClick: () => viewRequest({ id: r.id }),
                cells: [
                  <code style={{ fontSize: '12px', fontWeight: 600 }}>{r.id}</code>,
                  <Person employee={e} detail={e?.code} />,
                  e?.dept || '—',
                  <b>{requestLabel(r)}</b>,
                  <span className="nowrap">{formatDateTime(r.createdAt)}</span>,
                  <RequestWhen request={r} />,
                  <Badge status={r.status} />,
                  r.status === 'pending' ? (
                    <small className="muted">
                      Pending {r.routeTo.map((x) => ROLES[x]).join(' / ')}
                    </small>
                  ) : (
                    <Approver request={r} />
                  ),
                  <div className="ra">
                    {dec && (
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
                    )}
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
                  </div>,
                ],
              };
            })}
            search="Search by ID, employee or reason"
            empty="No requests match the selected filters."
            tools={
              <>
                <Select
                  name="apprDept"
                  options={[['', 'All departments'], ...DEPARTMENTS]}
                  value={deptFilter}
                  onChange={(event) => setDeptFilter(event.target.value)}
                  aria-label="Department"
                />
                <Select
                  name="apprStatus"
                  options={[
                    ['pending', 'Pending'],
                    ['', 'All statuses'],
                    ['approved', 'Approved'],
                    ['rejected', 'Rejected'],
                    ['cancelled', 'Cancelled'],
                  ]}
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Status"
                />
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
                      setDeptFilter('');
                      setStatusFilter('pending');
                      setFromDate('');
                      setToDate('');
                    }}
                  >
                    Reset
                  </button>
                )}
              </>
            }
          />
        )}

        {cat === 'requirements' && canReq && (
          <DataTable
            columns={[{ l: 'Requirement' }, { l: 'Cost', n: 1 }, { l: 'Priority' }, { l: '' }]}
            rows={rq.map((r) => ({
              cells: [
                <>
                  <b>{r.title}</b>
                  <br />
                  <small className="muted">
                    {r.category} · needed by {formatDate(r.needBy)}
                  </small>
                </>,
                formatINR(r.cost),
                <Badge
                  status={r.priority === 'High' || r.priority === 'Critical' ? 'pending' : 'todo'}
                  text={r.priority}
                />,
                <div className="ra">
                  <button
                    type="button"
                    onClick={() => openRequirementDecision({ v: 'approved', id: r.id })}
                    className="btn sm ok"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => openRequirementDecision({ v: 'on hold', id: r.id })}
                    className="btn sm gh"
                  >
                    Hold
                  </button>
                  <button
                    type="button"
                    onClick={() => openRequirementDecision({ v: 'rejected', id: r.id })}
                    className="btn sm bad"
                  >
                    Reject
                  </button>
                </div>,
              ],
            }))}
            empty="No pending requirements."
          />
        )}

        {cat === 'payroll' && canPay && (
          <div className="list">
            {pr.length ? (
              pr.map((r, index) => {
                const [y, m] = r.month.split('-');
                return (
                  <div key={index} className="li">
                    <div className="grow">
                      <b>
                        {MONTHS[m - 1]} {y} payroll
                      </b>
                      <small>{r.lines.length} employees</small>
                    </div>
                    <Badge status={r.status} />
                    <a
                      onClick={() => selectPayrollMonth({ m: r.month })}
                      className="btn sm"
                      href="#payroll"
                    >
                      Open payroll
                    </a>
                  </div>
                );
              })
            ) : (
              <div className="empty-s">No payroll runs waiting on your approval.</div>
            )}
          </div>
        )}
      </Card>

      {cat === 'all' && rq.length > 0 && (
        <Card title="Requirements awaiting decision">
          <DataTable
            columns={[{ l: 'Requirement' }, { l: 'Cost', n: 1 }, { l: 'Priority' }, { l: '' }]}
            rows={rq.map((r) => ({
              cells: [
                <>
                  <b>{r.title}</b>
                  <br />
                  <small className="muted">
                    {r.category} · needed by {formatDate(r.needBy)}
                  </small>
                </>,
                formatINR(r.cost),
                <Badge
                  status={r.priority === 'High' || r.priority === 'Critical' ? 'pending' : 'todo'}
                  text={r.priority}
                />,
                <div className="ra">
                  <button
                    type="button"
                    onClick={() => openRequirementDecision({ v: 'approved', id: r.id })}
                    className="btn sm ok"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => openRequirementDecision({ v: 'on hold', id: r.id })}
                    className="btn sm gh"
                  >
                    Hold
                  </button>
                  <button
                    type="button"
                    onClick={() => openRequirementDecision({ v: 'rejected', id: r.id })}
                    className="btn sm bad"
                  >
                    Reject
                  </button>
                </div>,
              ],
            }))}
          />
        </Card>
      )}
      {cat === 'all' &&
        pr.map((r, index) => {
          const [y, m] = r.month.split('-');
          return (
            <Card key={index} title={`${MONTHS[m - 1]} ${y} payroll`}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <Badge status={r.status} />
                <a onClick={() => selectPayrollMonth({ m: r.month })} className="btn" href="#payroll">
                  Open payroll
                </a>
              </div>
            </Card>
          );
        })}
    </>
  );
}
