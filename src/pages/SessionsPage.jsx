import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Badge, Card, PageHeader } from '../components/ui.jsx';
import { DEMO_IDS } from '../data/constants.js';
import {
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

export function SessionsPage() {
  const T = today();
  const ds = ui.date || T;
  const rows = [];
  for (const e of db.employees) {
    if (e.status === 'Inactive' || e.join > ds) continue;
    const stored = db.sessions.filter((s) => s.empId === e.id && toDateKey(new Date(s.in)) === ds);
    for (const s of stored) {
      const a = new Date(s.in),
        b = s.out ? new Date(s.out) : null;
      rows.push({
        e,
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
        rows.push({ e, li, lo, dev: r() < 0.8 ? 'Web · Chrome' : 'Mobile · Safari', i });
      }
    }
  }
  rows.sort((a, b) => a.li - b.li);
  return (
    <>
      <PageHeader
        title="Login/Logout Records"
        subtitle="Portal sign-in sessions. These are separate from attendance — signing in does not mark anyone present."
      />
      <Card title={formatDay(ds)}>
        <DataTable
          columns={[
            { l: 'Employee' },
            { l: 'Portal login' },
            { l: 'Portal logout' },
            { l: 'Session' },
            { l: 'Device' },
            { l: 'Attendance check-in' },
          ]}
          rows={rows.map((r) => ({
            cells: [
              <Person employee={r.e} />,
              formatTime(r.li),
              r.lo != null ? formatTime(r.lo) : <Badge status="approved" text="Active" />,
              formatDuration(r.lo != null ? r.lo - r.li : null),
              r.dev,
              formatTime(r.i.in),
            ],
          }))}
          search="Search employee"
          tools={
            <input
              onChange={(event) => setFilter('date', event.target.value)}
              type="date"
              value={ds}
              max={T}
              aria-label="Date"
            />
          }
          empty="No sessions recorded for this date."
        />
      </Card>
    </>
  );
}
