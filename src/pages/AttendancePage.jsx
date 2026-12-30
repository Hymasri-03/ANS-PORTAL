import { openCorrection } from '../actions/attendance.jsx';
import { moveCalendar } from '../actions/navigation.js';
import { DataTable } from '../components/DataTable.jsx';
import { Icon } from '../components/Icon.jsx';
import { MonthCalendar } from '../components/MonthCalendar.jsx';
import { YearBars } from '../components/YearAttendance.jsx';
import { Approver, Badge, Card, DayBadge, PageHeader, ReentryNote } from '../components/ui.jsx';
import {
  MONTHS,
  formatDate,
  formatDay,
  formatDuration,
  formatTime,
  pad,
  today,
} from '../lib/utils.js';
import { dayInfo, monthSummary, spans } from '../store/engine.js';
import { db, ui } from '../store/state.js';

export function AttendancePage({ user }) {
  const T = today();
  if (!ui.cal) ui.cal = T.slice(0, 7);
  const [y, m] = ui.cal.split('-').map(Number);
  const selD = ui.sel || T;
  const i = dayInfo(user, selD, T);
  const n = new Date(y, m, 0).getDate();
  const rows = [];
  for (let d = n; d >= 1; d--) {
    const ds = `${y}-${pad(m)}-${pad(d)}`;
    if (ds > T) continue;
    const x = dayInfo(user, ds, T);
    if (['weekoff', 'na'].includes(x.status)) continue;
    rows.push({
      cells: [
        <b>{formatDay(ds)}</b>,
        formatTime(x.in),
        formatTime(x.out),
        formatDuration(x.worked),
        <>
          <DayBadge day={x} />
          <ReentryNote day={x} />
        </>,
      ],
    });
  }
  const mine = db.corrections
    .filter((c) => c.empId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const yrs = monthSummary(user, y, m - 1, T);
  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle="Daily, monthly and yearly attendance with check-in, check-out and exceptions."
        actions={
          <a className="btn gh" href="#history">
            <Icon name="hist" />
            My requests
          </a>
        }
      />
      <div className="grid">
        <div className="c8">
          <Card
            title={`${MONTHS[m - 1]} ${y}`}
            side={
              <div className="acts" style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={() => moveCalendar({ n: '-1' })}
                  className="btn sm gh"
                  aria-label="Previous month"
                  title="Previous month"
                >
                  <Icon name="left" size={16} />
                </button>
                <button onClick={() => moveCalendar({ n: '0' })} className="btn sm gh">
                  This month
                </button>
                <button
                  onClick={() => moveCalendar({ n: '1' })}
                  className="btn sm gh"
                  aria-label="Next month"
                  title="Next month"
                >
                  <Icon name="right" size={16} />
                </button>
              </div>
            }
          >
            <MonthCalendar employee={user} year={y} month={m - 1} selected={selD} today={T} />
          </Card>
        </div>
        <div className="c4">
          <Card title={formatDay(selD)}>
            <dl className="kv" style={{ gridTemplateColumns: '1fr 1fr' }}>
              {[
                ['Status', <DayBadge day={i} />],
                ['Worked', formatDuration(i.worked)],
                ['Check-in', formatTime(i.in)],
                ['Check-out', formatTime(i.out)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {i.breaks ? (
              <>
                <div className="list" style={{ marginTop: '10px' }}>
                  {spans(i).map(([a, b], n) => (
                    <div key={n} className="li">
                      <span className="grow">Check-in {n + 1}</span>
                      <b>
                        {formatTime(a)} – {b != null ? formatTime(b) : 'now'}
                      </b>
                    </div>
                  ))}
                </div>
                <p className="muted" style={{ fontSize: '12.5px' }}>
                  {formatDuration(i.gap)} checked out is not counted as worked.
                </p>
              </>
            ) : null}
            {i.corrected && i.orig ? (
              <p className="muted" style={{ fontSize: '12.5px' }}>
                Corrected. Original values: in {formatTime(i.orig.in)}, out {formatTime(i.orig.out)}
                .
              </p>
            ) : null}
            {i.note ? <p className="muted">{i.note}</p> : null}
            {selD <= T &&
            !['holiday', 'weekoff', 'leave', 'na'].includes(i.status) &&
            !(selD === T) ? (
              <button
                onClick={() => openCorrection({ d: selD })}
                className="btn gh"
                style={{ marginTop: '12px', width: '100%' }}
              >
                <Icon name="edit" />
                Request correction
              </button>
            ) : null}
          </Card>
          <Card title="Month summary">
            <div className="sum3">
              <div>
                <b>{yrs.present}</b>
                <span>Present</span>
              </div>
              <div>
                <b>{yrs.late}</b>
                <span>Late</span>
              </div>
              <div>
                <b>{yrs.absent}</b>
                <span>Absent</span>
              </div>
              <div>
                <b>{yrs.leave}</b>
                <span>Leave</span>
              </div>
              <div>
                <b>{yrs.wfh}</b>
                <span>WFH</span>
              </div>
              <div>
                <b>{yrs.hol}</b>
                <span>Holidays</span>
              </div>
            </div>
          </Card>
        </div>
        <div className="c12">
          <Card title="Daily log">
            <DataTable
              columns={[
                { l: 'Date' },
                { l: 'Check-in' },
                { l: 'Check-out' },
                { l: 'Worked' },
                { l: 'Status' },
              ]}
              rows={rows}
              empty="No working days yet this month."
            />
          </Card>
        </div>
        {mine.length ? (
          <div className="c12">
            <Card title="My correction requests">
              <DataTable
                columns={[
                  { l: 'Date' },
                  { l: 'Requested times' },
                  { l: 'Reason' },
                  { l: 'Status' },
                  { l: 'Decision' },
                ]}
                rows={mine.map((c) => ({
                  cells: [
                    formatDate(c.date),
                    `${formatTime(c.newIn)} – ${formatTime(c.newOut)}`,
                    c.reason,
                    <Badge status={c.status} />,
                    <Approver request={c} />,
                  ],
                }))}
              />
            </Card>
          </div>
        ) : null}
      </div>
      <YearBars user={user} />
    </>
  );
}
