import { Avatar, Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Icon } from '../components/Icon.jsx';
import { Badge, Card, DayBadge, PageHeader, RequestWhen, StatCard, Tabs } from '../components/ui.jsx';
import { ROLES } from '../data/constants.js';
import { formatDate, formatDuration, formatTime, today } from '../lib/utils.js';
import { dayInfo, employeeById, pmProjects, requestLabel } from '../store/engine.js';
import { closeModal, openModal } from '../store/overlay.js';
import { db, ui } from '../store/state.js';

import { useState } from 'react';

function openTeamMemberPreview(member, projects, tasks) {
  const T = today();
  const mine = tasks.filter((t) => t.assignee === member.id);
  const completed = mine.filter((t) => t.status === 'done').length;
  const pending = mine.filter((t) => t.status !== 'done');
  const blocked = mine.filter((t) => t.status === 'blocked').length;

  openModal(
    `${member.name} — Project Profile`,
    <>
      <div className="who" style={{ marginBottom: '16px', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div className="who">
          <Avatar employee={member} size={52} />
          <span>
            <b style={{ fontSize: '17px' }}>{member.name}</b>
            <small>
              {member.code} · {member.desig}
            </small>
          </span>
        </div>
        <DayBadge day={dayInfo(member, T, T)} />
      </div>

      <dl className="kv">
        {[
          ['Department', member.dept],
          ['Assigned projects', projects.map((p) => p.name).join(', ') || '—'],
          ['Assigned tasks', mine.length],
          ['Completed / Pending', `${completed} / ${pending.length}`],
          ['Blocked tasks', blocked],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      <h4 style={{ margin: '18px 0 8px' }}>Assigned Tasks</h4>
      {mine.length ? (
        <div className="list">
          {mine.slice(0, 6).map((t) => {
            const p = projects.find((x) => x.id === t.projectId);
            return (
              <div key={t.id} className="li">
                <div className="grow">
                  <b>{t.title}</b>
                  <small>
                    {p ? p.name : 'Project'} · due {formatDate(t.due)} · {t.priority}
                  </small>
                </div>
                <Badge status={t.status} />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-s">No tasks assigned on your projects.</div>
      )}
    </>,
    <button type="button" onClick={closeModal} className="btn">
      Close
    </button>,
    { drawer: true },
  );
}

export function TeamPage({ user }) {
  const T = today();
  const tab = ui.tab.pmTeam || 'members';
  const [attDate, setAttDate] = useState(T);

  const projects = pmProjects(user);
  const pids = new Set(projects.map((p) => p.id));
  const projectTasks = db.tasks.filter((t) => pids.has(t.projectId));
  const ids = [...new Set(projects.flatMap((p) => p.members))];
  const members = ids.map((id) => employeeById(id)).filter(Boolean);

  const teamRequests = db.requests
    .filter((r) => ids.includes(r.empId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <PageHeader
        title="Teams"
        subtitle="Members across your assigned projects, tasks, and proposed preview views. Salary data is not available to project managers."
      />

      <div className="stats">
        <StatCard label="Team members" value={members.length} icon="users" />
        <StatCard label="Assigned projects" value={projects.length} icon="proj" />
        <StatCard
          label="Open tasks"
          value={projectTasks.filter((t) => t.status !== 'done').length}
          tone="warn"
          icon="task"
          to="pm-tasks"
        />
        <StatCard
          label="Completed tasks"
          value={projectTasks.filter((t) => t.status === 'done').length}
          tone="ok"
          icon="check"
          to="pm-tasks"
        />
      </div>

      <Card>
        <div className="tt">
          <Tabs
            name="pmTeam"
            items={[
              ['members', `Team Members (${members.length})`],
              ['attendance', 'Team Attendance (Preview)'],
              ['requests', `Team Requests (Preview · ${teamRequests.length})`],
            ]}
            current={tab}
          />
        </div>

        {tab === 'members' && (
          <DataTable
            columns={[
              { l: 'Member' },
              { l: 'Designation' },
              { l: 'Assigned Projects' },
              { l: 'Assigned', n: 1 },
              { l: 'Completed', n: 1 },
              { l: 'Pending', n: 1 },
              { l: 'Work Status' },
              { l: '' },
            ]}
            rows={members.map((e) => {
              const eProjects = projects.filter((p) => p.members.includes(e.id));
              const eTasks = projectTasks.filter((t) => t.assignee === e.id);
              const done = eTasks.filter((t) => t.status === 'done').length;
              const pend = eTasks.length - done;
              return {
                onClick: () => openTeamMemberPreview(e, eProjects, projectTasks),
                cells: [
                  <Person employee={e} detail={e.code} />,
                  e.desig,
                  eProjects.map((p) => p.name).join(', '),
                  eTasks.length,
                  done,
                  pend,
                  <DayBadge day={dayInfo(e, T, T)} />,
                  <div className="ra">
                    <button
                      type="button"
                      className="btn sm gh"
                      onClick={(event) => {
                        event.stopPropagation();
                        openTeamMemberPreview(e, eProjects, projectTasks);
                      }}
                    >
                      <Icon name="eye" size={15} />
                      Preview
                    </button>
                  </div>,
                ],
              };
            })}
            search="Search team member"
          />
        )}

        {tab === 'attendance' && (
          <>
            <p className="note warn" style={{ marginTop: 0 }}>
              <Icon name="alert" />
              <span>
                Frontend preview using demonstration data for your assigned team members only.
                Dedicated team attendance permissions are pending management approval.
              </span>
            </p>
            <DataTable
              columns={[
                { l: 'Team Member' },
                { l: 'Date' },
                { l: 'Check-in' },
                { l: 'Check-out' },
                { l: 'Working Hours' },
                { l: 'Status' },
              ]}
              rows={members.map((e) => {
                const i = dayInfo(e, attDate, T);
                return {
                  cells: [
                    <Person employee={e} detail={e.code} />,
                    <span className="nowrap">{formatDate(attDate)}</span>,
                    formatTime(i.in),
                    formatTime(i.out),
                    formatDuration(i.worked),
                    <DayBadge day={i} />,
                  ],
                };
              })}
              search="Search team member"
              tools={
                <input
                  type="date"
                  value={attDate}
                  max={T}
                  onChange={(event) => setAttDate(event.target.value || T)}
                  aria-label="Attendance date"
                />
              }
            />
          </>
        )}

        {tab === 'requests' && (
          <>
            <p className="note warn" style={{ marginTop: 0 }}>
              <Icon name="alert" />
              <span>
                Frontend preview (read-only) of assigned team members’ Leave, Permission, and WFH
                requests. Approval actions remain with HR/Management until confirmed.
              </span>
            </p>
            <DataTable
              columns={[
                { l: 'Request ID' },
                { l: 'Team Member' },
                { l: 'Type' },
                { l: 'When' },
                { l: 'Reason' },
                { l: 'Status' },
                { l: 'Review Stage' },
              ]}
              rows={teamRequests.map((r) => {
                const e = employeeById(r.empId);
                return {
                  cells: [
                    <code style={{ fontSize: '12px', fontWeight: 600 }}>{r.id}</code>,
                    <Person employee={e} detail={e?.code} />,
                    <b>{requestLabel(r)}</b>,
                    <RequestWhen request={r} />,
                    r.reason,
                    <Badge status={r.status} />,
                    <small className="muted">
                      {r.status === 'pending'
                        ? `Routed to ${r.routeTo.map((x) => ROLES[x]).join(' / ')}`
                        : r.decision
                          ? `${ROLES[r.decision.role] || ''}`
                          : 'Completed'}
                    </small>,
                  ],
                };
              })}
              search="Search team requests"
              empty="No requests from your assigned team members."
            />
          </>
        )}
      </Card>
    </>
  );
}
