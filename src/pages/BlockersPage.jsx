import { DataTable } from '../components/DataTable.jsx';
import { Badge, Card, PageHeader, StatCard } from '../components/ui.jsx';
import { addDays, formatDate, today } from '../lib/utils.js';
import { nameOf, pmProjects } from '../store/engine.js';
import { db } from '../store/state.js';

export function BlockersPage({ user }) {
  const T = today();
  const ps = pmProjects(user);
  const pids = new Set(ps.map((p) => p.id));
  const bl = db.tasks.filter((t) => pids.has(t.projectId) && t.status === 'blocked');
  const od = db.tasks.filter((t) => pids.has(t.projectId) && t.status !== 'done' && t.due < T);
  const up = db.tasks.filter(
    (t) => pids.has(t.projectId) && t.status !== 'done' && t.due >= T && t.due <= addDays(T, 7),
  );
  const rb = db.reports.filter(
    (r) => pids.has(r.projectId) && r.blockers && r.date >= addDays(T, -7),
  );
  const tr = (t) => ({
    cells: [
      <b>{t.title}</b>,
      (db.projects.find((p) => p.id === t.projectId) || {}).name,
      nameOf(t.assignee),
      <span className="nowrap">{formatDate(t.due)}</span>,
      t.blocker ? (
        <span style={{ color: 'var(--bad)' }}>{t.blocker}</span>
      ) : (
        <Badge status={t.status} />
      ),
    ],
  });
  return (
    <>
      <PageHeader
        title="Blockers & Deadlines"
        subtitle="What’s stuck, what’s overdue and what’s due this week."
      />
      <div className="stats">
        <StatCard label="Blocked tasks" value={bl.length} tone="bad" icon="flag" />
        <StatCard label="Overdue" value={od.length} tone="warn" icon="clock" />
        <StatCard label="Due in 7 days" value={up.length} icon="cal" />
        <StatCard
          label="Reported blockers"
          value={rb.length}
          note="Last 7 days"
          tone="warn"
          icon="report"
        />
      </div>
      <Card title="Blocked">
        <DataTable
          columns={[
            { l: 'Task' },
            { l: 'Project' },
            { l: 'Owner' },
            { l: 'Due' },
            { l: 'Blocker' },
          ]}
          rows={bl.map(tr)}
          empty="No blocked tasks."
        />
      </Card>
      <Card title="Overdue">
        <DataTable
          columns={[{ l: 'Task' }, { l: 'Project' }, { l: 'Owner' }, { l: 'Due' }, { l: 'Status' }]}
          rows={od.map(tr)}
          empty="Nothing overdue."
        />
      </Card>
      <Card title="Due this week">
        <DataTable
          columns={[{ l: 'Task' }, { l: 'Project' }, { l: 'Owner' }, { l: 'Due' }, { l: 'Status' }]}
          rows={up.map(tr)}
          empty="Nothing due this week."
        />
      </Card>
    </>
  );
}
