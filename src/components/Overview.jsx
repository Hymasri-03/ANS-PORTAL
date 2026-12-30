import { Person } from './Avatar.jsx';
import { Hero } from './Hero.jsx';
import { Icon } from './Icon.jsx';
import { Badge, BarList, Card, DayBadge, GoLink, StatCard } from './ui.jsx';
import { DEPARTMENTS, PERMISSIONS, ROLES } from '../data/constants.js';
import { MONTHS, formatDateTime, formatTime, today } from '../lib/utils.js';
import { counts, nameOf, todayOrg, trend } from '../store/engine.js';
import { db } from '../store/state.js';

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
  const pendReqs = db.requirements.filter((r) => r.status === 'pending').length;
  const openTickets = db.tickets.filter((t) => t.status === 'open').length;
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
      </>
    ),
    exec: (
      <>
        <a className="btn" href="#approvals">
          <Icon name="check" size={16} />
          Approvals {c.appr > 0 ? `(${c.appr})` : ''}
        </a>
        <a className="btn gh" href="#payroll">
          <Icon name="pay" size={16} />
          {isCeo ? 'Payroll approval' : 'Payroll'}
        </a>
        <a className="btn gh" href="#all-projects">
          <Icon name="proj" size={16} />
          Projects
        </a>
      </>
    ),
  }[kind];

  let extra = null;
  if (kind === 'hr') {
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
                ['Open help desk tickets', openTickets, 'tickets', 'Employee queries'],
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
                Payroll &amp; quick links
              </>
            }
            side={<GoLink to="payroll">Manage payroll</GoLink>}
          >
            <div className="list">
              <div className="li">
                <div className="grow">
                  <b>Latest payroll run</b>
                  <small>{pr ? `${MONTHS[pm - 1]} ${py}` : 'No run started'}</small>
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
      </>
    );
  } else if (kind === 'admin') {
    const hrad = db.employees.filter((e) => ['Human Resources', 'Administration'].includes(e.dept));
    extra = (
      <>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="shield" />
                HR &amp; Admin team today
              </>
            }
            side={<GoLink to="org-attendance">Full attendance</GoLink>}
          >
            <div className="list">
              {hrad.map((e) => (
                <div key={e.id} className="li">
                  <Person employee={e} />
                  <span className="grow" />
                  <DayBadge day={o.list[e.id] || { status: 'na' }} />
                </div>
              ))}
            </div>
          </Card>
        </div>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="box" />
                Admin actions &amp; requirements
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
                <b style={{ fontSize: '16px' }}>{c.all}</b>
              </div>
              <div className="li">
                <div className="grow">
                  <b>Requirements to management</b>
                  <small>Awaiting GM / Executive decision</small>
                </div>
                <b style={{ fontSize: '16px' }}>{pendReqs}</b>
              </div>
              <div className="li">
                <div className="grow">
                  <b>Active employee records</b>
                  <small>Managed in directory</small>
                </div>
                <b style={{ fontSize: '16px' }}>{o.total}</b>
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
      </>
    );
  } else if (kind === 'ops' || kind === 'exec') {
    extra = (
      <>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="proj" />
                Projects
              </>
            }
            side={<GoLink to="all-projects">All projects</GoLink>}
          >
            <div className="list">
              {db.projects.map((p) => {
                const pt = db.tasks.filter((t) => t.projectId === p.id);
                const pc = pt.length
                  ? Math.round((pt.filter((t) => t.status === 'done').length / pt.length) * 100)
                  : 0;
                return (
                  <div key={p.id} className="li">
                    <div className="grow">
                      <b>{p.name}</b>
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
          </Card>
        </div>
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="pay" />
                Payroll, requirements &amp; approvals
              </>
            }
            side={<GoLink to="approvals">Approvals</GoLink>}
          >
            <div className="list">
              <div className="li">
                <div className="grow">
                  <b>Latest payroll run</b>
                  <small>{pr ? `${MONTHS[pm - 1]} ${py}` : '—'}</small>
                </div>
                {pr ? <Badge status={pr.status} /> : null}
              </div>
              <div className="li">
                <div className="grow">
                  <b>Requirements awaiting decision</b>
                  <small>Raised by Admin</small>
                </div>
                <b style={{ fontSize: '16px' }}>{pendReqs}</b>
              </div>
              <div className="li">
                <div className="grow">
                  <b>Requests waiting on you</b>
                  <small>Including HR’s own requests</small>
                </div>
                <b style={{ fontSize: '16px' }}>{c.all}</b>
              </div>
            </div>
            <div className="btn-row mt">
              <a className="btn sm" href="#payroll">
                <Icon name="pay" />
                Payroll
              </a>
              <a className="btn sm gh" href="#requirements">
                <Icon name="box" />
                Requirements
              </a>
              <a className="btn sm gh" href="#monitor">
                <Icon name="shield" />
                Monitoring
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
