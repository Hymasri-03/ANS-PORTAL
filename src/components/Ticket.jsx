import { Badge } from './ui.jsx';
import { formatDateTime } from '../lib/utils.js';
import { nameOf } from '../store/engine.js';

export function Ticket({ ticket: t, action }) {
  return (
    <div className="ann">
      <h4>
        <Badge
          status={t.status === 'open' ? 'pending' : 'approved'}
          text={t.status === 'open' ? 'Open' : 'Answered'}
        />
        {t.subject}
      </h4>
      <small>
        {nameOf(t.empId)} · {t.cat} · {formatDateTime(t.at)}
      </small>
      <p>{t.body}</p>
      {t.replies.map((r, index) => (
        <p key={index} style={{ borderLeft: '3px solid var(--blue)', paddingLeft: '12px' }}>
          <b>{nameOf(r.by)}:</b> {r.text}
          <br />
          <small>{formatDateTime(r.at)}</small>
        </p>
      ))}
      {action}
    </div>
  );
}
