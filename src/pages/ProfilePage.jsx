import { togglePopup } from '../actions/navigation.js';
import { openEditProfile } from '../actions/profile.jsx';
import { Avatar } from '../components/Avatar.jsx';
import { Icon } from '../components/Icon.jsx';
import { Badge, Card, GoLink } from '../components/ui.jsx';
import { ROLES, STATUS } from '../data/constants.js';
import { allowed } from '../data/navigation.js';
import { formatDate, formatTime, today } from '../lib/utils.js';
import { counts, dayInfo, employeeById, leaveBalance, statusKey } from '../store/engine.js';
import { db } from '../store/state.js';

export function ProfilePage({ user }) {
  const m = employeeById(user.mgr),
    T = today(),
    i = dayInfo(user, T, T),
    lb = db.policy.leaveTypes
      .filter((l) => l.days != null)
      .reduce((s, l) => s + leaveBalance(user.id, l.code), 0),
    pn = [...db.requests, ...db.corrections].filter(
      (r) => r.empId === user.id && r.status === 'pending',
    ).length,
    nn = counts(user).notif,
    al = allowed(user);
  return (
    <>
      <div className="pban">
        <svg
          viewBox="0 0 600 140"
          preserveAspectRatio="none"
          fill="none"
          stroke="#4fa0ff"
          aria-hidden="true"
        >
          {Array.from({ length: 12 }, (_, k) => (
            <path
              key={k}
              d={`M0 ${120 - k * 3}C150 ${120 - k * 12} 220 ${-20 + k * 9} 360 ${60 + k * 4}S520 ${20 + k * 5} 600 ${40 + k * 6}`}
              opacity={(0.9 - k * 0.06).toFixed(2)}
            />
          ))}
        </svg>
        <h2>My Profile</h2>
        <p>Your employee details at a glance</p>
      </div>
      <div className="grid">
        <div className="c4">
          <Card>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '8px',
                padding: '12px 0',
              }}
            >
              <Avatar employee={user} size={132} />
              <h3 style={{ margin: '8px 0 0', fontSize: '22px' }}>{user.name}</h3>
              <span className="muted">{user.desig}</span>
              <Badge
                status={user.status}
                text={user.status === 'Active' ? 'Active employee' : user.status}
              />
              <button onClick={openEditProfile} className="btn gh" style={{ marginTop: '8px' }}>
                <Icon name="edit" />
                Edit profile
              </button>
            </div>
          </Card>
        </div>
        <div className="c8">
          <Card
            title={
              <>
                <Icon name="user" />
                Employee details
              </>
            }
          >
            <dl className="dl2">
              {[
                ['user', 'Employee ID', user.code],
                ['proj', 'Designation', user.desig],
                ['users', 'Working team', user.dept],
                ['shield', 'Portal role', ROLES[user.role]],
                ['user', 'Reporting manager', m ? `${m.name} (${m.desig})` : '—'],
                ['bell', 'Contact number', user.phone || '—'],
                ['mega', 'Email address', user.email],
                ['cal', 'Date of joining', formatDate(user.join)],
                ['home', 'Work location', `${user.loc} · ${user.type}`],
                ['alert', 'Emergency contact', user.emergency || 'Not added'],
              ].map(([k, l, v]) => (
                <div key={l}>
                  <Icon name={k} size={18} />
                  <dt>{l}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="muted" style={{ fontSize: '13px', margin: '10px 0 0' }}>
              HR maintains your ID, designation, team and joining date. You can edit your photo,
              phone and emergency contact.
            </p>
          </Card>
        </div>
      </div>
      <div className="tl6" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))' }}>
        <div className="tl1 t1">
          <span className="hd">
            <Icon name="cal" />
            Attendance today
          </span>
          <b>{(STATUS[statusKey(i)] || ['—'])[0]}</b>
          <small>
            {i.in != null
              ? `${formatTime(i.in)} – ${i.out != null ? formatTime(i.out) : 'now'}`
              : 'No check-in yet'}
          </small>
        </div>
        <div className="tl1 t2">
          <span className="hd">
            <Icon name="leave" />
            Leave balance
          </span>
          <b>{lb} days</b>
          <small>Available this year</small>
        </div>
        <div className="tl1 t3">
          <span className="hd">
            <Icon name="hist" />
            Pending requests
          </span>
          <b>{pn}</b>
          <small>
            {al.includes('history') ? (
              <GoLink to="history">View details</GoLink>
            ) : (
              'Awaiting a decision'
            )}
          </small>
        </div>
        <div className="tl1 t4">
          <span className="hd">
            <Icon name="bell" />
            Unread notifications
          </span>
          <b>{nn}</b>
          <small>
            <button onClick={() => togglePopup({ p: 'notif' })} className="go">
              View all <Icon name="arrow" size={14} />
            </button>
          </small>
        </div>
      </div>
    </>
  );
}
