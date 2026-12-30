import { openEmployeeDrawer } from '../actions/employees.jsx';
import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { DepartmentFilter } from '../components/DepartmentFilter.jsx';
import { Icon } from '../components/Icon.jsx';
import { Card, DayBadge, PageHeader, ReentryNote, Select, StatCard } from '../components/ui.jsx';
import { allowed } from '../data/navigation.js';
import { addDays, formatDay, formatDuration, formatTime, today } from '../lib/utils.js';
import { dayInfo, holidayMap, statusKey } from '../store/engine.js';
import { db, ui } from '../store/state.js';
import { setFilter } from '../store/store.js';

import { useState } from 'react';

export function OrgAttendancePage({ user }) {
  const T = today();
  const fromDate = ui.date || T;
  const [toDate, setToDate] = useState('');
  const effTo = toDate && toDate >= fromDate ? toDate : fromDate;

  const dates = [];
  let cursor = fromDate;
  while (cursor <= effTo && dates.length < 14) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
  }
  const actualTo = dates[dates.length - 1] || fromDate;

  let employees = db.employees.filter((e) => e.status !== 'Inactive' && e.join <= actualTo);
  if (ui.dept) employees = employees.filter((e) => e.dept === ui.dept);

  const rawRows = [];
  for (const ds of dates.slice().reverse()) {
    for (const e of employees) {
      if (e.join > ds) continue;
      rawRows.push({ e, ds, i: dayInfo(e, ds, T) });
    }
  }

  const rows = rawRows.filter(
    ({ i }) => !ui.st || statusKey(i) === ui.st || (ui.st === 'perm' && i.perm),
  );

  const o = { present: 0, late: 0, absent: 0, leave: 0, wfh: 0 };
  for (const { i } of rows) {
    if (i.status === 'present') o.present++;
    if (i.late) o.late++;
    if (i.status === 'absent') o.absent++;
    if (i.status === 'leave') o.leave++;
    if (i.status === 'wfh') o.wfh++;
  }

  const pendingCorrections = db.corrections.filter((c) => c.status === 'pending').length;
  const correctionLink =
    user.role === 'hr'
      ? 'q-correction'
      : ['gm', 'ceo', 'cofounder'].includes(user.role)
        ? 'approvals'
        : null;
  const canViewYearly = allowed(user).includes('yearly');

  const rangeTitle =
    fromDate === actualTo
      ? formatDay(fromDate) + (holidayMap().get(fromDate) ? ` · ${holidayMap().get(fromDate)}` : '')
      : `${formatDay(fromDate)} – ${formatDay(actualTo)} (${dates.length} days)`;

  return (
    <>
      <PageHeader
        title={user.role === 'admin' ? 'Attendance Monitoring' : 'Attendance'}
        subtitle="Daily check-in and check-out, hours, late and early exceptions and corrections."
        actions={
          canViewYearly ? (
            <a className="btn gh" href="#yearly">
              <Icon name="cal" />
              Yearly view
            </a>
          ) : null
        }
      />
      <div className="stats">
        <StatCard label="Total employees" value={employees.length} icon="users" />
        <StatCard label="Present" value={o.present} tone="ok" icon="check" />
        <StatCard label="Absent" value={o.absent} tone="bad" icon="x" />
        <StatCard label="On leave" value={o.leave} tone="leave" icon="leave" />
        <StatCard label="Working from home" value={o.wfh} tone="wfh" icon="wfh" />
        <StatCard label="Late check-ins" value={o.late} tone="warn" icon="clock" />
        <StatCard
          label="Pending corrections"
          value={pendingCorrections}
          tone={pendingCorrections ? 'warn' : ''}
          icon="edit"
          to={correctionLink}
        />
      </div>
      <Card title={rangeTitle}>
        <DataTable
          columns={[
            { l: 'Employee' },
            { l: 'Department' },
            { l: 'Date' },
            { l: 'Check-in' },
            { l: 'Check-out' },
            { l: 'Worked' },
            { l: 'Status' },
            { l: '' },
          ]}
          rows={rows.map(({ e, ds, i }) => ({
            onClick: () => openEmployeeDrawer({ id: e.id }),
            cells: [
              <Person employee={e} detail={e.code} />,
              e.dept,
              <span className="nowrap">{formatDay(ds)}</span>,
              formatTime(i.in),
              formatTime(i.out),
              formatDuration(i.worked),
              <>
                <DayBadge day={i} />
                <ReentryNote day={i} />
                {i.corrected && i.orig ? (
                  <>
                    <br />
                    <small className="muted">
                      Original {formatTime(i.orig.in)} – {formatTime(i.orig.out)}
                    </small>
                  </>
                ) : null}
              </>,
              <div className="ra">
                <button
                  type="button"
                  className="btn sm gh"
                  onClick={(event) => {
                    event.stopPropagation();
                    openEmployeeDrawer({ id: e.id });
                  }}
                >
                  <Icon name="eye" size={15} />
                  View
                </button>
              </div>,
            ],
          }))}
          search="Search employee by name or ID"
          empty="No attendance records match the selected filters."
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
                max={addDays(T, 30)}
                aria-label="From date"
                title="From date"
              />
              <input
                onChange={(event) => setToDate(event.target.value)}
                type="date"
                value={effTo}
                min={fromDate}
                max={addDays(fromDate, 13)}
                aria-label="To date"
                title="To date (up to 14 days)"
              />
              <DepartmentFilter />
              <Select
                name="st"
                options={[
                  ['', 'All statuses'],
                  ['present', 'Present'],
                  ['late', 'Late'],
                  ['absent', 'Absent'],
                  ['leave', 'On leave'],
                  ['wfh', 'WFH'],
                  ['perm', 'On permission'],
                  ['notyet', 'Not checked in'],
                ]}
                value={ui.st}
                onChange={(event) => setFilter('st', event.target.value)}
                aria-label="Status"
              />
            </>
          }
        />
      </Card>
    </>
  );
}
