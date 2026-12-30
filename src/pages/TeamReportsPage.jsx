import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Badge, Card, PageHeader, Select, StatCard } from '../components/ui.jsx';
import { formatDate } from '../lib/utils.js';
import { employeeById, nameOf, pmProjects } from '../store/engine.js';
import { db } from '../store/state.js';

import { useState } from 'react';

export function TeamReportsPage({ user }) {
  const [projFilter, setProjFilter] = useState('');
  const [empFilter, setEmpFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const ps = pmProjects(user);
  const pids = new Set(ps.map((p) => p.id));
  const memberIds = [...new Set(ps.flatMap((p) => p.members))];

  const allReports = db.reports
    .filter((r) => pids.has(r.projectId))
    .sort((a, b) => b.date.localeCompare(a.date));

  let list = allReports;
  if (projFilter) list = list.filter((r) => r.projectId === projFilter);
  if (empFilter) list = list.filter((r) => r.empId === empFilter);
  if (statusFilter === 'blocker') list = list.filter((r) => Boolean(r.blockers));
  if (statusFilter === 'clear') list = list.filter((r) => !r.blockers);
  if (fromDate) list = list.filter((r) => r.date >= fromDate);
  if (toDate) list = list.filter((r) => r.date <= toDate);

  const totalHours = allReports.reduce((sum, r) => sum + (Number(r.hours) || 0), 0);
  const blockerReports = allReports.filter((r) => Boolean(r.blockers)).length;
  const uniqueContributors = new Set(allReports.map((r) => r.empId)).size;
  const hasFilters = Boolean(projFilter || empFilter || statusFilter || fromDate || toDate);

  return (
    <>
      <PageHeader
        title="Daily Work Reports"
        subtitle="Structured review of daily reports submitted by your assigned project teams."
      />

      <div className="stats">
        <StatCard label="Total reports" value={allReports.length} icon="report" />
        <StatCard label="Total hours logged" value={`${totalHours}h`} tone="ok" icon="clock" />
        <StatCard
          label="Reports with blockers"
          value={blockerReports}
          tone={blockerReports ? 'bad' : 'ok'}
          icon="flag"
        />
        <StatCard label="Team contributors" value={uniqueContributors} icon="users" />
      </div>

      <Card>
        <DataTable
          columns={[
            { l: 'Date' },
            { l: 'Employee' },
            { l: 'Project' },
            { l: 'Hours', n: 1 },
            { l: 'Work summary' },
            { l: 'Blockers' },
            { l: 'Status' },
          ]}
          rows={list.map((r) => {
            const emp = employeeById(r.empId);
            return {
              cells: [
                <span className="nowrap">{formatDate(r.date)}</span>,
                <Person employee={emp} detail={emp?.code} />,
                (ps.find((p) => p.id === r.projectId) || {}).name || '—',
                `${r.hours}h`,
                r.summary,
                r.blockers ? <span style={{ color: 'var(--bad)' }}>{r.blockers}</span> : '—',
                r.blockers ? (
                  <Badge status="bad" text="Blocker reported" />
                ) : (
                  <Badge status="ok" text="Logged" />
                ),
              ],
            };
          })}
          search="Search reports by member, project or work done"
          empty="No reports match the selected filters."
          tools={
            <>
              <Select
                name="rpProj"
                options={[['', 'All projects'], ...ps.map((p) => [p.id, p.name])]}
                value={projFilter}
                onChange={(event) => setProjFilter(event.target.value)}
                aria-label="Project"
              />
              <Select
                name="rpEmp"
                options={[['', 'All team members'], ...memberIds.map((id) => [id, nameOf(id)])]}
                value={empFilter}
                onChange={(event) => setEmpFilter(event.target.value)}
                aria-label="Employee"
              />
              <Select
                name="rpStatus"
                options={[
                  ['', 'All statuses'],
                  ['blocker', 'With blockers'],
                  ['clear', 'No blockers'],
                ]}
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Report status"
              />
              <input
                type="date"
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
                aria-label="From date"
                title="From date"
              />
              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                aria-label="To date"
                title="To date"
              />
              {hasFilters && (
                <button
                  type="button"
                  className="btn sm gh"
                  onClick={() => {
                    setProjFilter('');
                    setEmpFilter('');
                    setStatusFilter('');
                    setFromDate('');
                    setToDate('');
                  }}
                >
                  Clear filters
                </button>
              )}
            </>
          }
        />
      </Card>
    </>
  );
}
