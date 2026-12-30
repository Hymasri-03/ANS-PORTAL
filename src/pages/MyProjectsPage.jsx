import { changeTaskStatus } from '../actions/projectStatus.js';
import { DataTable } from '../components/DataTable.jsx';
import { Badge, Card, PageHeader, Select, orEmpty } from '../components/ui.jsx';
import { formatDate } from '../lib/utils.js';
import { myProjects, nameOf } from '../store/engine.js';
import { db } from '../store/state.js';

export function MyProjectsPage({ user }) {
  const ps = myProjects(user);
  const tks = db.tasks.filter((t) => t.assignee === user.id);
  return (
    <>
      <PageHeader
        title="My Projects"
        subtitle="Projects you’re assigned to and your tasks. Update status as you work."
      />
      <div className="grid">
        {orEmpty(
          ps.map((p) => {
            const pt = db.tasks.filter((t) => t.projectId === p.id);
            const dn = pt.filter((t) => t.status === 'done').length;
            const pc = pt.length ? Math.round((dn / pt.length) * 100) : 0;
            return (
              <div key={p.id} className="c4">
                <Card>
                  <div className="pc">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '8px',
                        alignItems: 'flex-start',
                      }}
                    >
                      <h4>{p.name}</h4>
                      <Badge status={p.status} />
                    </div>
                    <p className="muted mt0" style={{ margin: '0', fontSize: '13.5px' }}>
                      {p.desc}
                    </p>
                    <div className="prog">
                      <i style={{ '--w': `${pc}%` }} />
                    </div>
                    <small className="muted">
                      {pc}% of tasks done · deadline {formatDate(p.deadline)} · PM {nameOf(p.pmId)}
                    </small>
                  </div>
                </Card>
              </div>
            );
          }),
          <div className="c12">
            <div className="empty-s">You’re not assigned to any project yet.</div>
          </div>,
        )}
        <div className="c12">
          <Card title="My tasks">
            <DataTable
              columns={[
                { l: 'Task' },
                { l: 'Project' },
                { l: 'Due' },
                { l: 'Priority' },
                { l: 'Status' },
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
                  (db.projects.find((p) => p.id === t.projectId) || {}).name,
                  <span className="nowrap">{formatDate(t.due)}</span>,
                  t.priority,
                  <Select
                    name="st"
                    options={[
                      ['todo', 'To do'],
                      ['progress', 'In progress'],
                      ['blocked', 'Blocked'],
                      ['done', 'Done'],
                    ]}
                    value={t.status}
                    onChange={(event) => changeTaskStatus(t.id, event.target.value)}
                    aria-label={`Status for ${t.title}`}
                    style={{ minHeight: '36px', width: 'auto' }}
                  />,
                ],
              }))}
              empty="No tasks assigned to you."
            />
          </Card>
        </div>
      </div>
    </>
  );
}
