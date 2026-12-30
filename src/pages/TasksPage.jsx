import { changeTaskStatus } from '../actions/projectStatus.js';
import { openEditTask, openNewTask } from '../actions/projects.jsx';
import { Icon } from '../components/Icon.jsx';
import { PageHeader, Select, orEmpty } from '../components/ui.jsx';
import { formatDate } from '../lib/utils.js';
import { nameOf, pmProjects } from '../store/engine.js';
import { db, ui } from '../store/state.js';
import { setFilter } from '../store/store.js';

export function TasksPage({ user }) {
  const ps = pmProjects(user);
  const pid = ui.proj && ps.some((p) => p.id === ui.proj) ? ui.proj : (ps[0] || {}).id;
  const p = db.projects.find((x) => x.id === pid);
  if (!p)
    return (
      <>
        <PageHeader title="Tasks" />
        <div className="empty-s">No projects.</div>
      </>
    );
  const tks = db.tasks.filter((t) => t.projectId === pid);
  const cols = [
    ['todo', 'To do'],
    ['progress', 'In progress'],
    ['blocked', 'Blocked'],
    ['done', 'Done'],
  ];
  return (
    <>
      <PageHeader
        title="Tasks"
        subtitle="Assign work, track status and record blockers."
        actions={
          <>
            <Select
              name="proj"
              options={ps.map((x) => [x.id, x.name])}
              value={pid}
              onChange={(event) => setFilter('proj', event.target.value)}
              aria-label="Project"
              style={{ width: 'auto' }}
            />
            <button onClick={() => openNewTask({ p: pid })} className="btn">
              <Icon name="plus" />
              New task
            </button>
          </>
        }
      />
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
    </>
  );
}
