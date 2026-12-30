import { checkIn, checkInAgain, checkOut } from '../actions/attendance.jsx';
import { downloadPayslip, viewPayslip } from '../actions/payroll.jsx';
import { AssistantBot } from '../components/AssistantBot.jsx';
import { Avatar } from '../components/Avatar.jsx';
import { LiveDuration } from '../components/Clock.jsx';
import { EventRow } from '../components/EventRow.jsx';
import { Hero } from '../components/Hero.jsx';
import { Icon } from '../components/Icon.jsx';
import { YearGrid, YearSelect } from '../components/YearAttendance.jsx';
import {
  AnnouncementTag,
  Badge,
  Card,
  Donut,
  GoLink,
  Select,
  SummaryTile,
  orEmpty,
} from '../components/ui.jsx';
import {
  MONTHS,
  MONTHS_SHORT,
  formatDate,
  formatDuration,
  formatINR,
  formatTime,
  parseDate,
  toDateKey,
  today,
} from '../lib/utils.js';
import {
  attendanceRate,
  breakMinutes,
  canSeeAnnouncement,
  dayInfo,
  employeeById,
  leaveBalance,
  monthSummary,
  myProjects,
  netPay,
  nextHoliday,
  permissionsLeft,
  projectProgress,
  publishedPayslips,
  requestLabel,
  todayOrg,
  upcomingEvents,
  wfhLeft,
} from '../store/engine.js';
import { db, ui } from '../store/state.js';
import { setFilter } from '../store/store.js';

export function DashboardPage({ user }) {
  const T = today(),
    d = parseDate(T),
    P = db.policy,
    i = dayInfo(user, T, T),
    ov = db.att[user.id + '|' + T],
    inn = ov ? ov.in : null,
    out = ov ? ov.out : null;
  const ms = monthSummary(user, d.getFullYear(), d.getMonth(), T),
    lts = P.leaveTypes.filter((l) => l.days != null),
    lb = lts.reduce((s, l) => s + leaveBalance(user.id, l.code), 0);
  const reqs = [...db.requests, ...db.corrections]
      .filter((r) => r.empId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    pn = reqs.filter((r) => r.status === 'pending').length;
  const anns = db.announcements
    .filter((a) => canSeeAnnouncement(user, a))
    .sort((a, b) => b.pinned - a.pinned || b.at.localeCompare(a.at))
    .slice(0, 4);
  const ps = myProjects(user)
      .filter((p) => p.status !== 'Completed')
      .slice(0, 3),
    evs = upcomingEvents(user).slice(0, 4),
    hol = nextHoliday(),
    slips = publishedPayslips(user),
    sr = slips.find((r) => r.month === ui.slipm) || slips[0],
    sl = sr && sr.lines.find((l) => l.empId === user.id),
    org = todayOrg(T),
    m = employeeById(user.mgr),
    myReports = db.reports
      .filter((r) => r.empId === user.id)
      .sort((a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at));
  let act = '';
  if (i.status !== 'leave') {
    if (inn == null)
      act = (
        <button onClick={checkIn} className="btn lg">
          <Icon name="clock" />
          Check in
        </button>
      );
    else if (out == null)
      act = (
        <button onClick={checkOut} className="btn lg ok">
          <Icon name="out" />
          Check out
        </button>
      );
    else
      act = (
        <button onClick={checkInAgain} className="btn lg">
          <Icon name="clock" />
          Check in
        </button>
      );
  }
  const gp = breakMinutes(ov);
  const st =
    i.status === 'leave'
      ? ['On leave', 'var(--leave)']
      : inn != null
        ? [i.status === 'wfh' ? 'WFH' : 'Present', 'var(--ok)']
        : i.status === 'holiday'
          ? ['Holiday', 'var(--hol)']
          : i.status === 'weekoff'
            ? ['Week off', 'var(--mute)']
            : i.status === 'wfh'
              ? ['WFH day', 'var(--wfh)']
              : ['Not checked in', 'var(--warn)'];
  const h = d && new Date().getHours();
  return (
    <>
      <Hero
        eyebrow={`Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'},`}
        title={user.name + '!'}
        subtitle="Let’s achieve more together at ANS Oceanverse."
      >
        {act}
      </Hero>
      <div className="tl6">
        <SummaryTile
          icon="check"
          label="Today’s attendance"
          value={st[0]}
          note={
            inn != null
              ? `${formatTime(inn)} – ${out != null ? formatTime(out) : 'now'}${i.late ? ' · late' : ' · on time'}`
              : 'Signing in doesn’t mark attendance'
          }
          vars={{ '--t': st[1] }}
        />
        <SummaryTile
          icon="clock"
          label="Working hours"
          value={
            inn != null && out == null ? (
              <LiveDuration since={inn + gp} />
            ) : inn != null ? (
              formatDuration(out - inn - gp)
            ) : (
              '0h 00m'
            )
          }
          note={
            ov && ov.breaks
              ? `${formatDuration(gp)} checked out, not counted`
              : `Target ${formatDuration(P.shiftEnd - P.shiftStart)} with break`
          }
        />
        <SummaryTile
          icon="leave"
          label="Leave balance"
          value={`${lb} days`}
          note={lts.map((l) => `${l.code} ${leaveBalance(user.id, l.code)}`).join(' · ')}
          vars={{ '--c': 'var(--ok)' }}
        />
        <SummaryTile
          icon="perm"
          label="Permission / WFH left"
          value={`${permissionsLeft(user.id)} / ${wfhLeft(user.id)}`}
          note="This month: permissions / WFH days"
          vars={{ '--c': 'var(--leave)' }}
        />
        <SummaryTile
          icon="hist"
          label="Pending requests"
          value={pn}
          note={<GoLink to="history">View details</GoLink>}
          vars={{ '--c': 'var(--warn)' }}
        />
        <SummaryTile
          icon="sun"
          label="Next holiday"
          value={hol ? formatDate(hol[0]).slice(0, 6) : '—'}
          note={hol ? hol[1] + ' · ' + hol[0].slice(0, 4) : 'None listed'}
          vars={{ '--c': 'var(--warn)' }}
        />
      </div>
      <div className="grid">
        <div className="c4">
          <Card
            title={
              <>
                <Icon name="chart" />
                My attendance this month
              </>
            }
            side={<GoLink to="attendance">Full report</GoLink>}
          >
            <div className="dn">
              <Donut percent={attendanceRate(ms)} />
              <div className="lg2">
                {[
                  ['Present', ms.present, 'var(--blue)'],
                  ['Late', ms.late, 'var(--warn)'],
                  ['Leave', ms.leave, 'var(--leave)'],
                  ['Absent', ms.absent, 'var(--bad)'],
                  ['WFH', ms.wfh, 'var(--wfh)'],
                ].map(([l, v, c]) => (
                  <div key={l}>
                    <i style={{ background: c }} />
                    {l}
                    <b>{v}</b>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
        <div className="c5">
          <Card
            title={
              <>
                <Icon name="cal" />
                My attendance by month
              </>
            }
            side={<YearSelect />}
          >
            <YearGrid user={user} />
            <p className="muted" style={{ fontSize: '12.5px', margin: '12px 0 0' }}>
              Share of working days attended, approved leave excluded. Working today, office and
              WFH: {org.present + org.wfh} of {org.total}.
            </p>
          </Card>
        </div>
        <div className="c3">
          <Card
            title={
              <>
                <Icon name="task" />
                Quick actions
              </>
            }
            className="qc"
          >
            <div className="qa">
              {[
                ['apply-leave', 'leave', 'Apply leave'],
                ['apply-permission', 'perm', 'Request permission'],
                ['apply-wfh', 'wfh', 'Apply WFH'],
                ['attendance', 'chart', 'View attendance'],
                ['payslips', 'pay', 'View payslips'],
                ['history', 'hist', 'Request status'],
              ].map(([v, k, l]) => (
                <a key={v} href={`#${v}`}>
                  <Icon name={k} size={24} />
                  {l}
                </a>
              ))}
            </div>
          </Card>
        </div>
        <div className="c5">
          <Card
            title={
              <>
                <Icon name="mega" />
                Latest announcements
              </>
            }
            side={<GoLink to="announcements">View all</GoLink>}
          >
            {orEmpty(
              anns.map((a, index) => (
                <div key={index} className="an2">
                  <AnnouncementTag announcement={a} />
                  <div>
                    <b>{a.title}</b>
                    <p>{a.body}</p>
                  </div>
                  <small>{formatDate(toDateKey(new Date(a.at))).slice(0, 6)}</small>
                </div>
              )),
              <div className="empty-s">No announcements.</div>,
            )}
          </Card>
        </div>
        <div className="c4">
          <Card
            title={
              <>
                <Icon name="check" />
                Request status
              </>
            }
            side={<GoLink to="history">View all</GoLink>}
          >
            {reqs.length ? (
              <div className="list">
                {reqs.slice(0, 4).map((r, index) => (
                  <div key={index} className="li">
                    <div className="grow">
                      <b>{requestLabel(r)}</b>
                      <small>
                        {r.date
                          ? formatDate(r.date)
                          : formatDate(r.from) + (r.to !== r.from ? ' – ' + formatDate(r.to) : '')}
                        {r.type === 'permission' ? ` (${formatDuration(r.toT - r.fromT)})` : ''}
                      </small>
                    </div>
                    <Badge status={r.status} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-s">You haven’t made any requests.</div>
            )}
          </Card>
        </div>
        <div className="c3">
          <Card
            title={
              <>
                <Icon name="cal" />
                Next events
              </>
            }
            side={<GoLink to="calendar">Calendar</GoLink>}
          >
            {evs.length ? (
              <div className="list">
                {evs.map((e) => (
                  <EventRow key={e.id} event={e} />
                ))}
              </div>
            ) : (
              <div className="empty-s">No upcoming events.</div>
            )}
          </Card>
        </div>
        <div className="c5">
          <Card
            title={
              <>
                <Icon name="proj" />
                My projects
              </>
            }
            side={<GoLink to={user.role === 'pm' ? 'pm-projects' : 'my-projects'}>View all</GoLink>}
          >
            {orEmpty(
              ps.map((p) => {
                const pc = projectProgress(p),
                  mt = db.tasks
                    .filter((t) => t.projectId === p.id && t.assignee === user.id)
                    .slice(0, 3);
                return (
                  <div key={p.id} className="pj">
                    <div className="r">
                      <b>{p.name}</b>
                      <Badge status={p.status} />
                    </div>
                    <div className="prog">
                      <i style={{ '--w': `${pc}%` }} />
                    </div>
                    <div className="r">
                      <small className="muted">
                        {pc}% done · deadline {formatDate(p.deadline)}
                      </small>
                      <span className="stk" title={`${p.members.length} team members`}>
                        {p.members.slice(0, 4).map((x) => (
                          <Avatar key={x} employee={employeeById(x)} size={26} />
                        ))}
                      </span>
                    </div>
                    {mt.length ? (
                      <ul className="ckl">
                        {mt.map((t, index) => (
                          <li key={index} className={t.status === 'done' ? 'd' : ''}>
                            <i>{t.status === 'done' ? <Icon name="check" size={11} /> : null}</i>
                            {t.title}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                );
              }),
              <div className="empty-s">You’re not on an active project.</div>,
            )}
          </Card>
        </div>
        <div className="c4">
          <Card
            title={
              <>
                <Icon name="pay" />
                My payslip
              </>
            }
            side={
              slips.length ? (
                <Select
                  name="slipm"
                  options={slips.map((r) => [
                    r.month,
                    MONTHS_SHORT[r.month.slice(5) - 1] + ' ' + r.month.slice(0, 4),
                  ])}
                  value={sr.month}
                  onChange={(event) => setFilter('slipm', event.target.value)}
                  aria-label="Payslip month"
                  className="compact-sel"
                />
              ) : null
            }
          >
            {sl ? (
              <>
                <div className="ps">
                  <span className="pdf" aria-hidden="true">
                    PDF
                  </span>
                  <div>
                    <small className="muted">
                      {MONTHS[sr.month.slice(5) - 1]} {sr.month.slice(0, 4)} · net pay
                    </small>
                    <b>{formatINR(netPay(sl))}</b>
                  </div>
                </div>
                <div className="btn-row">
                  <button
                    onClick={() => downloadPayslip({ run: sr.id, emp: user.id })}
                    className="btn"
                  >
                    <Icon name="down" />
                    Download PDF
                  </button>
                  <button
                    onClick={() => viewPayslip({ run: sr.id, emp: user.id })}
                    className="btn gh"
                  >
                    View
                  </button>
                </div>
              </>
            ) : (
              <div className="empty-s">No payslips published yet.</div>
            )}
          </Card>
        </div>
        <div className="c3">
          <Card
            title={
              <>
                <Icon name="user" />
                Your profile
              </>
            }
            side={<GoLink to="profile">View</GoLink>}
          >
            <div className="who" style={{ marginBottom: '10px' }}>
              <Avatar employee={user} size={46} />
              <span>
                <b>{user.name}</b>
                <small>{user.code}</small>
              </span>
            </div>
            <dl className="kv" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
              {[
                ['Designation', user.desig],
                ['Department', user.dept],
                ['Manager', m ? m.name : '—'],
              ].map(([k, v]) => (
                <div key={k} style={{ padding: '7px 0' }}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
        <div className="c12">
          <Card
            title={
              <>
                <Icon name="report" />
                Daily work reports
              </>
            }
            side={<GoLink to="work-reports">Submit / view all</GoLink>}
          >
            {myReports.length ? (
              <div className="list">
                {myReports.slice(0, 3).map((r, index) => {
                  const proj = db.projects.find((p) => p.id === r.projectId);
                  return (
                    <div key={index} className="li">
                      <div className="grow">
                        <b>{proj ? proj.name : 'Project work'}</b>
                        <small>
                          {formatDate(r.date)} · {r.hours}h — {r.summary}
                        </small>
                      </div>
                      {r.date === T ? (
                        <Badge status="ok" text="Logged today" />
                      ) : (
                        <Badge status="approved" text={`${r.hours}h`} />
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-s">
                You haven’t submitted a daily work report yet.{' '}
                <a className="go" href="#work-reports">
                  Submit today’s report <Icon name="arrow" size={14} />
                </a>
              </div>
            )}
          </Card>
        </div>
        <div className="c12">
          <div className="help">
            <AssistantBot />
            <div>
              <h3>Need help?</h3>
              <p>
                Ask HR about attendance, leave, payslips or your account, and track the reply here.
              </p>
              <a className="btn" href="#support">
                <Icon name="mega" />
                Contact HR
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
