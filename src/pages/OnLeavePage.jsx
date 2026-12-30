import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Approver, Badge, Card, PageHeader, RequestWhen, StatCard } from '../components/ui.jsx';
import { addDays, today } from '../lib/utils.js';
import { employeeById, requestLabel } from '../store/engine.js';
import { db } from '../store/state.js';

export function OnLeavePage() {
  const T = today();
  const end = addDays(T, 14);
  const list = db.requests
    .filter((r) => r.type === 'leave' && r.status === 'approved' && r.to >= T && r.from <= end)
    .sort((a, b) => a.from.localeCompare(b.from));
  const now = list.filter((r) => r.from <= T && r.to >= T);
  return (
    <>
      <PageHeader
        title="Employees on Leave"
        subtitle="Who is away today and over the next two weeks (approved leave only)."
      />
      <div className="stats">
        <StatCard label="On leave today" value={now.length} tone="leave" icon="leave" />
        <StatCard label="Next 14 days" value={list.length} note="Approved leaves" icon="cal" />
      </div>
      <Card>
        <DataTable
          columns={[
            { l: 'Employee' },
            { l: 'Department' },
            { l: 'Leave' },
            { l: 'Dates' },
            { l: 'Approved by' },
          ]}
          rows={list.map((r) => ({
            cells: [
              <Person employee={employeeById(r.empId)} />,
              employeeById(r.empId).dept,
              <>
                {requestLabel(r)}
                {r.from <= T ? (
                  <>
                    {' '}
                    <Badge status="leave" text="Today" />
                  </>
                ) : null}
              </>,
              <RequestWhen request={r} />,
              <Approver request={r} />,
            ],
          }))}
          empty="No approved leave in this period."
        />
      </Card>
    </>
  );
}
