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
import { Icon } from '../components/Icon.jsx';
import { Badge, Card, PageHeader, Select, StatCard } from '../components/ui.jsx';
import { ROLES, STATUS } from '../data/constants.js';
import { pageTitle } from '../data/navigation.js';
import { MONTHS, formatDateTime, formatINR, today } from '../lib/utils.js';
import { employeeById, nameOf, netPay, payrollMonths } from '../store/engine.js';
import { db, ui } from '../store/state.js';
import { setFilter } from '../store/store.js';

export function PayrollPage({ user }) {
  const ms = payrollMonths();
  const latest = db.payroll.slice().sort((a, b) => b.month.localeCompare(a.month))[0];
  const mo = ui.pay || (latest ? latest.month : ms[1]);
  const run = db.payroll.find((r) => r.month === mo);
  const [y, m] = mo.split('-');
  const cur = mo === today().slice(0, 7);
  const flow = [
    ['HR prepares', 'Calculate & submit'],
    ['GM verifies', 'Check & verify'],
    ['CEO approves', 'Approve & publish'],
  ];
  const st = run ? run.status : 'none';
  const order = { none: 0, draft: 0, returned: 0, prepared: 1, verified: 2, published: 3 };
  const step = (
    <div className="steps">
      {flow.map(([l, s], i) => {
        const done = order[st] > i,
          curS = order[st] === i;
        return (
          <div key={i} className={`step${done ? ' done' : ''}${curS ? ' cur' : ''}`}>
            <i>{done ? <Icon name="check" size={16} /> : i + 1}</i>
            <div>
              <b>{l}</b>
              <small>{s}</small>
            </div>
          </div>
        );
      })}
    </div>
  );
  let acts = '';
  if (user.role === 'hr' && (!run || ['draft', 'returned'].includes(st)))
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
  if (user.role === 'gm' && st === 'prepared')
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
  if (db.policy.payrollFinal.includes(user.role) && st === 'verified')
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
  const lines = run ? run.lines : [];
  const tot = lines.reduce(
    (t, l) => ({ g: t.g + l.gross, d: t.d + (l.gross - netPay(l)), n: t.n + netPay(l) }),
    { g: 0, d: 0, n: 0 },
  );
  const editable = user.role === 'hr' && run && ['draft', 'returned'].includes(st);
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
        subtitle="HR prepares from verified attendance and imported salary structures → GM verifies → Founder/CEO approves → payslips are published."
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
      <Card title={`${MONTHS[m - 1]} ${y} payroll`}>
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
            <StatCard label="Employees" value={lines.length} icon="users" />
            <StatCard label="Gross payout" value={formatINR(tot.g)} icon="rupee" />
            <StatCard
              label="Deductions"
              value={formatINR(tot.d)}
              note="PF, ESI, PT and adjustments"
              tone="warn"
              icon="chart"
            />
            <StatCard label="Net payout" value={formatINR(tot.n)} tone="ok" icon="pay" />
          </div>
          <Card title="Payroll lines">
            <DataTable
              columns={[
                { l: 'Employee' },
                { l: 'Paid days', n: 1 },
                { l: 'LOP', n: 1 },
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
                    `${l.paid}/${l.tw}`,
                    l.lop || 0,
                    formatINR(l.gross),
                    formatINR(l.ded.pf),
                    formatINR(l.ded.esi),
                    formatINR(l.ded.pt),
                    adj ? (adj > 0 ? '+' : '−') + formatINR(Math.abs(adj)) : '—',
                    <b>{formatINR(netPay(l))}</b>,
                    <div className="ra">
                      <button
                        onClick={() => viewPayslip({ run: run.id, emp: l.empId })}
                        className="btn sm gh"
                      >
                        View
                      </button>
                      {editable ? (
                        <button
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
              search="Search employee"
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
