import { Form, FormError } from '../components/Form.jsx';
import { Icon } from '../components/Icon.jsx';
import { AnnouncementTag, Badge, Select } from '../components/ui.jsx';
import { ROLES } from '../data/constants.js';
import { createId, formatDateTime, nowISO } from '../lib/utils.js';
import { can, canSeeAnnouncement, currentUser, employeeById, pmProjects } from '../store/engine.js';
import { closeModal, openModal, toast } from '../store/overlay.js';
import { db } from '../store/state.js';
import { audit, commit, notify } from '../store/store.js';

import { useState } from 'react';

export function markAnnouncementRead(d) {
  const user = currentUser();
  commit(() => {
    (db.reads[d.id] || (db.reads[d.id] = [])).includes(user.id) || db.reads[d.id].push(user.id);
  });
}

export function markAllAnnouncementsRead() {
  const user = currentUser();
  commit(() => {
    for (const a of db.announcements) {
      if (canSeeAnnouncement(user, a)) {
        (db.reads[a.id] || (db.reads[a.id] = [])).includes(user.id) || db.reads[a.id].push(user.id);
      }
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
  ) {
    return;
  }
  commit(() => {
    db.announcements = db.announcements.filter((x) => x.id !== d.id);
    audit('Removed announcement', a.title);
  });
  closeModal();
  toast('Announcement removed');
}

export function openAnnouncementDetail(d) {
  const user = currentUser();
  const a = db.announcements.find((x) => x.id === d.id);
  if (!a) return;
  const by = employeeById(a.by);
  const proj = a.projectId && db.projects.find((p) => p.id === a.projectId);
  const read = (db.reads[a.id] || []).includes(user.id);
  const canRemove =
    can('announce', user) && (a.by === user.id || ['ceo', 'cofounder'].includes(user.role));

  openModal(
    a.title,
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <AnnouncementTag announcement={a} />
        {a.category && <Badge status="info" text={a.category} />}
        {a.pinned && <Badge status="approved" text="Pinned" />}
        {proj && <Badge status="progress" text={proj.name} />}
        <Badge
          status={a.priority === 'high' ? 'bad' : 'todo'}
          text={a.priority === 'high' ? 'High priority' : 'Normal'}
        />
      </div>
      <dl className="kv" style={{ marginBottom: 14 }}>
        <div>
          <dt>Published by</dt>
          <dd>{by ? `${by.name} (${ROLES[by.role]})` : '—'}</dd>
        </div>
        <div>
          <dt>Published at</dt>
          <dd>{formatDateTime(a.at)}</dd>
        </div>
        <div>
          <dt>Target audience</dt>
          <dd>{proj ? `Project · ${proj.name}` : 'Company-wide'}</dd>
        </div>
        <div>
          <dt>Attachment</dt>
          <dd>{a.attachment || 'None'}</dd>
        </div>
      </dl>
      <p style={{ whiteSpace: 'pre-line', lineHeight: 1.6, margin: 0 }}>{a.body}</p>
    </>,
    <>
      {!read && (
        <button
          type="button"
          className="btn gh"
          onClick={() => {
            markAnnouncementRead({ id: a.id });
            closeModal();
          }}
        >
          <Icon name="check" />
          Mark as read
        </button>
      )}
      {canRemove && (
        <button type="button" className="btn bad" onClick={() => removeAnnouncement({ id: a.id })}>
          Remove
        </button>
      )}
      <button type="button" className="btn" onClick={closeModal}>
        Close
      </button>
    </>,
    { drawer: true },
  );
}

function AnnouncementFormBody({ user, ps }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState(user.role === 'pm' ? 'Project' : 'Company-Wide');
  const [priority, setPriority] = useState('info');
  const [preview, setPreview] = useState(false);

  return (
    <Form onSubmit={submitAnnouncement} id="fann">
      <label className="fld">
        <span>Title</span>
        <input
          type="text"
          name="title"
          required
          maxLength="120"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="fld">
        <span>Message</span>
        <textarea
          name="body"
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </label>
      <div className="fr">
        <label className="fld">
          <span>Category</span>
          <Select
            name="category"
            options={[
              'Company-Wide',
              'Department',
              'Project',
              'HR',
              'Administrative',
              'Company Event',
              'Holiday Notification',
              'Policy Update',
            ]}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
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
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          />
        </label>
      </div>
      <label className="fld">
        <span>Target audience</span>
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
        <span>
          Attachment <small>(optional)</small>
        </span>
        <input type="file" name="att" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" />
      </label>
      {user.role !== 'pm' ? (
        <label className="chk">
          <input type="checkbox" name="pinned" /> Pin to the top
        </label>
      ) : null}

      <div style={{ marginBottom: 10 }}>
        <button
          type="button"
          className="btn sm gh"
          onClick={() => setPreview((v) => !v)}
        >
          <Icon name="eye" size={15} />
          {preview ? 'Hide preview' : 'Preview announcement'}
        </button>
      </div>
      {preview && (
        <div className="card" style={{ marginBottom: 12, background: 'var(--bg-fafbff)' }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
            <Badge status={priority === 'high' ? 'bad' : 'info'} text={category} />
            {priority === 'high' && <Badge status="bad" text="High" />}
          </div>
          <b>{title || 'Announcement title'}</b>
          <p className="muted" style={{ margin: '6px 0 0', whiteSpace: 'pre-line' }}>
            {body || 'Announcement body preview…'}
          </p>
        </div>
      )}
      <FormError />
    </Form>
  );
}

export function openNewAnnouncement() {
  const user = currentUser();
  const ps = user.role === 'pm' ? pmProjects(user) : [];
  openModal(
    'New announcement',
    <AnnouncementFormBody user={user} ps={ps} />,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="fann">
        Publish
      </button>
    </>,
    { wide: true },
  );
}

export function submitAnnouncement(f, fail) {
  const user = currentUser();
  const title = f.title.value.trim();
  const body = f.body.value.trim();
  const sc = f.scope.value;
  if (title.length < 3 || body.length < 3) return fail('Add a title and a message.');
  const proj = sc.startsWith('p:') ? sc.slice(2) : null;
  if (user.role === 'pm' && !pmProjects(user).some((p) => p.id === proj)) {
    return fail('Choose one of your projects.');
  }
  const file = f.att && f.att.files && f.att.files[0];
  commit(() => {
    const a = {
      id: createId(),
      title,
      body,
      category: f.category ? f.category.value : proj ? 'Project' : 'Company-Wide',
      attachment: file ? file.name : '',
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
