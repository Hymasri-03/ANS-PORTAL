import { Form, FormError } from '../components/Form.jsx';
import { Select } from '../components/ui.jsx';
import { createId, nowISO } from '../lib/utils.js';
import { can, canSeeAnnouncement, currentUser, pmProjects } from '../store/engine.js';
import { closeModal, openModal, toast } from '../store/overlay.js';
import { db } from '../store/state.js';
import { audit, commit, notify } from '../store/store.js';

export function markAnnouncementRead(d) {
  const user = currentUser();
  commit(() => {
    (db.reads[d.id] || (db.reads[d.id] = [])).includes(user.id) || db.reads[d.id].push(user.id);
  });
}

export function markAllAnnouncementsRead() {
  const user = currentUser();
  commit(() => {
    for (const a of db.announcements)
      if (canSeeAnnouncement(user, a)) {
        (db.reads[a.id] || (db.reads[a.id] = [])).includes(user.id) || db.reads[a.id].push(user.id);
      }
  });
}

export function removeAnnouncement(d) {
  const user = currentUser();
  const a = db.announcements.find((x) => x.id === d.id);
  if (
    !a ||
    !can('announce', user) ||
    !(a.by === user.id || ['ceo', 'cofounder'].includes(user.role))
  )
    return;
  commit(() => {
    db.announcements = db.announcements.filter((x) => x.id !== d.id);
    audit('Removed announcement', a.title);
  });
  toast('Announcement removed');
}

export function openNewAnnouncement() {
  const user = currentUser();
  const ps = user.role === 'pm' ? pmProjects(user) : [];
  openModal(
    'New announcement',
    <Form onSubmit={submitAnnouncement} id="fann">
      <label className="fld">
        <span>Title</span>
        <input type="text" name="title" required maxLength="120" />
      </label>
      <label className="fld">
        <span>Message</span>
        <textarea name="body" required />
      </label>
      <label className="fld">
        <span>Audience</span>
        <Select
          name="scope"
          options={
            user.role === 'pm'
              ? ps.map((p) => ['p:' + p.id, 'Project · ' + p.name])
              : [
                  ['company', 'Everyone at ANS'],
                  ...db.projects.map((p) => ['p:' + p.id, 'Project · ' + p.name]),
                ]
          }
        />
      </label>
      <label className="fld">
        <span>Priority</span>
        <Select
          name="priority"
          options={[
            ['info', 'Normal'],
            ['high', 'High'],
          ]}
          defaultValue="info"
        />
      </label>
      {user.role !== 'pm' ? (
        <label className="chk">
          <input type="checkbox" name="pinned" /> Pin to the top
        </label>
      ) : null}
      <FormError />
    </Form>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="fann">
        Publish
      </button>
    </>,
  );
}

export function submitAnnouncement(f, fail) {
  const user = currentUser();
  const title = f.title.value.trim(),
    body = f.body.value.trim(),
    sc = f.scope.value;
  if (title.length < 3 || body.length < 3) return fail('Add a title and a message.');
  const proj = sc.startsWith('p:') ? sc.slice(2) : null;
  if (user.role === 'pm' && !pmProjects(user).some((p) => p.id === proj))
    return fail('Choose one of your projects.');
  commit(() => {
    const a = {
      id: createId(),
      title,
      body,
      scope: proj ? 'project' : 'company',
      projectId: proj,
      by: user.id,
      at: nowISO(),
      priority: f.priority.value,
      pinned: !!(f.pinned && f.pinned.checked),
    };
    db.announcements.push(a);
    db.reads[a.id] = [user.id];
    audit('Published announcement', title, proj ? 'Project' : 'Company-wide');
    const to = proj
      ? db.projects.find((p) => p.id === proj).members
      : db.employees.map((e) => e.id);
    notify(
      to.filter((x) => x !== user.id),
      `New announcement: ${title}`,
      'announcements',
    );
  });
  closeModal();
  toast('Announcement published', 'ok');
}
