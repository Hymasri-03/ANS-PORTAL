import { selectProject } from '../actions/navigation.js';
import { changeProjectStatus } from '../actions/projectStatus.js';
import { Person } from '../components/Avatar.jsx';
import { Hero } from '../components/Hero.jsx';
import { Icon } from '../components/Icon.jsx';
import { Badge, Card, GoLink, Select, StatCard, orEmpty } from '../components/ui.jsx';
import { formatDate, today } from '../lib/utils.js';
import { employeeById, pmProjects } from '../store/engine.js';
import { db } from '../store/state.js';

export function AssignedProjectsPage({ user }) {
  const T = today();
  const ps = pmProjects(user);
  const pids = new Set(ps.map((p) => p.id));
  const allTasks = db.tasks.filter((t) => pids.has(t.projectId));
  const doneTasks = allTasks.filter((t) => t.status === 'done').length;
  const blockedTasks = allTasks.filter((t) => t.status === 'blocked');
  const memberCount = new Set(ps.flatMap((p) => p.members)).size;
  const recentReports = db.reports
    .filter((r) => pids.has(r.projectId))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);

  return (
    <>
      <Hero
        eyebrow={'Welcome back, ' + user.name.split(' ')[0]}
        title="Assigned Projects"
        subtitle="Project progress, team capacity, task execution, blockers and upcoming deadlines."
      >
        <a className="btn" href="#pm-tasks">
          <Icon name="task" size={16} />
          Tasks
        </a>
        <a className="btn gh" href="#team">
          <Icon name="users" size={16} />
          Teams
        </a>
        <a className="btn gh" href="#blockers">
          <Icon name="flag" size={16} />
          Blockers {blockedTasks.length > 0 ? `(${blockedTasks.length})` : ''}
        </a>
      </Hero>

      <div className="stats">
        <StatCard
          label="Assigned projects"
          value={ps.length}
          note={`${ps.filter((p) => p.status !== 'Completed').length} active`}
          icon="proj"
        />
        <StatCard
          label="Team members"
          value={memberCount}
          note="Across your projects"
          icon="users"
          to="team"
        />
        <StatCard
          label="Tasks completed"
          value={`${doneTasks}/${allTasks.length}`}
          note={`${allTasks.length ? Math.round((doneTasks / allTasks.length) * 100) : 0}% overall`}
          tone="ok"
          icon="check"
          to="pm-tasks"
        />
        <StatCard
          label="Blockers"
          value={blockedTasks.length}
          note={blockedTasks.length ? 'Needs attention' : 'No active blockers'}
          tone={blockedTasks.length ? 'bad' : 'ok'}
          icon="flag"
          to="blockers"
        />
      </div>

      <div className="grid">
        {orEmpty(
          ps.map((p) => {
            const pt = db.tasks.filter((t) => t.projectId === p.id);
            const dn = pt.filter((t) => t.status === 'done').length;
            const pc = pt.length ? Math.round((dn / pt.length) * 100) : 0;
            const bl = pt.filter((t) => t.status === 'blocked').length;
            return (
              <div key={p.id} className="c6">
                <Card>
                  <div className="pc">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '8px',
                        alignItems: 'flex-start',
                        flexWrap: 'wrap',
                      }}
                    >
                      <h4>{p.name}</h4>
                      <Select
                        name="ps"
                        options={['On track', 'At risk', 'Delayed', 'Completed']}
                        value={p.status}
                        onChange={(event) => changeProjectStatus(p.id, event.target.value)}
                        aria-label="Project status"
                        className="compact-sel"
                      />
                    </div>
                    <p className="muted" style={{ margin: '0', fontSize: '13.5px' }}>
                      {p.desc}
                    </p>
                    <div className="prog">
                      <i style={{ '--w': `${pc}%` }} />
                    </div>
                    <div className="sum3">
                      <div>
                        <b>{pc}%</b>
                        <span>
                          {dn}/{pt.length} tasks done
                        </span>
                      </div>
                      <div>
                        <b style={{ color: bl ? 'var(--bad)' : 'inherit' }}>{bl}</b>
                        <span>Blocked</span>
                      </div>
                      <div>
                        <b>{p.members.length}</b>
                        <span>Team members</span>
                      </div>
                    </div>
                    <small className="muted">
                      Started {formatDate(p.start)} · deadline{' '}
                      <b
                        style={{
                          color: p.deadline < T && p.status !== 'Completed' ? 'var(--bad)' : 'inherit',
                        }}
                      >
                        {formatDate(p.deadline)}
                      </b>
                    </small>
                    <div className="btn-row">
                      <a
                        onClick={() => selectProject({ id: p.id })}
                        className="btn sm"
                        href="#pm-tasks"
                      >
                        <Icon name="task" size={16} />
                        Tasks
                      </a>
                      <a className="btn sm gh" href="#team">
                        <Icon name="users" size={16} />
                        Team
                      </a>
                    </div>
                  </div>
                </Card>
              </div>
            );
          }),
          <div className="c12">
            <div className="empty-s">No projects assigned to you.</div>
          </div>,
        )}

        <div className="c6">
          <Card
            title={
              <>
                <Icon name="flag" />
                Active blockers
              </>
            }
            side={<GoLink to="blockers">View blockers</GoLink>}
          >
            {blockedTasks.length ? (
              <div className="list">
                {blockedTasks.slice(0, 4).map((t) => {
                  const proj = ps.find((p) => p.id === t.projectId);
                  const assignee = employeeById(t.assignee);
                  return (
                    <div key={t.id} className="li">
                      <div className="grow">
                        <b>{t.title}</b>
                        <small>
                          {proj ? proj.name : 'Project'}
                          {assignee ? ` · ${assignee.name}` : ''}
                        </small>
                      </div>
                      <Badge status="blocked" text="Blocked" />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-s">No blocked tasks across your projects.</div>
            )}
          </Card>
        </div>

        <div className="c6">
          <Card
            title={
              <>
                <Icon name="report" />
                Recent team work reports
              </>
            }
            side={<GoLink to="team-reports">All reports</GoLink>}
          >
            {recentReports.length ? (
              <div className="list">
                {recentReports.map((r, index) => {
                  const proj = ps.find((p) => p.id === r.projectId);
                  return (
                    <div key={index} className="li">
                      <Person
                        employee={employeeById(r.empId)}
                        detail={`${proj ? proj.name + ' · ' : ''}${formatDate(r.date)} · ${r.hours}h`}
                      />
                      <span className="grow" />
                      {r.blockers ? <Badge status="bad" text="Blocker" /> : <Badge status="ok" text="Logged" />}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-s">No work reports submitted yet.</div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
