import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Card, DayBadge, PageHeader } from '../components/ui.jsx';
import { today } from '../lib/utils.js';
import { dayInfo, employeeById, pmProjects } from '../store/engine.js';
import { db } from '../store/state.js';

export function TeamPage({ user }) {
  const T = today();
  const ids = [...new Set(pmProjects(user).flatMap((p) => p.members))];
  return (
    <>
      <PageHeader
        title="Teams"
        subtitle="Members across your projects with today’s attendance and open tasks. Salary data is not available to project managers."
      />
      <Card>
        <DataTable
          columns={[
            { l: 'Member' },
            { l: 'Projects' },
            { l: 'Today' },
            { l: 'Open tasks', n: 1 },
            { l: 'Blocked', n: 1 },
          ]}
          rows={ids.map((id) => {
            const e = employeeById(id);
            const tk = db.tasks.filter((t) => t.assignee === id && t.status !== 'done');
            return {
              cells: [
                <Person employee={e} />,
                pmProjects(user)
                  .filter((p) => p.members.includes(id))
                  .map((p) => p.name)
                  .join(', '),
                <DayBadge day={dayInfo(e, T, T)} />,
                tk.length,
                tk.filter((t) => t.status === 'blocked').length,
              ],
            };
          })}
          search="Search team member"
        />
      </Card>
    </>
  );
}
