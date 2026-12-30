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
  return (
    <>
      <PageHeader
        title="HR Portal Access"
        subtitle="Authorized, read-only view of HR operations and employee attendance."
      />
      <p className="note">
        <Icon name="lock" />
        <span>View only. HR decisions and payroll remain with the HR Manager.</span>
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
      <Card title="Pending with HR">
        <DataTable
          columns={[{ l: 'Employee' }, { l: 'Request' }, { l: 'When' }, { l: 'Submitted' }]}
          rows={db.requests
            .filter((r) => r.status === 'pending' && r.routeTo.includes('hr'))
            .map((r) => ({
              cells: [
                <Person employee={employeeById(r.empId)} />,
                requestLabel(r),
                <RequestWhen request={r} />,
                formatDateTime(r.createdAt),
              ],
            }))}
          empty="Nothing pending with HR."
        />
      </Card>
    </>
  );
}
