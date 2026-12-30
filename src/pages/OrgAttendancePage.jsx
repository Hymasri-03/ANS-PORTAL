import { openEmployeeDrawer } from '../actions/employees.jsx';
import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { DepartmentFilter } from '../components/DepartmentFilter.jsx';
import { Icon } from '../components/Icon.jsx';
import { Card, DayBadge, PageHeader, ReentryNote, Select, StatCard } from '../components/ui.jsx';
import { addDays, formatDay, formatDuration, formatTime, today } from '../lib/utils.js';
import { dayInfo, holidayMap, statusKey } from '../store/engine.js';
import { db, ui } from '../store/state.js';
import { setFilter } from '../store/store.js';

export function OrgAttendancePage({ user }) {
  const T = today();
  const ds = ui.date || T;
  let list = db.employees.filter((e) => e.status !== 'Inactive' && e.join <= ds);
  if (ui.dept) list = list.filter((e) => e.dept === ui.dept);
  const rows = list
    .map((e) => ({ e, i: dayInfo(e, ds, T) }))
    .filter(({ i }) => !ui.st || statusKey(i) === ui.st || (ui.st === 'perm' && i.perm));
  const o = { present: 0, late: 0, absent: 0, leave: 0, wfh: 0 };
  for (const { i } of rows) {
    if (i.status === 'present') o.present++;
    if (i.late) o.late++;
    if (i.status === 'absent') o.absent++;
    if (i.status === 'leave') o.leave++;
    if (i.status === 'wfh') o.wfh++;
  }
  return (
    <>
      <PageHeader
        title={user.role === 'admin' ? 'Attendance Monitoring' : 'Attendance'}
        subtitle="Daily check-in and check-out, hours, late and early exceptions and corrections."
        actions={
          <a className="btn gh" href="#yearly">
            <Icon name="cal" />
            Yearly view
          </a>
        }
      />
      <div className="stats">
        <StatCard label="Present" value={o.present} tone="ok" icon="check" />
        <StatCard label="Late" value={o.late} tone="warn" icon="clock" />
        <StatCard label="Absent" value={o.absent} tone="bad" icon="x" />
        <StatCard label="On leave" value={o.leave} tone="leave" icon="leave" />
        <StatCard label="WFH" value={o.wfh} tone="wfh" icon="wfh" />
      </div>
      <Card title={formatDay(ds) + (holidayMap().get(ds) ? ` · ${holidayMap().get(ds)}` : '')}>
        <DataTable
          columns={[
            { l: 'Employee' },
            { l: 'Department' },
            { l: 'Check-in' },
            { l: 'Check-out' },
            { l: 'Worked' },
            { l: 'Status' },
          ]}
          rows={rows.map(({ e, i }) => ({
            onClick: () => openEmployeeDrawer({ id: e.id }),
            cells: [
              <Person employee={e} />,
              e.dept,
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
            ],
          }))}
          search="Search employee"
          tools={
            <>
              <input
                onChange={(event) => setFilter('date', event.target.value)}
                type="date"
                value={ds}
                max={addDays(T, 30)}
                aria-label="Date"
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
