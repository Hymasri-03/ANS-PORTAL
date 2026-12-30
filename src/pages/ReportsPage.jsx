import { downloadAttendanceCsv } from '../actions/attendance.jsx';
import { Icon } from '../components/Icon.jsx';
import { BarList, Card, PageHeader, StatCard } from '../components/ui.jsx';
import { DEPARTMENTS, STATUS } from '../data/constants.js';
import { MONTHS, pad, today } from '../lib/utils.js';
import { dayInfo, isWorkday } from '../store/engine.js';
import { db } from '../store/state.js';

export function ReportsPage() {
  const T = today();
  const yr = T.slice(0, 4);
  const ym = T.slice(0, 7);
  const [y, m] = ym.split('-').map(Number);
  const dep = DEPARTMENTS.map((d) => {
    let p = 0,
      n = 0;
    for (const e of db.employees) {
      if (e.dept !== d || e.status === 'Inactive') continue;
      for (let x = 1; x <= 31; x++) {
        const ds = `${ym}-${pad(x)}`;
        if (ds > T) break;
        if (!isWorkday(ds) || ds < e.join) continue;
        const i = dayInfo(e, ds, T);
        if (i.pendingToday || i.status === 'notyet') continue;
        n++;
        if (['present', 'wfh', 'leave'].includes(i.status)) p++;
      }
    }
    return [d, n ? Math.round((p / n) * 100) : 0];
  }).filter((x) => x[1]);
  const lt = db.policy.leaveTypes.map((l) => [
    l.name,
    db.requests
      .filter(
        (r) =>
          r.type === 'leave' &&
          r.status === 'approved' &&
          r.leaveType === l.code &&
          r.from.slice(0, 4) === yr,
      )
      .reduce((s, r) => s + r.days, 0),
  ]);
  const dec = db.requests.filter((r) => r.decision && r.createdAt.slice(0, 4) === yr);
  const avgH = dec.length
    ? dec.reduce((s, r) => s + (new Date(r.decision.at) - new Date(r.createdAt)) / 36e5, 0) /
      dec.length
    : 0;
  const byS = ['approved', 'rejected', 'pending', 'cancelled'].map((s) => [
    STATUS[s][0],
    db.requests.filter((r) => r.status === s && r.createdAt.slice(0, 4) === yr).length,
    s === 'approved'
      ? 'var(--ok)'
      : s === 'rejected'
        ? 'var(--bad)'
        : s === 'pending'
          ? 'var(--warn)'
          : 'var(--mute)',
  ]);
  const lateTop = db.employees
    .map((e) => {
      let c = 0;
      for (let x = 1; x <= 31; x++) {
        const ds = `${ym}-${pad(x)}`;
        if (ds > T) break;
        if (dayInfo(e, ds, T).late) c++;
      }
      return [e.name, c];
    })
    .filter((x) => x[1])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  return (
    <>
      <PageHeader
        title="Reports"
        subtitle={`Attendance, leave and request reports for ${MONTHS[m - 1]} ${y} and ${yr}.`}
        actions={
          <button onClick={downloadAttendanceCsv} className="btn gh">
            <Icon name="down" />
            Download attendance CSV
          </button>
        }
      />
      <div className="stats">
        <StatCard label="Requests decided" value={dec.length} note={yr} icon="check" />
        <StatCard
          label="Avg. decision time"
          value={`${avgH.toFixed(1)} h`}
          note="Submission to decision"
          tone="info"
          icon="clock"
        />
        <StatCard
          label="Leave days taken"
          value={lt.reduce((s, x) => s + x[1], 0)}
          note={yr}
          tone="leave"
          icon="leave"
        />
        <StatCard
          label="Headcount"
          value={db.employees.filter((e) => e.status !== 'Inactive').length}
          note="Active"
          icon="users"
        />
      </div>
      <div className="grid">
        <div className="c6">
          <Card title={`Attendance rate by department · ${MONTHS[m - 1]}`}>
            <BarList
              rows={dep.map(([d, v]) => [d, v, v < 88 ? 'var(--warn)' : 'var(--blue)', v + '%'])}
              max={100}
            />
          </Card>
        </div>
        <div className="c6">
          <Card title={`Leave days by type · ${yr}`}>
            <BarList rows={lt.map(([l, v]) => [l, v, 'var(--leave)'])} />
          </Card>
        </div>
        <div className="c6">
          <Card title={`Requests by status · ${yr}`}>
            <BarList rows={byS} />
          </Card>
        </div>
        <div className="c6">
          <Card title={`Most late arrivals · ${MONTHS[m - 1]}`}>
            {lateTop.length ? (
              <BarList rows={lateTop.map(([n, c]) => [n, c, 'var(--warn)'])} />
            ) : (
              <div className="empty-s">No late arrivals this month.</div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
