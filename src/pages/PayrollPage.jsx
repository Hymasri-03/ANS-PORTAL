import {
  calculatePayroll,
  openPayAdjustment,
  openReturnPayroll,
  publishPayroll,
  submitPayroll,
  verifyPayroll,
  viewPayslip,
} from '../actions/payroll.jsx';
import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { DepartmentFilter } from '../components/DepartmentFilter.jsx';
import { Icon } from '../components/Icon.jsx';
import { Badge, Card, PageHeader, Select, StatCard } from '../components/ui.jsx';
import { ROLES, STATUS } from '../data/constants.js';
import { pageTitle } from '../data/navigation.js';
import { MONTHS, MONTHS_SHORT, formatDateTime, formatINR, today } from '../lib/utils.js';
import { employeeById, nameOf, netPay, payrollMonths } from '../store/engine.js';
import { db, ui } from '../store/state.js';
import { setFilter } from '../store/store.js';

import { useState } from 'react';

export function PayrollPage({ user }) {
  const [lineFilter, setLineFilter] = useState('');
  const ms = payrollMonths();
  const latest = db.payroll.slice().sort((a, b) => b.month.localeCompare(a.month))[0];
  const mo = ui.pay || (latest ? latest.month : ms[1]);
  const run = db.payroll.find((r) => r.month === mo);
  const [y, m] = mo.split('-');
  const cur = mo === today().slice(0, 7);

  const st = run ? run.status : 'none';
  const order = { none: 0, draft: 0, returned: 0, prepared: 1, verified: 2, published: 3 };

  const stageHistory = (targetStatus) =>
    run && run.history
      ? run.history
          .slice()
          .reverse()
          .find((h) => h.status === targetStatus)
      : null;

  const flow = [
    ['HR prepares', 'HR Manager · Calculate & submit', stageHistory('prepared')],
    ['GM verifies', 'General Manager · Check & verify', stageHistory('verified')],
    ['CEO approves', 'Founder / CEO · Approve & publish', stageHistory('published')],
  ];

  const step = (
    <div className="steps">
      {flow.map(([l, s, h], i) => {
        const done = order[st] > i;
        const curS = order[st] === i;
        return (
          <div key={i} className={`step${done ? ' done' : ''}${curS ? ' cur' : ''}`}>
            <i>{done ? <Icon name="check" size={16} /> : i + 1}</i>
            <div>
              <b>{l}</b>
              <small>{s}</small>
              {h ? (
                <small style={{ display: 'block', marginTop: 2 }}>
                  {nameOf(h.by)} · {formatDateTime(h.at)}
                  {h.remarks ? ` · ${h.remarks}` : ''}
                </small>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );

  let acts = '';
  if (user.role === 'hr' && (!run || ['draft', 'returned'].includes(st))) {
    acts = (
      <>
        <button onClick={() => calculatePayroll({ m: mo })} className="btn gh">
          <Icon name="chart" />
          {run ? 'Recalculate' : 'Calculate'} from attendance
        </button>
        {run ? (
          <button onClick={() => submitPayroll({ m: mo })} className="btn">
            <Icon name="arrow" />
            Submit to GM
          </button>
        ) : null}
      </>
    );
  }
  if (user.role === 'gm' && st === 'prepared') {
    acts = (
      <>
        <button onClick={() => openReturnPayroll({ m: mo })} className="btn bad">
          Return to HR
        </button>
        <button onClick={() => verifyPayroll({ m: mo })} className="btn ok">
          <Icon name="check" />
          {'Verify & send to CEO'}
        </button>
      </>
    );
  }
  if (db.policy.payrollFinal.includes(user.role) && st === 'verified') {
    acts = (
      <>
        <button onClick={() => openReturnPayroll({ m: mo })} className="btn bad">
          Return to HR
        </button>
        <button onClick={() => publishPayroll({ m: mo })} className="btn ok">
          <Icon name="check" />
          {'Approve & publish payslips'}
        </button>
      </>
    );
  }

  const allLines = run ? run.lines : [];
  let lines = allLines;
  if (ui.dept) {
    lines = lines.filter((l) => employeeById(l.empId)?.dept === ui.dept);
  }
  if (lineFilter === 'lop') {
    lines = lines.filter((l) => l.lop > 0);
  } else if (lineFilter === 'adj') {
    lines = lines.filter((l) => l.adj && l.adj.length > 0);
  }

  const tot = allLines.reduce(
    (t, l) => ({ g: t.g + l.gross, d: t.d + (l.gross - netPay(l)), n: t.n + netPay(l) }),
    { g: 0, d: 0, n: 0 },
  );
  const editable = user.role === 'hr' && run && ['draft', 'returned'].includes(st);

  const pendingVerificationRuns = db.payroll.filter((r) => r.status === 'prepared').length;
  const pendingApprovalRuns = db.payroll.filter((r) => r.status === 'verified').length;
  const publishedRuns = db.payroll.filter((r) => r.status === 'published').length;

  const roleNote =
    user.role === 'hr'
      ? 'HR Workspace: Calculate from attendance, adjust components if needed, and submit to GM.'
      : user.role === 'gm'
        ? 'GM Verification: Review attendance-linked calculations, verify accuracy, or return to HR.'
        : user.role === 'ceo'
          ? 'CEO Approval: Final sign-off publishes payslips to employees.'
          : 'Executive View: Read-only payroll visibility; final approval authority rests with the CEO.';

  const hist =
    run && run.history.length ? (
      <div className="hist">
        {run.history
          .slice()
          .reverse()
          .map((h, index) => (
            <div key={index}>
              <b>{(STATUS[h.status] || [h.status])[0]}</b> — {nameOf(h.by)} ({ROLES[h.role]})
              <small>
                {formatDateTime(h.at)}
                {h.remarks ? ' · ' + h.remarks : ''}
              </small>
            </div>
          ))}
      </div>
    ) : (
      <div className="empty-s">No activity yet.</div>
    );

  return (
    <>
      <PageHeader
        title={pageTitle(user, 'payroll')}
        subtitle={roleNote}
        actions={
          <Select
            name="m"
            options={ms.map((x) => {
              const [a, b] = x.split('-');
              return [x, `${MONTHS[b - 1]} ${a}`];
            })}
            value={mo}
            onChange={(event) => setFilter('pay', event.target.value)}
            aria-label="Payroll month"
            style={{ width: 'auto' }}
          />
        }
      />

      <p className="note warn">
        <Icon name="alert" />
        <span>
          Statutory items (PF, ESI, professional tax) apply only where enabled for each employee and
          must be confirmed against current law before a real run. Sample salary data is shown.
        </span>
      </p>

      <div className="stats">
        <StatCard label="Payroll month" value={`${MONTHS_SHORT[m - 1]} ${y}`} icon="cal" />
        <StatCard label="Employees in run" value={allLines.length} icon="users" />
        <StatCard
          label="Pending verification"
          value={pendingVerificationRuns}
          tone={pendingVerificationRuns ? 'warn' : ''}
          icon="clock"
        />
        <StatCard
          label="Pending approval"
          value={pendingApprovalRuns}
          tone={pendingApprovalRuns ? 'warn' : ''}
          icon="check"
        />
        <StatCard label="Published runs" value={publishedRuns} tone="ok" icon="pay" />
      </div>

      <Card title={`${MONTHS[m - 1]} ${y} payroll workflow`}>
        {step}
        {cur ? (
          <p className="note" style={{ marginTop: '10px' }}>
            <Icon name="alert" />
            <span>
              {MONTHS[m - 1]} is still in progress. Run payroll after the month closes and
              attendance is verified.
            </span>
          </p>
        ) : null}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            marginTop: '14px',
          }}
        >
          <div>{run ? <Badge status={st} /> : <Badge status="draft" text="Not started" />}</div>
          <div className="btn-row">{acts}</div>
        </div>
      </Card>

      {run ? (
        <>
          <div className="stats">
            <StatCard label="Employees" value={allLines.length} icon="users" />
            <StatCard label="Gross payout" value={formatINR(tot.g)} icon="rupee" />
            <StatCard
              label="Total deductions"
              value={formatINR(tot.d)}
              note="PF, ESI, PT and adjustments"
              tone="warn"
              icon="chart"
            />
            <StatCard label="Net payout" value={formatINR(tot.n)} tone="ok" icon="pay" />
          </div>

          <Card title={`Payroll lines (${lines.length})`}>
            <DataTable
              columns={[
                { l: 'Employee' },
                { l: 'Department & Role' },
                { l: 'Paid days', n: 1 },
                { l: 'LOP', n: 1 },
                { l: 'Basic', n: 1 },
                { l: 'Gross', n: 1 },
                { l: 'PF', n: 1 },
                { l: 'ESI', n: 1 },
                { l: 'PT', n: 1 },
                { l: 'Adj.', n: 1 },
                { l: 'Net', n: 1 },
                { l: '' },
              ]}
              rows={lines.map((l) => {
                const e = employeeById(l.empId);
                const adj = l.adj.reduce((s, a) => s + a.amount, 0);
                return {
                  cells: [
                    <Person employee={e} detail={e ? e.code : ''} />,
                    <>
                      <b>{e ? e.dept : '—'}</b>
                      <br />
                      <small className="muted">{e ? e.desig : ''}</small>
                    </>,
                    `${l.paid}/${l.tw}`,
                    l.lop || 0,
                    formatINR(l.earn.basic),
                    formatINR(l.gross),
                    formatINR(l.ded.pf),
                    formatINR(l.ded.esi),
                    formatINR(l.ded.pt),
                    adj ? (adj > 0 ? '+' : '−') + formatINR(Math.abs(adj)) : '—',
                    <b>{formatINR(netPay(l))}</b>,
                    <div className="ra">
                      <button
                        type="button"
                        onClick={() => viewPayslip({ run: run.id, emp: l.empId })}
                        className="btn sm gh"
                      >
                        View
                      </button>
                      {editable ? (
                        <button
                          type="button"
                          onClick={() => openPayAdjustment({ run: run.id, emp: l.empId })}
                          className="btn sm gh"
                        >
                          Adjust
                        </button>
                      ) : null}
                    </div>,
                  ],
                };
              })}
              search="Search employee by name or ID"
              tools={
                <>
                  <DepartmentFilter />
                  <Select
                    name="lineFilter"
                    options={[
                      ['', 'All employees'],
                      ['lop', 'With LOP days'],
                      ['adj', 'With adjustments'],
                    ]}
                    value={lineFilter}
                    onChange={(event) => setLineFilter(event.target.value)}
                    aria-label="Filter payroll lines"
                  />
                </>
              }
            />
          </Card>
        </>
      ) : (
        <Card>
          <div className="empty-s">
            {user.role === 'hr'
              ? 'Calculate this month from attendance to start the run.'
              : 'HR hasn’t prepared this month yet.'}
          </div>
        </Card>
      )}
      <Card title="Approval trail">{hist}</Card>
    </>
  );
}
