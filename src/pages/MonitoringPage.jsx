import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Badge, BarList, Card, DayBadge, GoLink, PageHeader, StatCard, Tabs } from '../components/ui.jsx';
import { DEPARTMENTS } from '../data/constants.js';
import { formatDate, formatDateTime, formatINR, formatTime, today } from '../lib/utils.js';
import { dayInfo, employeeById, nameOf, todayOrg } from '../store/engine.js';
import { db, ui } from '../store/state.js';

export function MonitoringPage() {
  const T = today();
  const o = todayOrg(T);
  const tab = ui.tab.monitor || 'all';

  const hrTeam = db.employees.filter((e) => e.dept === 'Human Resources');
  const adminTeam = db.employees.filter((e) => e.dept === 'Administration');

  const hrPending =
    db.requests.filter((r) => r.status === 'pending' && r.routeTo.includes('hr')).length +
    db.corrections.filter((c) => c.status === 'pending' && c.routeTo.includes('hr')).length;
  const adminPending = db.requests.filter(
    (r) => r.status === 'pending' && r.routeTo.includes('admin'),
  ).length;
  const openReqs = db.requirements.filter((r) => r.status === 'pending');

  const hrActs = db.audit.filter((a) => a.role === 'hr').slice(-10).reverse();
  const adminActs = db.audit.filter((a) => a.role === 'admin').slice(-10).reverse();

  const deptRows = DEPARTMENTS.map((dept) => {
    const members = db.employees.filter((e) => e.dept === dept && e.status !== 'Inactive');
    if (!members.length) return null;
    const working = members.filter((e) =>
      ['present', 'wfh'].includes((o.list[e.id] || {}).status),
    ).length;
    const pct = Math.round((working / members.length) * 100);
    return [dept, pct, pct < 75 ? 'var(--warn)' : 'var(--blue)', `${pct}% (${working}/${members.length})`];
  }).filter(Boolean);

  return (
    <>
      <PageHeader
        title="HR / Admin Monitoring"
        subtitle="Separated oversight of HR operations, Administrative activities, attendance, and departmental performance."
      />

      <div className="stats">
        <StatCard
          label="HR team present"
          value={`${hrTeam.filter((e) => ['present', 'wfh'].includes((o.list[e.id] || {}).status)).length}/${hrTeam.length}`}
          icon="users"
        />
        <StatCard
          label="Admin team present"
          value={`${adminTeam.filter((e) => ['present', 'wfh'].includes((o.list[e.id] || {}).status)).length}/${adminTeam.length}`}
          icon="shield"
        />
        <StatCard label="Pending with HR" value={hrPending} tone="warn" icon="hist" />
        <StatCard label="Pending with Admin" value={adminPending} tone="warn" icon="check" />
        <StatCard
          label="Open requirements"
          value={openReqs.length}
          tone={openReqs.length ? 'warn' : 'ok'}
          icon="box"
          to="requirements"
        />
        <StatCard
          label="Org attendance"
          value={`${o.total ? Math.round(((o.present + o.wfh) / o.total) * 100) : 0}%`}
          tone="ok"
          icon="chart"
          to="org-attendance"
        />
      </div>

      <div className="tt">
        <Tabs
          name="monitor"
          items={[
            ['all', 'Overview'],
            ['hr', 'HR Operations'],
            ['admin', 'Admin Operations'],
            ['depts', 'Department Summary'],
          ]}
          current={tab}
        />
      </div>

      {(tab === 'all' || tab === 'hr') && (
        <div className="grid">
          <div className="c6">
            <Card title="HR Team Today" side={<GoLink to="org-attendance">Attendance</GoLink>}>
              <div className="list">
                {hrTeam.map((e) => {
                  const i = dayInfo(e, T, T);
                  return (
                    <div key={e.id} className="li">
                      <Person employee={e} detail={e.desig} />
                      <span className="grow" />
                      <DayBadge day={i} />
                      <small className="muted nowrap">{formatTime(i.in)}</small>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
          <div className="c6">
            <Card title="HR Queues & Activity">
              <div className="list">
                <div className="li">
                  <div className="grow">
                    <b>Pending HR approvals</b>
                    <small>Leave, permission, WFH and corrections</small>
                  </div>
                  <b style={{ fontSize: '18px' }}>{hrPending}</b>
                </div>
                <div className="li">
                  <div className="grow">
                    <b>HR’s own requests</b>
                    <small>Routed to management</small>
                  </div>
                  <b style={{ fontSize: '18px' }}>
                    {
                      db.requests.filter(
                        (r) => r.status === 'pending' && employeeById(r.empId)?.role === 'hr',
                      ).length
                    }
                  </b>
                </div>
                <div className="li">
                  <div className="grow">
                    <b>Open help desk tickets</b>
                    <small>Employee queries</small>
                  </div>
                  <b style={{ fontSize: '18px' }}>
                    {db.tickets.filter((t) => t.status === 'open').length}
                  </b>
                </div>
              </div>
            </Card>
          </div>
          <div className="c12">
            <Card title="Recent HR Actions">
              <DataTable
                columns={[
                  { l: 'When' },
                  { l: 'By' },
                  { l: 'Action' },
                  { l: 'Target' },
                  { l: 'Details' },
                ]}
                rows={hrActs.map((a) => ({
                  cells: [
                    <span className="nowrap">{formatDateTime(a.at)}</span>,
                    nameOf(a.by),
                    <b>{a.action}</b>,
                    a.target,
                    a.details,
                  ],
                }))}
                empty="No HR actions recorded yet."
              />
            </Card>
          </div>
        </div>
      )}

      {(tab === 'all' || tab === 'admin') && (
        <div className="grid">
          <div className="c6">
            <Card title="Admin Team Today" side={<GoLink to="org-attendance">Attendance</GoLink>}>
              <div className="list">
                {adminTeam.map((e) => {
                  const i = dayInfo(e, T, T);
                  return (
                    <div key={e.id} className="li">
                      <Person employee={e} detail={e.desig} />
                      <span className="grow" />
                      <DayBadge day={i} />
                      <small className="muted nowrap">{formatTime(i.in)}</small>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
          <div className="c6">
            <Card
              title="Outstanding Admin Requirements"
              side={<GoLink to="requirements">Review all</GoLink>}
            >
              {openReqs.length ? (
                <div className="list">
                  {openReqs.slice(0, 4).map((r) => (
                    <div key={r.id} className="li">
                      <div className="grow">
                        <b>{r.title}</b>
                        <small>
                          {r.category} · {formatINR(r.cost)} · needed {formatDate(r.needBy)}
                        </small>
                      </div>
                      <Badge status="pending" text={r.priority} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-s">No pending requirements from Admin.</div>
              )}
            </Card>
          </div>
          <div className="c12">
            <Card title="Recent Admin Actions">
              <DataTable
                columns={[
                  { l: 'When' },
                  { l: 'By' },
                  { l: 'Action' },
                  { l: 'Target' },
                  { l: 'Details' },
                ]}
                rows={adminActs.map((a) => ({
                  cells: [
                    <span className="nowrap">{formatDateTime(a.at)}</span>,
                    nameOf(a.by),
                    <b>{a.action}</b>,
                    a.target,
                    a.details,
                  ],
                }))}
                empty="No Admin actions recorded yet."
              />
            </Card>
          </div>
        </div>
      )}

      {(tab === 'all' || tab === 'depts') && (
        <Card
          title="Department-wise Attendance Summary"
          side={<GoLink to="reports">Full reports</GoLink>}
        >
          <BarList rows={deptRows} max={100} />
        </Card>
      )}
    </>
  );
}
