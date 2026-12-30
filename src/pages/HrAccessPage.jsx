import { viewRequest } from '../actions/requests.jsx';
import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Icon } from '../components/Icon.jsx';
import { Card, PageHeader, RequestWhen, StatCard } from '../components/ui.jsx';
import { formatDateTime, today } from '../lib/utils.js';
import { employeeById, requestLabel, todayOrg } from '../store/engine.js';
import { db } from '../store/state.js';

export function HrAccessPage() {
  const o = todayOrg(today());
  const pend = (t) =>
    db.requests.filter((r) => r.type === t && r.status === 'pending' && r.routeTo.includes('hr'))
      .length;
  const hrPendingRequests = db.requests
    .filter((r) => r.status === 'pending' && r.routeTo.includes('hr'))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <PageHeader
        title="HR Portal Access"
        subtitle="Authorized, read-only view of HR operations and employee attendance. Separated from general administrative records."
      />
      <p className="note">
        <Icon name="lock" />
        <span>
          View only. HR decisions, leave balance adjustments, and confidential payroll remain
          restricted to the HR Manager.
        </span>
      </p>
      <div className="stats">
        <StatCard
          label="Present today"
          value={o.present}
          tone="ok"
          icon="check"
          to="org-attendance"
        />
        <StatCard label="On leave" value={o.leave} tone="leave" icon="leave" to="on-leave" />
        <StatCard label="WFH" value={o.wfh} tone="wfh" icon="wfh" to="t-wfh" />
        <StatCard
          label="HR leave queue"
          value={pend('leave')}
          note="Pending with HR"
          tone="warn"
          icon="leave"
        />
        <StatCard label="HR permission queue" value={pend('permission')} tone="warn" icon="perm" />
        <StatCard label="HR WFH queue" value={pend('wfh')} tone="warn" icon="wfh" />
        <StatCard
          label="Corrections"
          value={db.corrections.filter((c) => c.status === 'pending').length}
          note="Pending review"
          tone="warn"
          icon="edit"
        />
      </div>
      <Card title="Pending with HR (Read-only)">
        <DataTable
          columns={[
            { l: 'Employee' },
            { l: 'Department' },
            { l: 'Request' },
            { l: 'When' },
            { l: 'Submitted' },
            { l: '' },
          ]}
          rows={hrPendingRequests.map((r) => {
            const e = employeeById(r.empId);
            return {
              onClick: () => viewRequest({ id: r.id }),
              cells: [
                <Person employee={e} detail={e?.code} />,
                e?.dept || '—',
                requestLabel(r),
                <RequestWhen request={r} />,
                formatDateTime(r.createdAt),
                <div className="ra">
                  <button
                    type="button"
                    className="btn sm gh"
                    onClick={(event) => {
                      event.stopPropagation();
                      viewRequest({ id: r.id });
                    }}
                  >
                    Details
                  </button>
                </div>,
              ],
            };
          })}
          search="Search HR queue"
          empty="Nothing pending with HR."
        />
      </Card>
    </>
  );
}
