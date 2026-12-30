import { Person } from './Avatar.jsx';
import { Hero } from './Hero.jsx';
import { Icon } from './Icon.jsx';
import { AnnouncementTag, Badge, BarList, Card, DayBadge, GoLink, StatCard } from './ui.jsx';
import { DEPARTMENTS, PERMISSIONS, ROLES } from '../data/constants.js';
import { MONTHS, addDays, formatDate, formatDateTime, formatINR, formatTime, toDateKey, today } from '../lib/utils.js';
import {
  canSeeAnnouncement,
  counts,
  employeeById,
  nameOf,
  netPay,
  todayOrg,
  trend,
} from '../store/engine.js';
import { db } from '../store/state.js';

function deptAttendanceRows(o) {
  return DEPARTMENTS.map((dept) => {
    const members = db.employees.filter((e) => e.dept === dept && e.status !== 'Inactive');
    if (!members.length) return null;
    const working = members.filter((e) => ['present', 'wfh'].includes((o.list[e.id] || {}).status)).length;
    const pct = Math.round((working / members.length) * 100);
    return [
      dept,
      pct,
      pct < 75 ? 'var(--warn)' : 'var(--blue)',
      `${pct}% (${working}/${members.length})`,
    ];
  }).filter(Boolean);
}

function ProjectProgressList({ showDept = false }) {
  return (
    <div className="list">
      {db.projects.map((p) => {
        const pt = db.tasks.filter((t) => t.projectId === p.id);
        const pc = pt.length
          ? Math.round((pt.filter((t) => t.status === 'done').length / pt.length) * 100)
          : 0;
        const pm = employeeById(p.pmId);
        return (
          <div key={p.id} className="li">
            <div className="grow">
              <b>{p.name}</b>
              <small>
                {showDept && pm ? `${pm.dept} · ` : ''}
                {pc}% complete · deadline {formatDate(p.deadline)}
              </small>
              <div className="prog" style={{ marginTop: '6px' }}>
                <i
                  style={{
                    '--w': `${pc}%`,
                    '--c':
                      p.status === 'Delayed'
                        ? 'var(--bad)'
                        : p.status === 'At risk'
                          ? 'var(--warn)'
                          : 'var(--blue)',
                  }}
                />
              </div>
            </div>
            <Badge status={p.status} />
          </div>
        );
      })}
    </div>
  );
}

function HrAdminMonitorCard({ o, to = 'monitor' }) {
  const hrad = db.employees.filter((e) => ['Human Resources', 'Administration'].includes(e.dept));
  const hrPend = db.requests.filter((r) => r.status === 'pending' && r.routeTo.includes('hr')).length;
  const adminPend = db.requests.filter((r) => r.status === 'pending' && r.routeTo.includes('admin')).length;
  return (
    <Card
      title={
        <>
          <Icon name="shield" />
          HR &amp; Admin monitoring
        </>
      }
      side={<GoLink to={to}>View details</GoLink>}
    >
      <div className="list">
        {hrad.map((e) => (
          <div key={e.id} className="li">
            <Person employee={e} detail={e.dept} />
            <span className="grow" />
            <DayBadge day={o.list[e.id] || { status: 'na' }} />
          </div>
        ))}
      </div>
      <div className="sum3" style={{ marginTop: '12px', gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}>
        <div>
          <b>{hrPend}</b>
          <span>Pending with HR</span>
        </div>
        <div>
          <b>{adminPend}</b>
          <span>Pending with Admin</span>
        </div>
      </div>
    </Card>
  );
}

export function Overview({ user, kind }) {
  const T = today();
  const o = todayOrg(T);
  const c = counts(user);
  const pend =
    db.requests.filter((r) => r.status === 'pending').length +
    db.corrections.filter((r) => r.status === 'pending').length;

  const isCeo = user.role === 'ceo';
  const titles = {
    hr: [
      'HR Overview',
      'Today across ANS: attendance, leave, permission, WFH, help desk and payroll.',
    ],
    admin: [
      'Admin Overview',
      'Employee records, HR & Admin attendance monitoring, leave approvals and requirements.',
    ],
    ops: [
      'Operations Overview',
      'Operational performance, employee monitoring, pending approvals, projects and payroll.',
    ],
    exec: isCeo
      ? [
          'Executive Overview',
          'Company performance, executive approvals, payroll sign-off and project progress.',
        ]
      : [
          'Co-Founder Overview',
          'Company operations, management insights, approvals and project progress.',
        ],
  }[kind];

  const away = db.employees.filter(
    (e) => ['leave', 'wfh'].includes((o.list[e.id] || {}).status) || (o.list[e.id] || {}).perm,
  );
  const late = db.employees.filter((e) => (o.list[e.id] || {}).late);
  const qLink = kind === 'hr' ? 'q-leave' : kind === 'admin' ? 'q-admin' : 'approvals';

  const pr = db.payroll.slice().sort((a, b) => b.month.localeCompare(a.month))[0];
  const [py, pm] = pr ? pr.month.split('-') : ['', ''];
  const prNet = pr ? pr.lines.reduce((sum, line) => sum + netPay(line), 0) : 0;
  const pendReqs = db.requirements.filter((r) => r.status === 'pending').length;
  const openTickets = db.tickets.filter((t) => t.status === 'open');
  const recentAudit = db.audit.slice(-5).reverse();

  const quickActions = {
    hr: (
      <>
        <a className="btn" href="#q-leave">
          <Icon name="leave" size={16} />
          Leave queue {c.leave > 0 ? `(${c.leave})` : ''}
        </a>
        <a className="btn gh" href="#payroll">
          <Icon name="pay" size={16} />
          Payroll
        </a>
        <a className="btn gh" href="#directory">
          <Icon name="users" size={16} />
          Directory
        </a>
        <a className="btn gh" href="#tickets">
          <Icon name="bell" size={16} />
          Help desk {openTickets.length > 0 ? `(${openTickets.length})` : ''}
        </a>
      </>
    ),
    admin: (
      <>
        <a className="btn" href="#q-admin">
          <Icon name="check" size={16} />
          Leave approvals {c.all > 0 ? `(${c.all})` : ''}
        </a>
        <a className="btn gh" href="#org-attendance">
          <Icon name="clock" size={16} />
          Attendance
        </a>
        <a className="btn gh" href="#requirements">
          <Icon name="box" size={16} />
          Requirements
        </a>
        <a className="btn gh" href="#records">
          <Icon name="users" size={16} />
          Records
        </a>
      </>
    ),
    ops: (
      <>
        <a className="btn" href="#approvals">
          <Icon name="check" size={16} />
          Approvals {c.appr > 0 ? `(${c.appr})` : ''}
        </a>
        <a className="btn gh" href="#monitor">
          <Icon name="shield" size={16} />
          Monitoring
        </a>
        <a className="btn gh" href="#payroll">
          <Icon name="pay" size={16} />
          Payroll
        </a>
        <a className="btn gh" href="#all-projects">
          <Icon name="proj" size={16} />
          Projects
        </a>
      </>
    ),
    exec: isCeo
      ? (
          <>
            <a className="btn" href="#approvals">
              <Icon name="check" size={16} />
              Approvals {c.appr > 0 ? `(${c.appr})` : ''}
            </a>
            <a className="btn gh" href="#payroll">
              <Icon name="pay" size={16} />
              Payroll approval
            </a>
            <a className="btn gh" href="#all-projects">
              <Icon name="proj" size={16} />
              Projects
            </a>
            <a className="btn gh" href="#policy">
              <Icon name="cog" size={16} />
              Policy
            </a>
          </>
        )
      : (
          <>
            <a className="btn" href="#approvals">
              <Icon name="check" size={16} />
              Approvals {c.appr > 0 ? `(${c.appr})` : ''}
            </a>
            <a className="btn gh" href="#monitor">
              <Icon name="shield" size={16} />
              HR / Admin
            </a>
            <a className="btn gh" href="#all-projects">
              <Icon name="proj" size={16} />
              Projects
            </a>
            <a className="btn gh" href="#reports">
              <Icon name="report" size={16} />
              Reports
            </a>
          </>
        ),
  }[kind];

  let extra = null;
  if (kind === 'hr') {
    const leaveTypesCount = db.policy.leaveTypes.filter((l) => l.days != null).length;
    extra = (
      <>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="hist" />
                Pending HR queues
              </>
            }
            side={<GoLink to="q-leave">Open queues</GoLink>}
          >
            <div className="list">
              {[
                ['Leave requests', c.leave, 'q-leave', 'Pending HR review'],
                ['Permission requests', c.permission, 'q-permission', 'Short-hour permissions'],
                ['WFH requests', c.wfh, 'q-wfh', 'Work from home'],
                ['Attendance corrections', c.correction, 'q-correction', 'Time punch adjustments'],
              ].map(([label, count, link, note]) => (
                <div key={link} className="li">
                  <div className="grow">
                    <b>{label}</b>
                    <small>{note}</small>
                  </div>
                  <a className="btn sm gh" href={`#${link}`}>
                    {count}
                  </a>
                </div>
              ))}
            </div>
          </Card>
        </div>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="pay" />
                Payroll &amp; leave balances
              </>
            }
            side={<GoLink to="payroll">Manage payroll</GoLink>}
          >
            <div className="list">
              <div className="li">
                <div className="grow">
                  <b>Latest payroll run</b>
                  <small>
                    {pr ? `${MONTHS[pm - 1]} ${py} · ${pr.lines.length} employees` : 'No run started'}
                  </small>
                </div>
                {pr ? <Badge status={pr.status} /> : <Badge status="draft" text="Not started" />}
              </div>
              <div className="li">
                <div className="grow">
                  <b>Today’s attendance rate</b>
                  <small>
                    {o.present + o.wfh} working (office + WFH) of {o.total}
                  </small>
                </div>
                <b style={{ fontSize: '16px' }}>
                  {o.total ? Math.round(((o.present + o.wfh) / o.total) * 100) : 0}%
                </b>
              </div>
              <div className="li">
                <div className="grow">
                  <b>Leave balance policy</b>
                  <small>{leaveTypesCount} annual leave categories configured</small>
                </div>
                <a className="btn sm gh" href="#balances">
                  Balances
                </a>
              </div>
            </div>
            <div className="btn-row mt">
              <a className="btn sm" href="#payroll">
                <Icon name="pay" />
                Payroll
              </a>
              <a className="btn sm gh" href="#balances">
                <Icon name="chart" />
                Leave balances
              </a>
              <a className="btn sm gh" href="#reports">
                <Icon name="report" />
                Reports
              </a>
              <a className="btn sm gh" href="#policy">
                <Icon name="cog" />
                Policy
              </a>
            </div>
          </Card>
        </div>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="bell" />
                Open help desk tickets
              </>
            }
            side={<GoLink to="tickets">Help desk</GoLink>}
          >
            {openTickets.length ? (
              <div className="list">
                {openTickets.slice(0, 4).map((t) => (
                  <div key={t.id} className="li">
                    <Person employee={employeeById(t.empId)} detail={t.subject || t.category} />
                    <span className="grow" />
                    <Badge status="pending" text="Open" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-s">No open help desk tickets.</div>
            )}
          </Card>
        </div>
      </>
    );
  } else if (kind === 'admin') {
    const end = addDays(T, 14);
    const onLeaveList = db.requests
      .filter((r) => r.type === 'leave' && r.status === 'approved' && r.to >= T && r.from <= end)
      .sort((a, b) => a.from.localeCompare(b.from));
    const todaySessions = db.sessions
      .filter((s) => toDateKey(new Date(s.in)) === T)
      .slice(-4)
      .reverse();
    const recentAdminReqs = db.requirements
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 3);

    extra = (
      <>
        <div className="c6">
          <HrAdminMonitorCard o={o} to="org-attendance" />
        </div>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="box" />
                Approvals &amp; administrative requirements
              </>
            }
            side={<GoLink to="requirements">Requirements</GoLink>}
          >
            <div className="list">
              <div className="li">
                <div className="grow">
                  <b>Pending leave approvals</b>
                  <small>Waiting in Admin queue</small>
                </div>
                <a className="btn sm gh" href="#q-admin">
                  {c.all}
                </a>
              </div>
              <div className="li">
                <div className="grow">
                  <b>Requirements to management</b>
                  <small>{pendReqs} pending · {recentAdminReqs.length} recent</small>
                </div>
                <a className="btn sm gh" href="#requirements">
                  View
                </a>
              </div>
              <div className="li">
                <div className="grow">
                  <b>Active employee records</b>
                  <small>{o.total} active across {DEPARTMENTS.length} departments</small>
                </div>
                <a className="btn sm gh" href="#records">
                  Records
                </a>
              </div>
            </div>
            <div className="btn-row mt">
              <a className="btn sm" href="#records">
                <Icon name="users" />
                Employee records
              </a>
              <a className="btn sm gh" href="#sessions">
                <Icon name="door" />
                Login/Logout
              </a>
              <a className="btn sm gh" href="#hr-access">
                <Icon name="shield" />
                HR portal access
              </a>
            </div>
          </Card>
        </div>
        <div className="c4">
          <Card
            title={
              <>
                <Icon name="door" />
                Login &amp; logout records
              </>
            }
            side={<GoLink to="sessions">All records</GoLink>}
          >
            {todaySessions.length ? (
              <div className="list">
                {todaySessions.map((s) => {
                  const emp = employeeById(s.empId);
                  const inDt = new Date(s.in);
                  const inMin = inDt.getHours() * 60 + inDt.getMinutes();
                  return (
                    <div key={s.id} className="li">
                      <Person employee={emp} detail={`${s.device} · in ${formatTime(inMin)}`} />
                      <span className="grow" />
                      <Badge status={s.out ? 'approved' : 'progress'} text={s.out ? 'Signed out' : 'Active'} />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-s">
                Check-in &amp; portal session logs are tracked daily in Login/Logout Records.
              </div>
            )}
          </Card>
        </div>
        <div className="c4">
          <Card
            title={
              <>
                <Icon name="leave" />
                Employees on leave
              </>
            }
            side={<GoLink to="on-leave">View all</GoLink>}
          >
            {onLeaveList.length ? (
              <div className="list">
                {onLeaveList.slice(0, 4).map((r) => (
                  <div key={r.id} className="li">
                    <Person
                      employee={employeeById(r.empId)}
                      detail={`${formatDate(r.from)}${r.to !== r.from ? ' – ' + formatDate(r.to) : ''}`}
                    />
                    <span className="grow" />
                    <Badge status="leave" text={r.leaveType} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-s">No approved leaves in the next 14 days.</div>
            )}
          </Card>
        </div>
        <div className="c4">
          <Card
            title={
              <>
                <Icon name="wfh" />
                WFH &amp; permission tracking
              </>
            }
            side={<GoLink to="t-wfh">Trackers</GoLink>}
          >
            <div className="list">
              <div className="li">
                <div className="grow">
                  <b>WFH today</b>
                  <small>Approved work-from-home</small>
                </div>
                <a className="btn sm gh" href="#t-wfh">
                  {o.wfh}
                </a>
              </div>
              <div className="li">
                <div className="grow">
                  <b>On permission today</b>
                  <small>Short-hour permissions</small>
                </div>
                <a className="btn sm gh" href="#t-permission">
                  {o.perm}
                </a>
              </div>
              <div className="li">
                <div className="grow">
                  <b>Pending requirements</b>
                  <small>Submitted to management</small>
                </div>
                <a className="btn sm gh" href="#requirements">
                  {pendReqs}
                </a>
              </div>
            </div>
          </Card>
        </div>
      </>
    );
  } else if (kind === 'ops') {
    const pendAdminReqs = db.requirements
      .filter((r) => r.status === 'pending')
      .slice(0, 3);
    extra = (
      <>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="proj" />
                Department-wise project progress
              </>
            }
            side={<GoLink to="all-projects">All projects</GoLink>}
          >
            <ProjectProgressList showDept />
          </Card>
        </div>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="pay" />
                Approvals &amp; payroll verification
              </>
            }
            side={<GoLink to="approvals">Approvals</GoLink>}
          >
            <div className="list">
              <div className="li">
                <div className="grow">
                  <b>Payroll verification status</b>
                  <small>{pr ? `${MONTHS[pm - 1]} ${py} · ${pr.lines.length} employees` : '—'}</small>
                </div>
                {pr ? <Badge status={pr.status} /> : null}
              </div>
              <div className="li">
                <div className="grow">
                  <b>Pending management approvals</b>
                  <small>Requests waiting on you</small>
                </div>
                <a className="btn sm gh" href="#approvals">
                  {c.all}
                </a>
              </div>
              <div className="li">
                <div className="grow">
                  <b>Admin requirements awaiting review</b>
                  <small>Raised by Administration</small>
                </div>
                <a className="btn sm gh" href="#requirements">
                  {pendReqs}
                </a>
              </div>
            </div>
            <div className="btn-row mt">
              <a className="btn sm" href="#payroll">
                <Icon name="pay" />
                Payroll verification
              </a>
              <a className="btn sm gh" href="#oversight">
                <Icon name="hist" />
                Request oversight
              </a>
              <a className="btn sm gh" href="#monitor">
                <Icon name="shield" />
                HR / Admin
              </a>
            </div>
          </Card>
        </div>
        <div className="c6">
          <HrAdminMonitorCard o={o} to="monitor" />
        </div>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="box" />
                Administrative requirements
              </>
            }
            side={<GoLink to="requirements">Review all</GoLink>}
          >
            {pendAdminReqs.length ? (
              <div className="list">
                {pendAdminReqs.map((r) => (
                  <div key={r.id} className="li">
                    <div className="grow">
                      <b>{r.title}</b>
                      <small>
                        {r.category} · Est. {formatINR(r.cost)} · Needed {formatDate(r.needBy)}
                      </small>
                    </div>
                    <Badge status="pending" text={r.priority} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-s">No pending administrative requirements.</div>
            )}
          </Card>
        </div>
      </>
    );
  } else if (kind === 'exec') {
    const anns = db.announcements
      .filter((a) => canSeeAnnouncement(user, a))
      .sort((a, b) => b.pinned - a.pinned || b.at.localeCompare(a.at))
      .slice(0, 4);
    const yr = T.slice(0, 4);
    const approvedLeaveDaysYtd = db.requests
      .filter((r) => r.type === 'leave' && r.status === 'approved' && r.from.slice(0, 4) === yr)
      .reduce((s, r) => s + r.days, 0);
    const deptPerf = deptAttendanceRows(o);

    extra = (
      <>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="proj" />
                {isCeo ? 'Company-wide project progress' : 'Project progress'}
              </>
            }
            side={<GoLink to="all-projects">All projects</GoLink>}
          >
            <ProjectProgressList showDept />
          </Card>
        </div>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="pay" />
                {isCeo ? 'Pending approvals & payroll summary' : 'Pending approvals & payroll'}
              </>
            }
            side={<GoLink to="approvals">Approvals</GoLink>}
          >
            <div className="list">
              <div className="li">
                <div className="grow">
                  <b>{isCeo ? 'Payroll approval summary' : 'Latest payroll run'}</b>
                  <small>
                    {pr
                      ? `${MONTHS[pm - 1]} ${py} · ${pr.lines.length} employees · Net ${formatINR(prNet)}`
                      : '—'}
                  </small>
                </div>
                {pr ? <Badge status={pr.status} /> : null}
              </div>
              <div className="li">
                <div className="grow">
                  <b>Requirements awaiting decision</b>
                  <small>Raised by Admin</small>
                </div>
                <a className="btn sm gh" href="#requirements">
                  {pendReqs}
                </a>
              </div>
              <div className="li">
                <div className="grow">
                  <b>Requests waiting on you</b>
                  <small>Including HR’s own requests</small>
                </div>
                <a className="btn sm gh" href="#approvals">
                  {c.all}
                </a>
              </div>
            </div>
            <div className="btn-row mt">
              <a className="btn sm" href="#payroll">
                <Icon name="pay" />
                {isCeo ? 'Payroll approval' : 'Payroll'}
              </a>
              <a className="btn sm gh" href="#requirements">
                <Icon name="box" />
                Requirements
              </a>
              <a className="btn sm gh" href="#oversight">
                <Icon name="hist" />
                All requests
              </a>
              {isCeo && (
                <a className="btn sm gh" href="#policy">
                  <Icon name="cog" />
                  Policy
                </a>
              )}
            </div>
          </Card>
        </div>

        <div className="c6">
          <Card
            title={
              <>
                <Icon name="chart" />
                {isCeo ? 'Department-wise performance' : 'Department attendance & headcount'}
              </>
            }
            side={<GoLink to={isCeo ? 'reports' : 'directory'}>{isCeo ? 'Reports' : 'Directory'}</GoLink>}
          >
            <BarList rows={deptPerf} max={100} />
          </Card>
        </div>

        {isCeo ? (
          <div className="c6">
            <Card
              title={
                <>
                  <Icon name="mega" />
                  Important announcements
                </>
              }
              side={<GoLink to="announcements">View all</GoLink>}
            >
              {anns.length ? (
                anns.map((a, index) => (
                  <div key={index} className="an2">
                    <AnnouncementTag announcement={a} />
                    <div>
                      <b>{a.title}</b>
                      <p>{a.body}</p>
                    </div>
                    <small>{formatDate(toDateKey(new Date(a.at))).slice(0, 6)}</small>
                  </div>
                ))
              ) : (
                <div className="empty-s">No announcements.</div>
              )}
            </Card>
          </div>
        ) : (
          <>
            <div className="c6">
              <HrAdminMonitorCard o={o} to="monitor" />
            </div>
            <div className="c6">
              <Card
                title={
                  <>
                    <Icon name="report" />
                    Management reports
                  </>
                }
                side={<GoLink to="reports">Open reports</GoLink>}
              >
                <div className="sum3" style={{ marginBottom: '12px' }}>
                  <div>
                    <b>{o.total ? Math.round(((o.present + o.wfh) / o.total) * 100) : 0}%</b>
                    <span>Active today</span>
                  </div>
                  <div>
                    <b>{approvedLeaveDaysYtd}</b>
                    <span>Leave days ({yr})</span>
                  </div>
                  <div>
                    <b>{db.projects.length}</b>
                    <span>Active projects</span>
                  </div>
                </div>
                <div className="btn-row">
                  <a className="btn sm" href="#reports">
                    <Icon name="report" />
                    Attendance &amp; leave reports
                  </a>
                  <a className="btn sm gh" href="#audit">
                    <Icon name="log" />
                    Audit log
                  </a>
                </div>
              </Card>
            </div>
          </>
        )}
      </>
    );
  }

  return (
    <>
      <Hero
        eyebrow={'Welcome back, ' + user.name.split(' ')[0]}
        title={titles[0]}
        subtitle={titles[1]}
      >
        {quickActions}
      </Hero>
      <div className="stats">
        <StatCard
          label="Employees"
          value={o.total}
          note="Active headcount"
          icon="users"
          to={
            PERMISSIONS.directory.includes(user.role)
              ? user.role === 'admin'
                ? 'records'
                : 'directory'
              : null
          }
        />
        <StatCard
          label="Present"
          value={o.present}
          note={`${o.late} late`}
          tone="ok"
          icon="check"
          to="org-attendance"
        />
        <StatCard
          label="Absent"
          value={o.absent}
          note={o.notyet ? `${o.notyet} not checked in yet` : 'On-roll absent'}
          tone="bad"
          icon="x"
          to="org-attendance"
        />
        <StatCard
          label="On leave"
          value={o.leave}
          tone="leave"
          icon="leave"
          to={user.role === 'admin' ? 'on-leave' : 'org-attendance'}
        />
        <StatCard
          label="On permission"
          value={o.perm}
          tone="warn"
          icon="perm"
          to={user.role === 'admin' ? 't-permission' : 'org-attendance'}
        />
        <StatCard
          label="WFH"
          value={o.wfh}
          tone="wfh"
          icon="wfh"
          to={user.role === 'admin' ? 't-wfh' : 'org-attendance'}
        />
        <StatCard
          label="Pending"
          value={kind === 'hr' || kind === 'admin' ? c.all : pend}
          note={kind === 'hr' || kind === 'admin' ? 'In your queue' : 'Company-wide'}
          tone="warn"
          icon="hist"
          to={qLink}
        />
      </div>
      <div className="grid">
        <div className="c7">
          <Card
            title={
              <>
                <Icon name="chart" />
                Attendance — last 7 working days
              </>
            }
            side={<GoLink to="org-attendance">Attendance report</GoLink>}
          >
            <BarList
              rows={trend(7).map(([l, v]) => [
                l,
                v,
                v < 85 ? 'var(--warn)' : 'var(--blue)',
                v + '%',
              ])}
              max={100}
            />
          </Card>
        </div>
        <div className="c5">
          <Card
            title={
              <>
                <Icon name="leave" />
                Away today
              </>
            }
            side={
              <small className="muted">
                {away.length} {away.length === 1 ? 'person' : 'people'}
              </small>
            }
          >
            {away.length ? (
              <div className="list">
                {away.slice(0, 6).map((e) => {
                  const i = o.list[e.id];
                  return (
                    <div key={e.id} className="li">
                      <Person employee={e} detail={e.dept} />
                      <span className="grow" />
                      {i.perm && i.status !== 'leave' ? (
                        <Badge
                          status="pending"
                          text={`Permission ${formatTime(i.perm.fromT)}–${formatTime(i.perm.toT)}`}
                        />
                      ) : (
                        <DayBadge day={i} />
                      )}
                    </div>
                  );
                })}
                {away.length > 6 ? (
                  <p className="muted" style={{ fontSize: '12.5px', margin: '8px 0 0' }}>
                    +{away.length - 6} more
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="empty-s">Everyone is in today.</div>
            )}
          </Card>
        </div>
        {extra}
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="clock" />
                Late arrivals today
              </>
            }
          >
            {late.length ? (
              <div className="list">
                {late.slice(0, 6).map((e) => (
                  <div key={e.id} className="li">
                    <Person employee={e} detail={e.dept} />
                    <span className="grow" />
                    <b>{formatTime(o.list[e.id].in)}</b>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-s">No late arrivals today.</div>
            )}
          </Card>
        </div>
        {kind !== 'exec' && (
          <div className="c6">
            <Card
              title={
                <>
                  <Icon name="users" />
                  Department headcount
                </>
              }
            >
              <BarList
                rows={DEPARTMENTS.map((d) => [
                  d,
                  db.employees.filter((e) => e.dept === d && e.status !== 'Inactive').length,
                ]).filter((x) => x[1])}
              />
            </Card>
          </div>
        )}
        <div className="c12">
          <Card
            title={
              <>
                <Icon name="log" />
                Recent activity
              </>
            }
            side={<GoLink to="audit">Audit log</GoLink>}
          >
            {recentAudit.length ? (
              <div className="list">
                {recentAudit.map((a, index) => (
                  <div key={index} className="li">
                    <div className="grow">
                      <b>{a.action}</b> — {a.target}
                      <small>
                        {nameOf(a.by)} ({ROLES[a.role] || '—'}) · {formatDateTime(a.at)}
                        {a.details ? ` · ${a.details}` : ''}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-s">No recent activity recorded.</div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
