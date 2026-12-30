import { selectProject } from '../actions/navigation.js';
import { changeProjectStatus } from '../actions/projectStatus.js';
import { Avatar, Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Hero } from '../components/Hero.jsx';
import { Icon } from '../components/Icon.jsx';
import {
  Badge,
  BarList,
  Card,
  DayBadge,
  GoLink,
  Select,
  StatCard,
  orEmpty,
} from '../components/ui.jsx';
import { addDays, formatDate, today } from '../lib/utils.js';
import { dayInfo, employeeById, pmProjects } from '../store/engine.js';
import { db } from '../store/state.js';

import { useState } from 'react';

export function AssignedProjectsPage({ user }) {
  const T = today();
  const [viewMode, setViewMode] = useState('cards');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('deadline');

  const ps = pmProjects(user);
  const pids = new Set(ps.map((p) => p.id));
  const allTasks = db.tasks.filter((t) => pids.has(t.projectId));
  const doneTasks = allTasks.filter((t) => t.status === 'done').length;
  const blockedTasks = allTasks.filter((t) => t.status === 'blocked');
  const overdueTasks = allTasks.filter((t) => t.status !== 'done' && t.due < T);
  const pendingTasks = allTasks
    .filter((t) => t.status !== 'done')
    .sort((a, b) => a.due.localeCompare(b.due));
  const activeProjects = ps.filter((p) => p.status !== 'Completed');
  const completedProjects = ps.filter((p) => p.status === 'Completed');
  const memberIds = [...new Set(ps.flatMap((p) => p.members))];
  const teamMembers = memberIds.map((id) => employeeById(id)).filter(Boolean);
  const recentReports = db.reports
    .filter((r) => pids.has(r.projectId))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);

  const upcomingDeadlines = [
    ...activeProjects.map((p) => ({
      id: 'p-' + p.id,
      title: p.name,
      meta: `${p.status} · Project deadline`,
      due: p.deadline,
    })),
    ...pendingTasks
      .filter((t) => t.due <= addDays(T, 14))
      .map((t) => ({
        id: 't-' + t.id,
        title: t.title,
        meta: `${(ps.find((p) => p.id === t.projectId) || {}).name || 'Project'} · Task`,
        due: t.due,
      })),
  ]
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 5);

  const taskBreakdown = [
    ['Done', doneTasks, 'var(--ok)'],
    ['In progress', allTasks.filter((t) => t.status === 'progress').length, 'var(--blue)'],
    ['To do', allTasks.filter((t) => t.status === 'todo').length, 'var(--mute)'],
    ['Blocked', blockedTasks.length, 'var(--bad)'],
  ];

  const q = search.trim().toLowerCase();
  const filteredProjects = ps
    .map((p) => {
      const pt = db.tasks.filter((t) => t.projectId === p.id);
      const dn = pt.filter((t) => t.status === 'done').length;
      const pc = pt.length ? Math.round((dn / pt.length) * 100) : 0;
      const bl = pt.filter((t) => t.status === 'blocked').length;
      const pend = pt.length - dn;
      return { p, pt, dn, pc, bl, pend };
    })
    .filter(({ p }) => (!statusFilter || p.status === statusFilter) && (!q || `${p.name} ${p.desc}`.toLowerCase().includes(q)))
    .sort((a, b) => {
      if (sortBy === 'progress') return b.pc - a.pc;
      if (sortBy === 'name') return a.p.name.localeCompare(b.p.name);
      return a.p.deadline.localeCompare(b.p.deadline);
    });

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
        <a className="btn gh" href="#team-reports">
          <Icon name="report" size={16} />
          Work reports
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
          note={`${activeProjects.length} active · ${completedProjects.length} completed`}
          icon="proj"
        />
        <StatCard
          label="Team members"
          value={memberIds.length}
          note="Across your projects"
          icon="users"
          to="team"
        />
        <StatCard
          label="Completed tasks"
          value={`${doneTasks}/${allTasks.length}`}
          note={`${allTasks.length ? Math.round((doneTasks / allTasks.length) * 100) : 0}% overall`}
          tone="ok"
          icon="check"
          to="pm-tasks"
        />
        <StatCard
          label="Pending tasks"
          value={pendingTasks.length}
          note={overdueTasks.length ? `${overdueTasks.length} overdue` : 'On schedule'}
          tone="warn"
          icon="task"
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
        <StatCard
          label="Upcoming deadlines"
          value={upcomingDeadlines.length}
          note="Next 14 days"
          icon="cal"
          to="blockers"
        />
      </div>

      <Card
        title={
          <>
            <Icon name="proj" />
            Projects overview ({filteredProjects.length})
          </>
        }
        side={
          <div className="btn-row">
            <button
              type="button"
              className={`btn sm ${viewMode === 'cards' ? '' : 'gh'}`}
              onClick={() => setViewMode('cards')}
            >
              <Icon name="grid" size={15} />
              Cards
            </button>
            <button
              type="button"
              className={`btn sm ${viewMode === 'table' ? '' : 'gh'}`}
              onClick={() => setViewMode('table')}
            >
              <Icon name="task" size={15} />
              Table
            </button>
          </div>
        }
      >
        <div className="tt">
          <label className="sr">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Search projects"
              aria-label="Search projects"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <Select
            name="pstatus"
            options={[['', 'All statuses'], 'On track', 'At risk', 'Delayed', 'Completed']}
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Project status"
          />
          <Select
            name="psort"
            options={[
              ['deadline', 'Sort: Deadline'],
              ['progress', 'Sort: Completion %'],
              ['name', 'Sort: Name'],
            ]}
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            aria-label="Sort projects"
          />
        </div>

        {viewMode === 'cards' ? (
          <div className="grid">
            {orEmpty(
              filteredProjects.map(({ p, pt, dn, pc, bl, pend }) => (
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
                            {dn}/{pt.length} done
                          </span>
                        </div>
                        <div>
                          <b>{pend}</b>
                          <span>Pending tasks</span>
                        </div>
                        <div>
                          <b style={{ color: bl ? 'var(--bad)' : 'inherit' }}>{bl}</b>
                          <span>Blocked</span>
                        </div>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <small className="muted">
                          {formatDate(p.start)} →{' '}
                          <b
                            style={{
                              color:
                                p.deadline < T && p.status !== 'Completed'
                                  ? 'var(--bad)'
                                  : 'inherit',
                            }}
                          >
                            {formatDate(p.deadline)}
                          </b>
                        </small>
                        <span className="stk" title={`${p.members.length} team members`}>
                          {p.members.slice(0, 4).map((x) => (
                            <Avatar key={x} employee={employeeById(x)} size={24} />
                          ))}
                        </span>
                      </div>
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
                          Team ({p.members.length})
                        </a>
                      </div>
                    </div>
                  </Card>
                </div>
              )),
              <div className="c12">
                <div className="empty-s">No projects match the selected filters.</div>
              </div>,
            )}
          </div>
        ) : (
          <DataTable
            columns={[
              { l: 'Project' },
              { l: 'Team', n: 1 },
              { l: 'Start Date' },
              { l: 'Deadline' },
              { l: 'Progress', n: 1 },
              { l: 'Pending', n: 1 },
              { l: 'Status' },
              { l: '' },
            ]}
            rows={filteredProjects.map(({ p, pc, pend }) => ({
              cells: [
                <>
                  <b>{p.name}</b>
                  <br />
                  <small className="muted">{p.desc}</small>
                </>,
                p.members.length,
                <span className="nowrap">{formatDate(p.start)}</span>,
                <span className="nowrap">{formatDate(p.deadline)}</span>,
                `${pc}%`,
                pend,
                <Badge status={p.status} />,
                <div className="ra">
                  <a
                    onClick={() => selectProject({ id: p.id })}
                    className="btn sm gh"
                    href="#pm-tasks"
                  >
                    Tasks
                  </a>
                </div>,
              ],
            }))}
            empty="No projects match the selected filters."
          />
        )}
      </Card>

      <div className="grid">
        <div className="c6">
          <Card
            title={
              <>
                <Icon name="chart" />
                Task completion progress
              </>
            }
            side={<GoLink to="pm-tasks">Manage tasks</GoLink>}
          >
            {allTasks.length ? (
              <BarList rows={taskBreakdown} max={allTasks.length} />
            ) : (
              <div className="empty-s">No tasks created for your projects yet.</div>
            )}
          </Card>
        </div>

        <div className="c6">
          <Card
            title={
              <>
                <Icon name="cal" />
                Upcoming deadlines
              </>
            }
            side={<GoLink to="blockers">Deadlines</GoLink>}
          >
            {upcomingDeadlines.length ? (
              <div className="list">
                {upcomingDeadlines.map((d) => (
                  <div key={d.id} className="li">
                    <div className="grow">
                      <b>{d.title}</b>
                      <small>{d.meta}</small>
                    </div>
                    <Badge
                      status={d.due < T ? 'bad' : 'pending'}
                      text={d.due < T ? `Overdue · ${formatDate(d.due)}` : formatDate(d.due)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-s">No upcoming deadlines in the next 14 days.</div>
            )}
          </Card>
        </div>

        <div className="c6">
          <Card
            title={
              <>
                <Icon name="task" />
                Pending tasks
              </>
            }
            side={<GoLink to="pm-tasks">All tasks</GoLink>}
          >
            {pendingTasks.length ? (
              <div className="list">
                {pendingTasks.slice(0, 5).map((t) => {
                  const proj = ps.find((p) => p.id === t.projectId);
                  const assignee = employeeById(t.assignee);
                  return (
                    <div key={t.id} className="li">
                      <div className="grow">
                        <b>{t.title}</b>
                        <small>
                          {proj ? proj.name : 'Project'}
                          {assignee ? ` · ${assignee.name}` : ''} · due {formatDate(t.due)}
                        </small>
                      </div>
                      <Badge status={t.status} />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-s">All project tasks are completed.</div>
            )}
          </Card>
        </div>

        <div className="c6">
          <Card
            title={
              <>
                <Icon name="users" />
                Team members overview
              </>
            }
            side={<GoLink to="team">View team</GoLink>}
          >
            {teamMembers.length ? (
              <div className="list">
                {teamMembers.slice(0, 5).map((m) => {
                  const openCount = pendingTasks.filter((t) => t.assignee === m.id).length;
                  return (
                    <div key={m.id} className="li">
                      <Person employee={m} detail={`${m.desig} · ${openCount} open tasks`} />
                      <span className="grow" />
                      <DayBadge day={dayInfo(m, T, T)} />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-s">No team members assigned yet.</div>
            )}
          </Card>
        </div>

        <div className="c6">
          <Card
            title={
              <>
                <Icon name="flag" />
                Project blockers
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
                Daily work reports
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
