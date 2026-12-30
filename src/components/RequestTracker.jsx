import { viewRequest } from '../actions/requests.jsx';
import { Person } from './Avatar.jsx';
import { DataTable } from './DataTable.jsx';
import { DepartmentFilter } from './DepartmentFilter.jsx';
import { Badge, Card, PageHeader, RequestWhen, StatCard, Tabs } from './ui.jsx';
import { today } from '../lib/utils.js';
import { employeeById } from '../store/engine.js';
import { db, ui } from '../store/state.js';

export function RequestTracker({ type, title }) {
  const T = today();
  const f = ui.tab['t' + type] || 'upcoming';

  const allOfType = db.requests.filter(
    (r) => r.type === type && ['approved', 'pending'].includes(r.status),
  );
  const todayCount = allOfType.filter((r) => {
    const a = type === 'permission' ? r.date : r.from;
    const b = type === 'permission' ? r.date : r.to;
    return a <= T && b >= T;
  }).length;
  const upcomingCount = allOfType.filter(
    (r) => (type === 'permission' ? r.date : r.to) >= T,
  ).length;
  const approvedCount = allOfType.filter((r) => r.status === 'approved').length;
  const pendingCount = allOfType.filter((r) => r.status === 'pending').length;

  let list = allOfType
    .filter((r) => {
      const a = type === 'permission' ? r.date : r.from;
      const b = type === 'permission' ? r.date : r.to;
      return f === 'today' ? a <= T && b >= T : f === 'upcoming' ? b >= T : a < T;
    })
    .sort((a, b) =>
      (type === 'permission' ? a.date : a.from).localeCompare(
        type === 'permission' ? b.date : b.from,
      ),
    );

  if (ui.dept) {
    list = list.filter((r) => employeeById(r.empId)?.dept === ui.dept);
  }

  return (
    <>
      <PageHeader title={title} subtitle="Approved and pending requests by date." />

      <div className="stats">
        <StatCard label="Active today" value={todayCount} tone="ok" icon="clock" />
        <StatCard label="Today & upcoming" value={upcomingCount} icon="cal" />
        <StatCard label="Approved" value={approvedCount} tone="ok" icon="check" />
        <StatCard label="Pending" value={pendingCount} tone="warn" icon="hist" />
      </div>

      <Card>
        <div className="tt">
          <Tabs
            name={'t' + type}
            items={[
              ['today', `Today (${todayCount})`],
              ['upcoming', `Today & upcoming (${upcomingCount})`],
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
            { l: '' },
          ]}
          rows={(f === 'past' ? list.reverse() : list).map((r) => {
            const emp = employeeById(r.empId);
            return {
              onClick: () => viewRequest({ id: r.id }),
              cells: [
                <Person employee={emp} detail={emp?.code} />,
                emp?.dept || '—',
                <RequestWhen request={r} />,
                r.reason,
                <Badge status={r.status} />,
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
          search="Search employee"
          tools={<DepartmentFilter />}
          empty="No records for this period."
        />
      </Card>
    </>
  );
}
