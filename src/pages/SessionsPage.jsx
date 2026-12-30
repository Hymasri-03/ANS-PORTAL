import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { DepartmentFilter } from '../components/DepartmentFilter.jsx';
import { Badge, Card, PageHeader, Select, StatCard } from '../components/ui.jsx';
import { DEMO_IDS } from '../data/constants.js';
import {
  addDays,
  createRng,
  formatDay,
  formatDuration,
  formatTime,
  hash,
  toDateKey,
  today,
} from '../lib/utils.js';
import { dayInfo } from '../store/engine.js';
import { db, ui } from '../store/state.js';
import { setFilter } from '../store/store.js';

import { useState } from 'react';

export function SessionsPage() {
  const T = today();
  const fromDate = ui.date || T;
  const [toDate, setToDate] = useState('');
  const [sessionState, setSessionState] = useState('');
  const effTo = toDate && toDate >= fromDate ? toDate : fromDate;

  const dates = [];
  let cursor = fromDate;
  while (cursor <= effTo && dates.length < 7) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
  }
  const actualTo = dates[dates.length - 1] || fromDate;

  let employees = db.employees.filter((e) => e.status !== 'Inactive' && e.join <= actualTo);
  if (ui.dept) employees = employees.filter((e) => e.dept === ui.dept);

  const rows = [];
  for (const ds of dates.slice().reverse()) {
    for (const e of employees) {
      if (e.join > ds) continue;
      const stored = db.sessions.filter(
        (s) => s.empId === e.id && toDateKey(new Date(s.in)) === ds,
      );
      for (const s of stored) {
        const a = new Date(s.in);
        const b = s.out ? new Date(s.out) : null;
        rows.push({
          e,
          ds,
          li: a.getHours() * 60 + a.getMinutes(),
          lo: b ? b.getHours() * 60 + b.getMinutes() : null,
          dev: s.device,
          i: dayInfo(e, ds, T),
        });
      }
      if (!(DEMO_IDS.has(e.id) && ds === T && db.session && db.session.uid === e.id)) {
        const i = dayInfo(e, ds, T);
        if (i.in != null) {
          const r = createRng(hash(e.id + ds + 's'));
          const li = Math.max(0, i.in - 2 - Math.floor(r() * 9));
          const lo = i.out != null ? i.out + 1 + Math.floor(r() * 6) : null;
          rows.push({
            e,
            ds,
            li,
            lo,
            dev: r() < 0.8 ? 'Web · Chrome' : 'Mobile · Safari',
            i,
          });
        }
      }
    }
  }

  const filtered = rows
    .filter((r) =>
      sessionState === 'active'
        ? r.lo == null
        : sessionState === 'closed'
          ? r.lo != null
          : true,
    )
    .sort((a, b) => b.ds.localeCompare(a.ds) || a.li - b.li);

  const activeCount = rows.filter((r) => r.lo == null).length;
  const closedCount = rows.length - activeCount;

  const title =
    fromDate === actualTo
      ? formatDay(fromDate)
      : `${formatDay(fromDate)} – ${formatDay(actualTo)} (${dates.length} days)`;

  return (
    <>
      <PageHeader
        title="Login/Logout Records"
        subtitle="Portal sign-in sessions. These are separate from attendance — signing in does not mark anyone present."
      />

      <div className="stats">
        <StatCard label="Total sessions" value={rows.length} icon="door" />
        <StatCard label="Active sessions" value={activeCount} tone="ok" icon="check" />
        <StatCard label="Signed out" value={closedCount} icon="clock" />
      </div>

      <Card title={title}>
        <DataTable
          columns={[
            { l: 'Employee' },
            { l: 'Department' },
            { l: 'Date' },
            { l: 'Login Time' },
            { l: 'Logout Time' },
            { l: 'Session Duration' },
            { l: 'Device' },
            { l: 'Attendance Check-in' },
          ]}
          rows={filtered.map((r) => ({
            cells: [
              <Person employee={r.e} detail={r.e.code} />,
              r.e.dept,
              <span className="nowrap">{formatDay(r.ds)}</span>,
              formatTime(r.li),
              r.lo != null ? formatTime(r.lo) : <Badge status="approved" text="Active" />,
              formatDuration(r.lo != null ? r.lo - r.li : null),
              r.dev,
              formatTime(r.i.in),
            ],
          }))}
          search="Search employee by name or ID"
          tools={
            <>
              <input
                onChange={(event) => {
                  const next = event.target.value;
                  setFilter('date', next);
                  if (toDate && next && toDate < next) setToDate(next);
                }}
                type="date"
                value={fromDate}
                max={T}
                aria-label="From date"
                title="From date"
              />
              <input
                onChange={(event) => setToDate(event.target.value)}
                type="date"
                value={effTo}
                min={fromDate}
                max={addDays(fromDate, 6) > T ? T : addDays(fromDate, 6)}
                aria-label="To date"
                title="To date (up to 7 days)"
              />
              <DepartmentFilter />
              <Select
                name="sessState"
                options={[
                  ['', 'All sessions'],
                  ['active', 'Active'],
                  ['closed', 'Signed out'],
                ]}
                value={sessionState}
                onChange={(event) => setSessionState(event.target.value)}
                aria-label="Session status"
              />
            </>
          }
          empty="No sessions recorded for this period."
        />
      </Card>
    </>
  );
}
