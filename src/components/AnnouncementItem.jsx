import {
  markAnnouncementRead,
  openAnnouncementDetail,
  removeAnnouncement,
} from '../actions/announcements.jsx';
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
  const audience = p ? `Project · ${p.name}` : 'Company-Wide';

  return (
    <article className={`ann${read ? '' : ' unread'}`}>
      <h4>
        <AnnouncementTag announcement={a} />
        {a.category ? <Badge status="info" text={a.category} /> : null}
        {a.pinned ? <Badge status="approved" text="Pinned" /> : null}
        {p ? <Badge status="progress" text={p.name} /> : null}
        {a.title}
      </h4>
      <small>
        {by ? `${by.name} (${ROLES[by.role]})` : ''} · {formatDateTime(a.at)} · {audience}
        {a.attachment ? ` · 📎 ${a.attachment}` : ''}
      </small>
      <p>{short && a.body.length > 180 ? a.body.slice(0, 180) + '…' : a.body}</p>
      {!short && (
        <div className="btn-row" style={{ marginTop: '10px' }}>
          <button
            type="button"
            onClick={() => openAnnouncementDetail({ id: a.id })}
            className="btn sm gh"
          >
            <Icon name="eye" size={15} />
            Read more
          </button>
          {!read && (
            <button
              type="button"
              onClick={() => markAnnouncementRead({ id: a.id })}
              className="btn sm gh"
            >
              <Icon name="check" size={15} />
              Mark as read
            </button>
          )}
          {can('announce', user) &&
            (a.by === user.id || ['ceo', 'cofounder'].includes(user.role)) && (
              <button
                type="button"
                onClick={() => removeAnnouncement({ id: a.id })}
                className="btn sm bad"
              >
                Remove
              </button>
            )}
          {['hr', 'admin', 'gm', 'ceo', 'cofounder'].includes(user.role) && (
            <small className="muted" style={{ marginLeft: '4px' }}>
              Read by {(db.reads[a.id] || []).length} of{' '}
              {db.employees.filter((e) => e.status !== 'Inactive').length}
            </small>
          )}
        </div>
      )}
    </article>
  );
}
