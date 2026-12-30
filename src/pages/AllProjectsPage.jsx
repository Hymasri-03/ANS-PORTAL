import { DataTable } from '../components/DataTable.jsx';
import { Badge, Card, PageHeader } from '../components/ui.jsx';
import { formatDate } from '../lib/utils.js';
import { nameOf } from '../store/engine.js';
import { db } from '../store/state.js';

export function AllProjectsPage({ user }) {
  return (
    <>
      <PageHeader
        title={user.role === 'gm' ? 'Project Progress' : 'Projects'}
        subtitle="Progress, deadlines and blockers across every project."
      />
      <Card>
        <DataTable
          columns={[
            { l: 'Project' },
            { l: 'Project manager' },
            { l: 'Team', n: 1 },
            { l: 'Progress' },
            { l: 'Blockers', n: 1 },
            { l: 'Deadline' },
            { l: 'Status' },
          ]}
          rows={db.projects.map((p) => {
            const pt = db.tasks.filter((t) => t.projectId === p.id);
            const pc = pt.length
              ? Math.round((pt.filter((t) => t.status === 'done').length / pt.length) * 100)
              : 0;
            return {
              cells: [
                <>
                  <b>{p.name}</b>
                  <br />
                  <small className="muted">{p.desc}</small>
                </>,
                nameOf(p.pmId),
                p.members.length,
                <>
                  <div className="prog" style={{ minWidth: '90px' }}>
                    <i style={{ '--w': `${pc}%` }} />
                  </div>
                  <small className="muted">{pc}%</small>
                </>,
                pt.filter((t) => t.status === 'blocked').length,
                <span className="nowrap">{formatDate(p.deadline)}</span>,
                <Badge status={p.status} />,
              ],
            };
          })}
        />
      </Card>
    </>
  );
}
