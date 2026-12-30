import { markAnnouncementRead, removeAnnouncement } from '../actions/announcements.jsx';
import { Icon } from './Icon.jsx';
import { AnnouncementTag, Badge } from './ui.jsx';
import { ROLES } from '../data/constants.js';
import { formatDateTime } from '../lib/utils.js';
import { can, employeeById } from '../store/engine.js';
import { db } from '../store/state.js';

export function AnnouncementItem({ user, announcement: a, short }) {
  const read = (db.reads[a.id] || []).includes(user.id);
  const p = a.projectId && db.projects.find((x) => x.id === a.projectId);
  const by = employeeById(a.by);
  return (
    <article className={`ann${read ? '' : ' unread'}`}>
      <h4>
        <AnnouncementTag announcement={a} />
        {a.pinned ? <Badge status="approved" text="Pinned" /> : null}
        {p ? <Badge status="progress" text={p.name} /> : null}
        {a.title}
      </h4>
      <small>
        {by ? by.name : ''} · {by ? ROLES[by.role] : ''} · {formatDateTime(a.at)}
      </small>
      <p>{short && a.body.length > 180 ? a.body.slice(0, 180) + '…' : a.body}</p>
      {!read && !short ? (
        <button
          onClick={() => markAnnouncementRead({ id: a.id })}
          className="btn sm gh"
          style={{ marginTop: '8px' }}
        >
          <Icon name="check" size={16} />
          Mark as read
        </button>
      ) : null}
      {!short &&
      can('announce', user) &&
      (a.by === user.id || ['ceo', 'cofounder'].includes(user.role)) ? (
        <>
          {' '}
          <button
            onClick={() => removeAnnouncement({ id: a.id })}
            className="btn sm bad"
            style={{ marginTop: '8px' }}
          >
            Remove
          </button>
        </>
      ) : null}
      {!short && ['hr', 'admin', 'gm', 'ceo', 'cofounder'].includes(user.role) ? (
        <>
          {' '}
          <small style={{ marginLeft: '8px' }}>
            Read by {(db.reads[a.id] || []).length} of{' '}
            {db.employees.filter((e) => e.status !== 'Inactive').length}
          </small>
        </>
      ) : null}
    </article>
  );
}
