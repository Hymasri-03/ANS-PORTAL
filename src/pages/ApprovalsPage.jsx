import { selectPayrollMonth } from '../actions/navigation.js';
import { openDecision } from '../actions/requests.jsx';
import { openRequirementDecision } from '../actions/requirements.jsx';
import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Badge, Card, PageHeader, RequestWhen, StatCard } from '../components/ui.jsx';
import { MONTHS, formatDate, formatINR } from '../lib/utils.js';
import { can, employeeById, myQueue, requestLabel } from '../store/engine.js';
import { db } from '../store/state.js';

export function ApprovalsPage({ user }) {
  const q = myQueue(user, ['leave', 'permission', 'wfh', 'correction']);
  const rq = can('reqDecide', user) ? db.requirements.filter((r) => r.status === 'pending') : [];
  const pr = db.payroll.filter(
    (r) =>
      (user.role === 'gm' && r.status === 'prepared') ||
      (db.policy.payrollFinal.includes(user.role) && r.status === 'verified'),
  );
  return (
    <>
      <PageHeader
        title="Approvals"
        subtitle="Everything waiting on you: HR’s own requests, escalations, requirements and payroll."
      />
      <div className="stats">
        <StatCard label="Requests" value={q.length} note="Routed to you" tone="warn" icon="hist" />
        <StatCard
          label="Requirements"
          value={rq.length}
          note="From Admin"
          icon="box"
          to="requirements"
        />
        <StatCard
          label="Payroll"
          value={pr.length}
          note={pr.length ? 'Needs your action' : 'Nothing pending'}
          tone="ok"
          icon="pay"
          to="payroll"
        />
      </div>
      <Card title="Requests routed to you">
        <DataTable
          columns={[{ l: 'Employee' }, { l: 'Request' }, { l: 'When' }, { l: 'Reason' }, { l: '' }]}
          rows={q.map((r) => ({
            cells: [
              <Person employee={employeeById(r.empId)} />,
              <b>{requestLabel(r)}</b>,
              <RequestWhen request={r} />,
              r.reason,
              <div className="ra">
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
              </div>,
            ],
          }))}
          empty="Nothing waiting on you."
        />
      </Card>
      {rq.length ? (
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
                    onClick={() => openRequirementDecision({ v: 'approved', id: r.id })}
                    className="btn sm ok"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => openRequirementDecision({ v: 'on hold', id: r.id })}
                    className="btn sm gh"
                  >
                    Hold
                  </button>
                  <button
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
      ) : null}
      {pr.map((r, index) => {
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
