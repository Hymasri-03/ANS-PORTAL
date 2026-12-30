import { pickYearlyEmployee } from '../actions/navigation.js';
import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Card, EmployeeSelect, PageHeader, Select } from '../components/ui.jsx';
import { STATUS } from '../data/constants.js';
import { MONTHS_SHORT, addDays, formatDate, pad, today } from '../lib/utils.js';
import { dayInfo, employeeById, statusKey, yearCache } from '../store/engine.js';
import { dataVersion, db, ui } from '../store/state.js';
import { setFilter } from '../store/store.js';

export function YearlyAttendancePage() {
  const T = today();
  const yr = ui.yr || +T.slice(0, 4);
  const list = db.employees.filter((e) => e.status !== 'Inactive');
  const eid = ui.emp || list[0].id;
  const e = employeeById(eid);
  const cells = [];
  const tot = { present: 0, late: 0, absent: 0, leave: 0, wfh: 0 };
  for (let m = 0; m < 12; m++) {
    cells.push(<span key={`m${m}`}>{MONTHS_SHORT[m]}</span>);
    const n = new Date(yr, m + 1, 0).getDate();
    for (let d = 1; d <= 31; d++) {
      if (d > n) {
        cells.push(<i key={`${m}-${d}`} className="x" />);
        continue;
      }
      const ds = `${yr}-${pad(m + 1)}-${pad(d)}`;
      const i = dayInfo(e, ds, T);
      const k = statusKey(i);
      if (k in tot) tot[k]++;
      if (k === 'late') tot.present++;
      cells.push(
        <i
          key={ds}
          className={
            ['present', 'late', 'absent', 'leave', 'wfh', 'holiday', 'weekoff'].includes(k) ? k : ''
          }
          title={`${formatDate(ds)}: ${(STATUS[k] || [k])[0]}`}
        />,
      );
    }
  }
  const yd = [];
  for (let d = `${yr}-01-01`; d <= `${yr}-12-31` && d <= T; d = addDays(d, 1)) yd.push(d);
  const ck = yr + '|' + T + '|' + dataVersion;
  const sum =
    yearCache.get(ck) ||
    list.map((x) => {
      const c = { present: 0, late: 0, absent: 0, leave: 0, wfh: 0 };
      for (const d of yd) {
        if (d < x.join) continue;
        const i = dayInfo(x, d, T);
        if (i.status === 'present') {
          c.present++;
          if (i.late) c.late++;
        } else if (i.status === 'absent' && !i.pendingToday) c.absent++;
        else if (i.status === 'leave') c.leave++;
        else if (i.status === 'wfh') c.wfh++;
      }
      return { x, c };
    });
  yearCache.set(ck, sum);
  return (
    <>
      <PageHeader
        title="Yearly Attendance"
        subtitle={`Full-year view for ${yr}. Pick an employee for their day-by-day map.`}
        actions={
          <Select
            name="yr"
            options={[
              [yr - 1, yr - 1],
              [yr, yr],
            ]}
            value={yr}
            onChange={(event) => setFilter('yr', event.target.value)}
            aria-label="Year"
            style={{ width: 'auto' }}
          />
        }
      />
      <Card>
        <div className="tt">
          <EmployeeSelect employees={list} value={eid} />
        </div>
        <div className="hm">
          <span />
          {Array.from({ length: 31 }, (_, i) => (
            <span key={i} style={{ textAlign: 'center' }}>
              {(i + 1) % 5 === 0 || i === 0 ? i + 1 : ''}
            </span>
          ))}
          {cells}
        </div>
        <div className="legend">
          {[
            ['#34b06f', 'Present'],
            ['#f0b429', 'Late'],
            ['#e5484d', 'Absent'],
            ['#8a63e6', 'Leave'],
            ['#1aa39d', 'WFH'],
            ['#7ea2f0', 'Holiday'],
            ['var(--trk)', 'Week off'],
          ].map(([c, l]) => (
            <span key={c}>
              <i style={{ background: c }} />
              {l}
            </span>
          ))}
        </div>
        <div
          className="sum3"
          style={{ marginTop: '14px', gridTemplateColumns: 'repeat(5,minmax(0,1fr))' }}
        >
          <div>
            <b>{tot.present}</b>
            <span>Present</span>
          </div>
          <div>
            <b>{tot.late}</b>
            <span>Late</span>
          </div>
          <div>
            <b>{tot.absent}</b>
            <span>Absent</span>
          </div>
          <div>
            <b>{tot.leave}</b>
            <span>Leave</span>
          </div>
          <div>
            <b>{tot.wfh}</b>
            <span>WFH</span>
          </div>
        </div>
      </Card>
      <Card title={`All employees · ${yr}`}>
        <DataTable
          columns={[
            { l: 'Employee' },
            { l: 'Present', n: 1 },
            { l: 'Late', n: 1 },
            { l: 'Absent', n: 1 },
            { l: 'Leave', n: 1 },
            { l: 'WFH', n: 1 },
          ]}
          rows={sum.map(({ x, c }) => ({
            onClick: () => pickYearlyEmployee({ id: x.id }),
            cells: [
              <Person employee={x} detail={x.dept} />,
              c.present,
              c.late,
              c.absent,
              c.leave,
              c.wfh,
            ],
          }))}
          search="Search employee"
        />
      </Card>
    </>
  );
}
