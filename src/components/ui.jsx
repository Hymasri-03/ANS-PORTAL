import { goTo, setTab } from '../actions/navigation.js';
import { Icon } from './Icon.jsx';
import { ROLES, STATUS } from '../data/constants.js';
import { formatDateTime, formatDuration, formatTime } from '../lib/utils.js';
import { employeeById, nameOf, spans, statusKey } from '../store/engine.js';
import { reqWhenText } from '../store/labels.js';
import { setFilter } from '../store/store.js';

/* Small shared building blocks used on every page. */
import { Children } from 'react';

/* Show the fallback when a list has nothing in it. */
export const orEmpty = (items, fallback) => (Children.count(items) ? items : fallback);

export function EmptyState({ icon = 'box', title, message, action }) {
  return (
    <div className="empty-s">
      <Icon name={icon} size={24} />
      {title && <b>{title}</b>}
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ lines = 3, height = 14 }) {
  return (
    <div className="skel-g" aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }, (_, index) => (
        <span
          key={index}
          className="skel"
          style={{ height, width: index === lines - 1 ? '65%' : '100%' }}
        />
      ))}
    </div>
  );
}

export function Card({ title, side, className = '', children }) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <header className="ch">
          <h3>{title}</h3>
          {side}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="ph">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="acts">{actions}</div>}
    </div>
  );
}

/* A number tile. With "to" it becomes a button that opens that page. */
export function StatCard({ label, value, note, tone = '', icon, to }) {
  const Tag = to ? 'button' : 'div';
  return (
    <Tag className={`stat ${tone}`} onClick={to ? () => goTo({ to }) : undefined}>
      <span className="si">
        <Icon name={icon} size={24} />
      </span>
      <div>
        <b>{value}</b>
        <span>{label}</span>
        {note && <small>{note}</small>}
      </div>
    </Tag>
  );
}

export function SummaryTile({ icon, label, value, note, vars }) {
  return (
    <div className="tl1" style={vars}>
      <span className="hd">
        <Icon name={icon} />
        {label}
      </span>
      <b>{value}</b>
      <small>{note}</small>
    </div>
  );
}

export function Badge({ status, text }) {
  const [label, tone] = STATUS[status] || [status, ''];
  return <span className={`bd ${tone}`}>{text || label}</span>;
}

export function DayBadge({ day }) {
  return (
    <>
      <Badge status={statusKey(day)} />
      {day.status === 'present' && day.early && (
        <>
          {' '}
          <Badge status="late" text="Early out" />
        </>
      )}
      {day.perm && (
        <>
          {' '}
          <Badge status="pending" text="Permission" />
        </>
      )}
      {day.half && (
        <>
          {' '}
          <Badge status="leave" text="Half-day leave" />
        </>
      )}
      {day.corrected && (
        <>
          {' '}
          <Badge status="approved" text="Corrected" />
        </>
      )}
    </>
  );
}

export function ReentryNote({ day }) {
  if (!day.breaks) return null;
  const times = spans(day).map(
    ([a, b]) => `${formatTime(a)} – ${b != null ? formatTime(b) : 'now'}`,
  );
  return (
    <>
      <br />
      <small className="muted" title={times.join(', ')}>
        Checked in {day.breaks.length + 1} times · {formatDuration(day.gap)} out
      </small>
    </>
  );
}

export function Tabs({ name, items, current }) {
  return (
    <div className="tabs" role="tablist">
      {items.map(([key, label]) => (
        <button
          key={key}
          role="tab"
          aria-selected={key === current}
          className={key === current ? 'on' : ''}
          onClick={() => setTab({ k: name, v: key })}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/* options: ['A', 'B'] or [[value, label], ...] */
export function Select({ options, ...props }) {
  return (
    <select {...props}>
      {options.map((option) => {
        const [value, label] = Array.isArray(option) ? option : [option, option];
        return (
          <option key={value} value={value}>
            {label}
          </option>
        );
      })}
    </select>
  );
}

export function EmployeeSelect({ employees, value }) {
  return (
    <Select
      name="emp"
      options={employees.map((e) => [e.id, `${e.name} (${e.code})`])}
      value={value}
      onChange={(event) => setFilter('emp', event.target.value)}
    />
  );
}

export function BarList({ rows, max }) {
  const top = max || Math.max(1, ...rows.map((row) => row[1]));
  return (
    <div className="bars">
      {rows.map(([label, value, color, text], index) => (
        <div className="bar" key={index}>
          <span title={label}>{label}</span>
          <span className="tr">
            <i
              style={{
                '--w': `${Math.max(0, Math.min(100, (value / top) * 100)).toFixed(1)}%`,
                '--c': color,
              }}
            />
          </span>
          <span className="n">{text ?? value}</span>
        </div>
      ))}
    </div>
  );
}

export function Donut({ percent, color = 'var(--blue)', label = 'Attendance' }) {
  const radius = 52;
  const length = 2 * Math.PI * radius;
  return (
    <div className="dnw">
      <svg width="136" height="136" viewBox="0 0 136 136" aria-hidden="true">
        <circle
          cx="68"
          cy="68"
          r={radius}
          fill="none"
          style={{ stroke: 'var(--trk)' }}
          strokeWidth="15"
        />
        <circle
          cx="68"
          cy="68"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="15"
          strokeLinecap="round"
          strokeDasharray={`${((length * (percent || 0)) / 100).toFixed(1)} ${length.toFixed(1)}`}
        />
      </svg>
      <div>
        <b>{percent == null ? '—' : percent + '%'}</b>
        <small>{label}</small>
      </div>
    </div>
  );
}

export function GoLink({ to, children }) {
  return (
    <a className="go" href={'#' + to}>
      {children} <Icon name="arrow" size={14} />
    </a>
  );
}

export function RequestWhen({ request }) {
  const [dates, ...rest] = reqWhenText(request).split(' · ');
  return (
    <>
      {dates}
      <br />
      <small className="muted">{rest.join(' · ')}</small>
    </>
  );
}

export function Approver({ request }) {
  const { decision, routeTo } = request;
  if (!decision) {
    return (
      <small className="muted">Awaiting {routeTo.map((role) => ROLES[role]).join(' / ')}</small>
    );
  }
  return (
    <>
      {nameOf(decision.by)}
      <br />
      <small className="muted">
        {ROLES[decision.role] || ''} · {formatDateTime(decision.at)}
      </small>
    </>
  );
}

export function AnnouncementTag({ announcement }) {
  const author = employeeById(announcement.by);
  const [tone, label] =
    announcement.priority === 'high'
      ? ['high', 'High']
      : announcement.projectId
        ? ['project', 'Project']
        : author?.role === 'hr'
          ? ['hr', 'HR']
          : ['', 'Company'];
  return <span className={`tag ${tone}`}>{label}</span>;
}
