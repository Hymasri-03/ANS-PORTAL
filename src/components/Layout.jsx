import { openEmployee } from '../actions/employees.jsx';
import {
  closeNav,
  goTo,
  goToPage,
  markAllNotificationsRead,
  openNotification,
  switchPortal,
  toggleNav,
  togglePopup,
  toggleRequestsGroup,
} from '../actions/navigation.js';
import { openResetData, signOut } from '../actions/session.jsx';
import { Avatar, Person } from './Avatar.jsx';
import { Clock } from './Clock.jsx';
import { Icon } from './Icon.jsx';
import { ROLES } from '../data/constants.js';
import { allowed, menuFor, navCount, pageTitle, portalIndex } from '../data/navigation.js';
import { formatDateTime, formatDay, today } from '../lib/utils.js';
import { can, counts, getPref } from '../store/engine.js';
import { db, ui } from '../store/state.js';

import { useState } from 'react';
import logo from '../assets/logo-light.png';

const REQUEST_PAGES = ['apply-leave', 'apply-permission', 'apply-wfh', 'history'];

const NAV_GROUPS = {
  dashboard: 'Overview',
  hr: 'Overview',
  admin: 'Overview',
  ops: 'Overview',
  exec: 'Overview',
  'pm-projects': 'Projects',
  'org-attendance': 'Attendance',
  attendance: 'Time & Leave',
  'q-leave': 'Requests & Leave',
  'q-admin': 'Approvals & Actions',
  approvals: 'Approvals & Operations',
  'pm-tasks': 'Execution',
  'my-projects': 'Work & Pay',
  payroll: 'Payroll & Governance',
  announcements: 'Company & Governance',
};

export function Layout({ user, page, children }) {
  const totals = counts(user);
  return (
    <div className={`shell${ui.nav ? ' navopen' : ''}${getPref('slim') ? ' slim' : ''}`}>
      <a className="skip-link" href="#view">
        Skip to main content
      </a>
      <Sidebar user={user} page={page} totals={totals} />
      <div className="scrim" onClick={closeNav} />
      <div className="main">
        <Topbar user={user} page={page} totals={totals} />
        <main className="view" id="view" tabIndex={-1} key={page}>
          {children}
        </main>
        <footer className="pfoot">
          <a href="mailto:ansoceanverse@gmail.com">
            <Icon name="mega" size={16} />
            ansoceanverse@gmail.com
          </a>
          <a href="mailto:hransoceanverse@gmail.com">
            <Icon name="users" size={16} />
            HR: hransoceanverse@gmail.com
          </a>
          <span>Miyapur, Hyderabad 500049</span>
          <span>ANS Oceanverse Technologies Pvt. Ltd.</span>
        </footer>
      </div>
    </div>
  );
}

function PortalTabs({ user, page, totals }) {
  const portals = menuFor(user);
  if (portals.length < 2) return null;
  const active = portalIndex(user, page);
  return (
    <div className="pt" role="tablist" aria-label="Portals">
      {portals.map(([name, items], index) => {
        const waiting =
          index === active
            ? 0
            : items.reduce(
                (sum, [id]) => sum + (id === 'announcements' ? 0 : navCount(user, id, totals)),
                0,
              );
        return (
          <button
            key={name}
            role="tab"
            aria-selected={index === active}
            className={index === active ? 'on' : ''}
            onClick={() => switchPortal({ i: index })}
          >
            {name}
            {waiting > 0 && <em>{waiting}</em>}
          </button>
        );
      })}
    </div>
  );
}

function NavItem({ item: [id, label, icon], user, page, totals }) {
  const count = navCount(user, id, totals);
  return (
    <a
      className={`ni${id === page ? ' on' : ''}`}
      href={'#' + id}
      title={label}
      aria-current={id === page ? 'page' : undefined}
    >
      <Icon name={icon} size={20} />
      <span>{label}</span>
      {count > 0 && <span className="ct">{count}</span>}
    </a>
  );
}

function Sidebar({ user, page, totals }) {
  const portals = menuFor(user);
  const activePortal = portalIndex(user, page);
  const [portalName, items] = portals[activePortal];
  const groupOpen = !ui.lrClosed || REQUEST_PAGES.includes(page);
  const nav = { user, page, totals };
  let lastGroup = '';
  return (
    <aside className="side" id="side">
      <a className="brand" href={'#' + allowed(user)[0]} aria-label="ANS Oceanverse Technologies">
        <img src={logo} alt="ANS Oceanverse Technologies" />
      </a>
      <div className="me">
        <Avatar employee={user} size={38} />
        <div>
          <b>{user.name}</b>
          <small>
            {user.code} · {ROLES[user.role]}
          </small>
        </div>
      </div>
      <div className="portal-pill" aria-label="Active portal">
        <span>{portalName}</span>
      </div>
      <PortalTabs {...nav} />
      <nav aria-label="Portal">
        {items.map((item) => {
          if (REQUEST_PAGES.includes(item[0]) && item[0] !== REQUEST_PAGES[0]) return null;
          const groupLabel = NAV_GROUPS[item[0]];
          const showGroup = groupLabel && groupLabel !== lastGroup;
          if (groupLabel) lastGroup = groupLabel;
          return (
            <div key={item[0]}>
              {showGroup && <div className="ng">{groupLabel}</div>}
              {item[0] === REQUEST_PAGES[0] ? (
                <div>
                  <button
                    className="ngb"
                    onClick={toggleRequestsGroup}
                    aria-expanded={groupOpen}
                    title="Leave & Requests"
                  >
                    <Icon name="cal" size={20} />
                    <span>Leave &amp; Requests</span>
                    <span className="cv">
                      <Icon name="right" size={14} />
                    </span>
                  </button>
                  {groupOpen && (
                    <div className="sub">
                      {items
                        .filter((x) => REQUEST_PAGES.includes(x[0]))
                        .map((x) => (
                          <NavItem key={x[0]} item={x} {...nav} />
                        ))}
                    </div>
                  )}
                </div>
              ) : (
                <NavItem item={item} {...nav} />
              )}
            </div>
          );
        })}
        <div className="ng">Session</div>
        <a
          className="ni"
          href="#"
          title="Sign out"
          onClick={(event) => {
            event.preventDefault();
            signOut();
          }}
        >
          <Icon name="out" size={20} />
          <span>Sign out</span>
        </a>
      </nav>
      <div className="sfoot" aria-hidden="true">
        Together Towards
        <br />a Better Tomorrow
        <small>ANS Portal v2.0</small>
      </div>
    </aside>
  );
}

function Topbar({ user, page, totals }) {
  const portals = menuFor(user);
  const [portalName, items] = portals[portalIndex(user, page)];
  const [homeId, homeLabel] = items[0];
  const isNested = page !== homeId;
  const slim = getPref('slim');
  return (
    <header className="top">
      <button
        className="mn"
        onClick={toggleNav}
        aria-label={slim ? 'Expand sidebar' : 'Collapse sidebar'}
        title={slim ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <Icon name="menu" size={20} />
      </button>
      {isNested && (
        <a className="back-btn" href={`#${homeId}`} title={`Back to ${homeLabel}`}>
          <Icon name="left" size={16} />
          <span>{homeLabel}</span>
        </a>
      )}
      <div className="top-title">
        <span className="crumb">
          {portalName}
          {REQUEST_PAGES.includes(page) ? ' / Leave & Requests' : ''}
        </span>
        <h1>{pageTitle(user, page)}</h1>
      </div>
      <PortalTabs user={user} page={page} totals={totals} />
      <GlobalSearch user={user} />
      <span className="demo-chip" title="This preview uses sample data">
        Sample data
      </span>
      <div className="clock">
        <b>
          <Clock />
        </b>
        <small>{formatDay(today())}</small>
      </div>
      <button
        className="ib"
        data-popup-toggle
        onClick={() => togglePopup({ p: 'notif' })}
        aria-label="Notifications"
        title="Notifications"
      >
        <Icon name="bell" size={20} />
        {totals.notif > 0 && <span className="dot">{totals.notif}</span>}
      </button>
      <button
        className="ib"
        data-popup-toggle
        onClick={() => togglePopup({ p: 'me' })}
        aria-label="Account menu"
        title="Account menu"
        style={{ width: 'auto', padding: '0 4px', borderRadius: 999 }}
      >
        <Avatar employee={user} size={32} />
      </button>
      {ui.pop === 'notif' && <NotificationsPopup user={user} />}
      {ui.pop === 'me' && <AccountPopup user={user} />}
    </header>
  );
}

function NotificationsPopup({ user }) {
  const list = db.notifications
    .filter((n) => n.to === user.id)
    .reverse()
    .slice(0, 30);
  return (
    <div className="pop" role="dialog" aria-label="Notifications">
      <header>
        <h3>Notifications</h3>
        {list.some((n) => !n.read) && (
          <button className="lnk" onClick={markAllNotificationsRead}>
            Mark all read
          </button>
        )}
      </header>
      <div className="nl">
        {list.map((n) => (
          <button
            key={n.id}
            className={n.read ? '' : 'un'}
            onClick={() => openNotification({ id: n.id })}
          >
            {n.text}
            <small>{formatDateTime(n.at)}</small>
          </button>
        ))}
        {!list.length && (
          <p className="muted" style={{ padding: 16, margin: 0 }}>
            You’re all caught up.
          </p>
        )}
      </div>
    </div>
  );
}

function AccountPopup({ user }) {
  return (
    <div className="pop" role="menu" style={{ width: 260 }}>
      <div style={{ padding: 14, borderBottom: '1px solid var(--line)' }} className="who">
        <Avatar employee={user} size={40} />
        <span>
          <b>{user.name}</b>
          <small>{ROLES[user.role]}</small>
        </span>
      </div>
      <div className="pm">
        <button onClick={() => goTo({ to: 'profile' })}>
          <Icon name="user" />
          My profile
        </button>
        <button onClick={() => goTo({ to: 'settings' })}>
          <Icon name="cog" />
          Settings
        </button>
        <button onClick={() => goTo({ to: 'support' })}>
          <Icon name="bell" />
          Help &amp; support
        </button>
        <button onClick={signOut}>
          <Icon name="door" />
          Switch role / sign out
        </button>
        <button onClick={openResetData}>
          <Icon name="hist" />
          Reset sample data
        </button>
      </div>
    </div>
  );
}

function GlobalSearch({ user }) {
  const [query, setQuery] = useState('');
  const text = query.trim().toLowerCase();
  const canFindPeople = can('directory', user);

  let pages = [];
  let people = [];
  if (text) {
    const menu = new Map(
      menuFor(user).flatMap(([, items]) => items.map((item) => [item[0], item])),
    );
    pages = [...menu.values()].filter((item) => item[1].toLowerCase().includes(text)).slice(0, 6);
    if (canFindPeople) {
      people = db.employees
        .filter((e) => `${e.name} ${e.code} ${e.desig}`.toLowerCase().includes(text))
        .slice(0, 6);
    }
  }

  return (
    <div className="gs">
      <Icon name="search" size={16} />
      <input
        type="search"
        placeholder={`Search pages${canFindPeople ? ' and people' : ''}`}
        aria-label="Search the portal"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {text && (
        <div className="gsr">
          {pages.map(([id, label, icon]) => (
            <button
              key={id}
              style={{ gap: 10, alignItems: 'center', minHeight: 40 }}
              onClick={() => {
                setQuery('');
                goToPage({ to: id });
              }}
            >
              <Icon name={icon} />
              {label}
            </button>
          ))}
          {people.map((e) => (
            <button
              key={e.id}
              onClick={() => {
                setQuery('');
                openEmployee(e.id);
              }}
            >
              <Person employee={e} />
            </button>
          ))}
          {!pages.length && !people.length && (
            <p className="muted" style={{ margin: 8 }}>
              No match.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
