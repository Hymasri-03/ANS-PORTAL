import { changeTaskStatus } from '../actions/projectStatus.js';
import { openEditTask, openNewTask } from '../actions/projects.jsx';
import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Icon } from '../components/Icon.jsx';
import { Badge, Card, PageHeader, Select, StatCard, orEmpty } from '../components/ui.jsx';
import { formatDate } from '../lib/utils.js';
import { employeeById, nameOf, pmProjects } from '../store/engine.js';
import { db, ui } from '../store/state.js';
import { setFilter } from '../store/store.js';

import { useState } from 'react';

export function TasksPage({ user }) {
  const [viewMode, setViewMode] = useState('board');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');

  const ps = pmProjects(user);
  const pid = ui.proj && ps.some((p) => p.id === ui.proj) ? ui.proj : (ps[0] || {}).id;
  const p = db.projects.find((x) => x.id === pid);
  if (!p) {
    return (
      <>
        <PageHeader title="Tasks" />
        <div className="empty-s">No projects.</div>
      </>
    );
  }

  const allProjectTasks = db.tasks.filter((t) => t.projectId === pid);
  const q = search.trim().toLowerCase();
  const tks = allProjectTasks.filter(
    (t) =>
      (!priorityFilter || t.priority === priorityFilter) &&
      (!assigneeFilter || t.assignee === assigneeFilter) &&
      (!q || `${t.title} ${nameOf(t.assignee)} ${t.blocker || ''}`.toLowerCase().includes(q)),
  );

  const cols = [
    ['todo', 'To do'],
    ['progress', 'In progress'],
    ['blocked', 'Blocked'],
    ['done', 'Done'],
  ];

  const progressFor = (status) => (status === 'done' ? 100 : status === 'progress' ? 50 : 0);

  return (
    <>
      <PageHeader
        title="Tasks"
        subtitle="Assign work, track status and record blockers across Kanban and List views."
        actions={
          <div className="btn-row">
            <Select
              name="proj"
              options={ps.map((x) => [x.id, x.name])}
              value={pid}
              onChange={(event) => setFilter('proj', event.target.value)}
              aria-label="Project"
              style={{ width: 'auto' }}
            />
            <button
              type="button"
              className={`btn sm ${viewMode === 'board' ? '' : 'gh'}`}
              onClick={() => setViewMode('board')}
            >
              <Icon name="grid" size={15} />
              Kanban
            </button>
            <button
              type="button"
              className={`btn sm ${viewMode === 'list' ? '' : 'gh'}`}
              onClick={() => setViewMode('list')}
            >
              <Icon name="task" size={15} />
              List
            </button>
            <button type="button" onClick={() => openNewTask({ p: pid })} className="btn">
              <Icon name="plus" />
              New task
            </button>
          </div>
        }
      />

      <div className="stats">
        <StatCard label="Total tasks" value={allProjectTasks.length} icon="task" />
        <StatCard
          label="In progress"
          value={allProjectTasks.filter((t) => t.status === 'progress').length}
          icon="clock"
        />
        <StatCard
          label="Blocked"
          value={allProjectTasks.filter((t) => t.status === 'blocked').length}
          tone="bad"
          icon="flag"
        />
        <StatCard
          label="Completed"
          value={allProjectTasks.filter((t) => t.status === 'done').length}
          tone="ok"
          icon="check"
        />
      </div>

      <Card>
        <div className="tt">
          <label className="sr">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Search tasks or assignee"
              aria-label="Search tasks"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <Select
            name="tprio"
            options={[['', 'All priorities'], 'High', 'Medium', 'Low']}
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
            aria-label="Priority"
          />
          <Select
            name="tass"
            options={[['', 'All assignees'], ...p.members.map((id) => [id, nameOf(id)])]}
            value={assigneeFilter}
            onChange={(event) => setAssigneeFilter(event.target.value)}
            aria-label="Assignee"
          />
          {(search || priorityFilter || assigneeFilter) && (
            <button
              type="button"
              className="btn sm gh"
              onClick={() => {
                setSearch('');
                setPriorityFilter('');
                setAssigneeFilter('');
              }}
            >
              Clear
            </button>
          )}
        </div>

        {viewMode === 'board' ? (
          <div className="kb">
            {cols.map(([k, l]) => {
              const list = tks.filter((t) => t.status === k);
              return (
                <div key={k} className="col">
                  <h4>
                    <span>{l}</span>
                    <span>{list.length}</span>
                  </h4>
                  {orEmpty(
                    list.map((t) => (
                      <div key={t.id} className={`tk ${k}`}>
                        <b>{t.title}</b>
                        <small>
                          {nameOf(t.assignee)} · due {formatDate(t.due)} · {t.priority}
                        </small>
                        {t.blocker ? (
                          <small style={{ color: 'var(--bad)' }}>Blocker: {t.blocker}</small>
                        ) : null}
                        <Select
                          name="st"
                          options={cols}
                          value={t.status}
                          onChange={(event) => changeTaskStatus(t.id, event.target.value)}
                          aria-label="Status"
                        />
                        <button
                          type="button"
                          onClick={() => openEditTask({ id: t.id })}
                          className="btn sm gh"
                          style={{ marginTop: '6px', width: '100%' }}
                        >
                          Edit
                        </button>
                      </div>
                    )),
                    <small className="muted" style={{ padding: '4px' }}>
                      No tasks
                    </small>,
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <DataTable
            columns={[
              { l: 'Task' },
              { l: 'Assignee' },
              { l: 'Project' },
              { l: 'Priority' },
              { l: 'Due Date' },
              { l: 'Progress', n: 1 },
              { l: 'Status' },
              { l: '' },
            ]}
            rows={tks.map((t) => ({
              cells: [
                <>
                  <b>{t.title}</b>
                  {t.blocker ? (
                    <>
                      <br />
                      <small style={{ color: 'var(--bad)' }}>Blocker: {t.blocker}</small>
                    </>
                  ) : null}
                </>,
                <Person employee={employeeById(t.assignee)} />,
                p.name,
                <Badge
                  status={t.priority === 'High' ? 'pending' : 'todo'}
                  text={t.priority}
                />,
                <span className="nowrap">{formatDate(t.due)}</span>,
                `${progressFor(t.status)}%`,
                <Select
                  name="st-list"
                  options={cols}
                  value={t.status}
                  onChange={(event) => changeTaskStatus(t.id, event.target.value)}
                  aria-label="Status"
                  className="compact-sel"
                />,
                <div className="ra">
                  <button
                    type="button"
                    onClick={() => openEditTask({ id: t.id })}
                    className="btn sm gh"
                  >
                    Edit
                  </button>
                </div>,
              ],
            }))}
            empty="No tasks match the selected filters."
          />
        )}
      </Card>
    </>
  );
}
