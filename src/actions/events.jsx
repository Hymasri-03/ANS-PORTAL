import { Form, FormError } from '../components/Form.jsx';
import { Select } from '../components/ui.jsx';
import { createId, formatDate, formatTime, parseTime, today } from '../lib/utils.js';
import { can, currentUser, nextWorkday, pmProjects } from '../store/engine.js';
import { closeModal, openModal, toast } from '../store/overlay.js';
import { db } from '../store/state.js';
import { audit, commit, notify } from '../store/store.js';

export function openNewEvent() {
  const user = currentUser(),
    ps = user.role === 'pm' ? pmProjects(user) : db.projects;
  openModal(
    'New event',
    <Form onSubmit={submitEvent} id="fev">
      <label className="fld">
        <span>Title</span>
        <input type="text" name="title" maxLength="80" />
      </label>
      <label className="fld">
        <span>Date</span>
        <input type="date" name="date" min={today()} defaultValue={nextWorkday(1)} />
      </label>
      <div className="fr">
        <label className="fld">
          <span>From</span>
          <input type="time" name="a" defaultValue="11:00" />
        </label>
        <label className="fld">
          <span>To</span>
          <input type="time" name="b" defaultValue="12:00" />
        </label>
      </div>
      <label className="fld">
        <span>Where</span>
        <input type="text" name="where" placeholder="Room or online" />
      </label>
      <label className="fld">
        <span>Who it’s for</span>
        <Select
          name="scope"
          options={[
            ...(user.role === 'pm' ? [] : [['company', 'Everyone at ANS']]),
            ...ps.map((p) => [p.id, 'Project · ' + p.name]),
          ]}
        />
      </label>
      <FormError />
    </Form>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="fev">
        Create event
      </button>
    </>,
  );
}

export function submitEvent(f, fail) {
  const user = currentUser();
  if (!can('announce', user)) return;
  const t = f.title.value.trim(),
    a = parseTime(f.a.value),
    b = parseTime(f.b.value),
    d = f.date.value,
    sc = f.scope.value;
  if (t.length < 3 || !d) return fail('Add a title and date.');
  if (a == null || b == null || b <= a) return fail('End time must be after start time.');
  const p = db.projects.find((x) => x.id === sc);
  if (user.role === 'pm' && !(p && p.pmId === user.id)) return fail('Choose one of your projects.');
  commit(() => {
    db.events.push({
      id: createId(),
      title: t,
      date: d,
      from: a,
      to: b,
      where: f.where.value.trim(),
      scope: p ? 'project' : 'company',
      projectId: p ? p.id : null,
      by: user.id,
    });
    audit('Created event', t, formatDate(d));
    notify(
      (p ? p.members : db.employees.map((e) => e.id)).filter((x) => x !== user.id),
      `New event: ${t}, ${formatDate(d)} at ${formatTime(a)}`,
      'calendar',
    );
  });
  closeModal();
  toast('Event created', 'ok');
}

export function removeEvent(d) {
  const user = currentUser(),
    e = db.events.find((x) => x.id === d.id);
  if (!e || !(e.by === user.id || ['ceo', 'cofounder'].includes(user.role))) return;
  commit(() => {
    db.events = db.events.filter((x) => x !== e);
    audit('Removed event', e.title);
  });
  toast('Event removed');
}
