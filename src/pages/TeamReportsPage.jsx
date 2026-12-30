import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Card, PageHeader } from '../components/ui.jsx';
import { formatDate } from '../lib/utils.js';
import { employeeById, pmProjects } from '../store/engine.js';
import { db } from '../store/state.js';

export function TeamReportsPage({ user }) {
  const ps = pmProjects(user);
  const pids = new Set(ps.map((p) => p.id));
  const list = db.reports
    .filter((r) => pids.has(r.projectId))
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <PageHeader title="Daily Work Reports" subtitle="Reports submitted by your project teams." />
      <Card>
        <DataTable
          columns={[
            { l: 'Date' },
            { l: 'Member' },
            { l: 'Project' },
            { l: 'Hours', n: 1 },
            { l: 'Work done' },
            { l: 'Blockers' },
          ]}
          rows={list.map((r) => ({
            cells: [
              <span className="nowrap">{formatDate(r.date)}</span>,
              <Person employee={employeeById(r.empId)} />,
              (db.projects.find((p) => p.id === r.projectId) || {}).name,
              r.hours,
              r.summary,
              r.blockers ? <span style={{ color: 'var(--bad)' }}>{r.blockers}</span> : '—',
            ],
          }))}
          search="Search reports"
          empty="No reports from your teams yet."
        />
      </Card>
    </>
  );
}
