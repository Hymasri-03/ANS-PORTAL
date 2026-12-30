import { Person } from './Avatar.jsx';
import { DataTable } from './DataTable.jsx';
import { Badge, Card, PageHeader, RequestWhen, Tabs } from './ui.jsx';
import { today } from '../lib/utils.js';
import { employeeById } from '../store/engine.js';
import { db, ui } from '../store/state.js';

export function RequestTracker({ type, title }) {
  const T = today();
  const f = ui.tab['t' + type] || 'upcoming';
  const list = db.requests
    .filter((r) => r.type === type && ['approved', 'pending'].includes(r.status))
    .filter((r) => {
      const a = type === 'permission' ? r.date : r.from,
        b = type === 'permission' ? r.date : r.to;
      return f === 'today' ? a <= T && b >= T : f === 'upcoming' ? b >= T : a < T;
    })
    .sort((a, b) =>
      (type === 'permission' ? a.date : a.from).localeCompare(
        type === 'permission' ? b.date : b.from,
      ),
    );
  return (
    <>
      <PageHeader title={title} subtitle="Approved and pending requests by date." />
      <Card>
        <div className="tt">
          <Tabs
            name={'t' + type}
            items={[
              ['today', 'Today'],
              ['upcoming', 'Today & upcoming'],
              ['past', 'Past'],
            ]}
            current={f}
          />
        </div>
        <DataTable
          columns={[
            { l: 'Employee' },
            { l: 'Department' },
            { l: 'When' },
            { l: 'Reason' },
            { l: 'Status' },
          ]}
          rows={(f === 'past' ? list.reverse() : list).map((r) => ({
            cells: [
              <Person employee={employeeById(r.empId)} />,
              employeeById(r.empId).dept,
              <RequestWhen request={r} />,
              r.reason,
              <Badge status={r.status} />,
            ],
          }))}
          search="Search employee"
          empty="No records for this period."
        />
      </Card>
    </>
  );
}
