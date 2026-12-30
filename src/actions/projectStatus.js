import { openTaskModal } from './projects.jsx';
import { toast } from '../store/overlay.js';
import { db } from '../store/state.js';
import { audit, commit } from '../store/store.js';

export function changeTaskStatus(id, status) {
  const task = db.tasks.find((t) => t.id === id);
  if (!task) return;
  if (status === 'blocked' && !task.blocker) {
    /* A blocked task needs a blocker, so ask for it first. */
    openTaskModal({ ...task, status }, task.projectId);
    return;
  }
  commit(() => {
    task.status = status;
    if (status !== 'blocked') task.blocker = '';
  });
  toast('Task status updated', 'ok');
}

export function changeProjectStatus(id, status) {
  const project = db.projects.find((p) => p.id === id);
  commit(() => {
    audit('Updated project status', project.name, `${project.status} → ${status}`);
    project.status = status;
  });
  toast('Project status updated', 'ok');
}
