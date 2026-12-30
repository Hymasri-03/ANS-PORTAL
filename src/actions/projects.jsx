import { Form, FormError } from '../components/Form.jsx';
import { Select } from '../components/ui.jsx';
import { addDays, createId, nowISO, today } from '../lib/utils.js';
import { currentUser, nameOf } from '../store/engine.js';
import { closeModal, openModal, toast } from '../store/overlay.js';
import { db } from '../store/state.js';
import { commit, notify } from '../store/store.js';

export function openNewTask(d) {
  return openTaskModal(null, d.p);
}

export function openEditTask(d) {
  const t = db.tasks.find((x) => x.id === d.id);
  openTaskModal(t, t.projectId);
}

export function openTaskModal(t, pid) {
  const p = db.projects.find((x) => x.id === pid);
  t = t || {
    title: '',
    assignee: p.members[0],
    due: addDays(today(), 7),
    priority: 'Medium',
    status: 'todo',
    blocker: '',
  };
  openModal(
    t.id ? 'Edit task' : 'New task',
    <Form onSubmit={submitTask} id="ftk">
      <input type="hidden" name="id" defaultValue={t.id || ''} />
      <input type="hidden" name="p" defaultValue={pid} />
      <label className="fld">
        <span>Task</span>
        <input type="text" name="title" defaultValue={t.title} required />
      </label>
      <div className="fr">
        <label className="fld">
          <span>Assignee</span>
          <Select
            name="assignee"
            options={p.members.map((id) => [id, nameOf(id)])}
            defaultValue={t.assignee}
          />
        </label>
        <label className="fld">
          <span>Due date</span>
          <input type="date" name="due" defaultValue={t.due} required />
        </label>
        <label className="fld">
          <span>Priority</span>
          <Select name="priority" options={['Low', 'Medium', 'High']} defaultValue={t.priority} />
        </label>
        <label className="fld">
          <span>Status</span>
          <Select
            name="status"
            options={[
              ['todo', 'To do'],
              ['progress', 'In progress'],
              ['blocked', 'Blocked'],
              ['done', 'Done'],
            ]}
            defaultValue={t.status}
          />
        </label>
      </div>
      <label className="fld">
        <span>Blocker (if blocked)</span>
        <input type="text" name="blocker" defaultValue={t.blocker} />
      </label>
      <FormError />
    </Form>,
    <>
      {t.id ? (
        <button onClick={() => deleteTask({ id: t.id })} className="btn bad">
          Delete
        </button>
      ) : null}
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="ftk">
        {t.id ? 'Save' : 'Create task'}
      </button>
    </>,
  );
}

export function deleteTask(d) {
  commit(() => {
    db.tasks = db.tasks.filter((t) => t.id !== d.id);
  });
  closeModal();
  toast('Task deleted');
}

export function submitWorkReport(f, fail) {
  const user = currentUser();
  const d = f.date.value,
    h = parseFloat(f.hours.value),
    pid = f.projectId.value,
    s = f.summary.value.trim();
  if (!d || !pid) return fail('Choose a date and project.');
  if (!(h > 0 && h <= 14)) return fail('Hours must be between 0.5 and 14.');
  if (s.length < 5) return fail('Describe the work done.');
  commit(() => {
    db.reports.push({
      id: createId(),
      empId: user.id,
      date: d,
      projectId: pid,
      hours: h,
      summary: s,
      blockers: f.blockers.value.trim(),
      at: nowISO(),
    });
    const p = db.projects.find((x) => x.id === pid);
    if (f.blockers.value.trim())
      notify(
        [p.pmId],
        `${user.name} reported a blocker on ${p.name}: ${f.blockers.value.trim()}`,
        'team-reports',
      );
  });
  toast('Work report submitted', 'ok');
}

export function submitTask(f, fail) {
  const id = f.id.value;
  const o = {
    title: f.title.value.trim(),
    assignee: f.assignee.value,
    due: f.due.value,
    priority: f.priority.value,
    status: f.status.value,
    blocker: f.blocker.value.trim(),
  };
  if (o.title.length < 3 || !o.due) return fail('Add a task name and due date.');
  if (o.status === 'blocked' && !o.blocker) return fail('Describe the blocker.');
  commit(() => {
    if (id) {
      const t = db.tasks.find((x) => x.id === id);
      Object.assign(t, o);
    } else {
      db.tasks.push({ id: createId(), projectId: f.p.value, ...o });
      notify([o.assignee], `New task assigned: ${o.title}`, 'my-projects');
    }
  });
  closeModal();
  toast(id ? 'Task saved' : 'Task created', 'ok');
}
