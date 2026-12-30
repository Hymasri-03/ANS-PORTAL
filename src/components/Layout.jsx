import { openEmployee } from '../actions/employees.jsx';
import {
  clearNotification,
  closeNav,
  goTo,
  goToPage,
  markAllNotificationsRead,
  openNotification,
  switchPortal,
  toggleNav,
  toggleNotificationRead,
  togglePopup,
  toggleRequestsGroup,
} from '../actions/navigation.js';
import { openResetData, signOut } from '../actions/session.jsx';
import { Avatar, Person } from './Avatar.jsx';
import { Clock } from './Clock.jsx';
import { Icon } from './Icon.jsx';
import { Badge, Select } from './ui.jsx';
import { ROLES } from '../data/constants.js';
import { allowed, navCount, pageMeta, pageTitle, portalGroupsFor } from '../data/navigation.js';
import { formatDateTime, formatDay, today } from '../lib/utils.js';
import { can, counts, getPref } from '../store/engine.js';
import { closeModal, openModal } from '../store/overlay.js';
import { db, ui, useAppState } from '../store/state.js';

import { useCallback, useEffect, useRef, useState } from 'react';
import logo from '../assets/logo-light.png';

function useDesktopMedia() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 980 : true,
  );
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 981px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return isDesktop;
}

export function Layout({ user, page, children }) {
  const totals = counts(user);
  const portals = portalGroupsFor(user);
  const meta = pageMeta(user, page);
  const isDesktop = useDesktopMedia();
  const isSlim = isDesktop && !!getPref('slim');
  const isNavOpen = ui.nav;
  const [tip, setTip] = useState(null);

  const showTip = useCallback(
    (event, label, count = 0) => {
      if (!isSlim || isNavOpen) return;
      const rect = event.currentTarget.getBoundingClientRect();
      setTip({
        label,
        count,
        top: rect.top + rect.height / 2,
        left: rect.right + 10,
      });
    },
    [isSlim, isNavOpen],
  );

  const hideTip = useCallback(() => setTip(null), []);

  useEffect(() => {
    setTip(null);
  }, [isSlim, page, isNavOpen]);

  return (
    <div className={`shell${ui.nav ? ' navopen' : ''}${isSlim ? ' slim' : ''}`}>
      <a className="skip-link" href="#view">
        Skip to main content
      </a>
      <Sidebar
        user={user}
        page={page}
        totals={totals}
        portals={portals}
        meta={meta}
        isSlim={isSlim}
        showTip={showTip}
        hideTip={hideTip}
      />
      <div className="scrim" onClick={closeNav} aria-hidden="true" />
      <div className="main">
        <Topbar
          user={user}
          page={page}
          totals={totals}
          portals={portals}
          meta={meta}
          isDesktop={isDesktop}
          isSlim={isSlim}
        />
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
      {isSlim && !ui.nav && tip && (
        <div
          className="nav-tip"
          role="tooltip"
          style={{ top: `${tip.top}px`, left: `${tip.left}px` }}
        >
          <span>{tip.label}</span>
          {tip.count > 0 && <em>{tip.count}</em>}
        </div>
      )}
    </div>
  );
}

function pendingForPortal(user, portal, totals) {
  let sum = 0;
  for (const group of portal.groups) {
    for (const entry of group.items) {
      const items = Array.isArray(entry) ? [entry] : entry.items;
      for (const [id] of items) {
        if (id !== 'announcements') sum += navCount(user, id, totals);
      }
    }
  }
  return sum;
}

function PortalTabs({ user, portals, activeIndex, totals, variant = 'top', isSlim, showTip, hideTip }) {
  if (portals.length < 2) return null;

  if (variant === 'side' && isSlim) {
    return (
      <div className="pt-mini" role="tablist" aria-label="Switch portal">
        {portals.map((portal, index) => {
          const isActive = index === activeIndex;
          const waiting = isActive ? 0 : pendingForPortal(user, portal, totals);
          const tipLabel = `${portal.name} (${portal.badge})${isActive ? ' · Active' : ''}`;
          return (
            <button
              key={portal.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={tipLabel}
              className={`pt-mini-btn${isActive ? ' on' : ''}`}
              onClick={() => {
                hideTip();
                switchPortal({ i: index });
              }}
              onMouseEnter={(e) => showTip(e, tipLabel, waiting)}
              onMouseLeave={hideTip}
              onFocus={(e) => showTip(e, tipLabel, waiting)}
              onBlur={hideTip}
            >
              <Icon name={portal.icon} size={18} />
              {waiting > 0 && <span className="ct">{waiting}</span>}
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === 'side') {
    return (
      <div className="pt-side" role="tablist" aria-label="Switch portal">
        {portals.map((portal, index) => {
          const isActive = index === activeIndex;
          const waiting = isActive ? 0 : pendingForPortal(user, portal, totals);
          return (
            <button
              key={portal.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={isActive ? 'on' : ''}
              onClick={() => switchPortal({ i: index })}
            >
              <Icon name={portal.icon} size={16} />
              <span className="pt-text">
                <b>{portal.name}</b>
                <small>{portal.badge}</small>
              </span>
              {waiting > 0 && <em>{waiting}</em>}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="pt" role="tablist" aria-label="Portals">
      {portals.map((portal, index) => {
        const isActive = index === activeIndex;
        const waiting = isActive ? 0 : pendingForPortal(user, portal, totals);
        return (
          <button
            key={portal.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={isActive ? 'on' : ''}
            onClick={() => switchPortal({ i: index })}
          >
            <Icon name={portal.icon} size={15} />
            <span>{portal.name}</span>
            {waiting > 0 && <em>{waiting}</em>}
          </button>
        );
      })}
    </div>
  );
}

function NavItem({ item: [id, label, icon], user, page, totals, isSlim, showTip, hideTip }) {
  const count = navCount(user, id, totals);
  const isActive = id === page;
  return (
    <a
      className={`ni${isActive ? ' on' : ''}`}
      href={'#' + id}
      title={isSlim ? undefined : label}
      aria-label={label}
      aria-current={isActive ? 'page' : undefined}
      onClick={() => {
        hideTip();
        if (ui.nav) closeNav();
      }}
      onMouseEnter={(e) => showTip(e, label, count)}
      onMouseLeave={hideTip}
      onFocus={(e) => showTip(e, label, count)}
      onBlur={hideTip}
    >
      <Icon name={icon} size={20} />
      <span className="ni-label">{label}</span>
      {count > 0 && <span className="ct">{count}</span>}
    </a>
  );
}

function Sidebar({ user, page, totals, portals, meta, isSlim, showTip, hideTip }) {
  const portal = meta.portal;
  const activePortal = meta.portalIndex;
  const navRef = useRef(null);

  useEffect(() => {
    const activeEl = navRef.current?.querySelector('.ni.on');
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [page, portal.id]);

  return (
    <aside className="side" id="side" aria-label="Primary navigation">
      <div className="side-top">
        <div className="side-brand-row">
          <a
            className="brand"
            href={'#' + allowed(user)[0]}
            aria-label="ANS Oceanverse Technologies"
            onClick={() => {
              hideTip();
              if (ui.nav) closeNav();
            }}
            onMouseEnter={(e) => showTip(e, 'ANS Oceanverse Portal')}
            onMouseLeave={hideTip}
            onFocus={(e) => showTip(e, 'ANS Oceanverse Portal')}
            onBlur={hideTip}
          >
            <img src={logo} alt="ANS Oceanverse Technologies" />
          </a>
          <button
            type="button"
            className="side-close"
            onClick={closeNav}
            aria-label="Close navigation menu"
            title="Close menu"
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <div
          className="me"
          tabIndex={isSlim ? 0 : undefined}
          onMouseEnter={(e) => showTip(e, `${user.name} · ${ROLES[user.role]}`)}
          onMouseLeave={hideTip}
          onFocus={(e) => showTip(e, `${user.name} · ${ROLES[user.role]}`)}
          onBlur={hideTip}
        >
          <Avatar employee={user} size={38} />
          <div>
            <b>{user.name}</b>
            <small>
              {user.code} · {ROLES[user.role]}
            </small>
          </div>
        </div>

        {portals.length >= 2 ? (
          <PortalTabs
            user={user}
            portals={portals}
            activeIndex={activePortal}
            totals={totals}
            variant="side"
            isSlim={isSlim}
            showTip={showTip}
            hideTip={hideTip}
          />
        ) : (
          <div className="portal-pill" aria-label="Active portal">
            <Icon name={portal.icon} size={15} />
            <span>{portal.name}</span>
            <small>{portal.badge}</small>
          </div>
        )}
      </div>

      <nav className="side-nav" ref={navRef} aria-label={portal.name} onScroll={hideTip}>
        <div className="nav-portal-inner" key={portal.id}>
          {portal.groups.map((group) => (
            <div key={group.id} className="nav-group">
              <div className="ng">{group.label}</div>
              {group.items.map((entry) => {
                if (Array.isArray(entry)) {
                  return (
                    <NavItem
                      key={entry[0]}
                      item={entry}
                      user={user}
                      page={page}
                      totals={totals}
                      isSlim={isSlim}
                      showTip={showTip}
                      hideTip={hideTip}
                    />
                  );
                }

                const hasActiveChild = entry.items.some(([id]) => id === page);
                const groupOpen = !ui.lrClosed || hasActiveChild;
                return (
                  <div key={entry.id}>
                    <button
                      type="button"
                      className={`ngb${hasActiveChild ? ' has-active' : ''}`}
                      onClick={() => {
                        hideTip();
                        toggleRequestsGroup();
                      }}
                      aria-expanded={groupOpen}
                      aria-label={entry.label}
                      title={isSlim ? undefined : entry.label}
                      onMouseEnter={(e) => showTip(e, entry.label)}
                      onMouseLeave={hideTip}
                      onFocus={(e) => showTip(e, entry.label)}
                      onBlur={hideTip}
                    >
                      <Icon name={entry.icon} size={20} />
                      <span className="ni-label">{entry.label}</span>
                      <span className="cv">
                        <Icon name="right" size={14} />
                      </span>
                    </button>
                    {groupOpen && (
                      <div className="sub">
                        {entry.items.map((child) => (
                          <NavItem
                            key={child[0]}
                            item={child}
                            user={user}
                            page={page}
                            totals={totals}
                            isSlim={isSlim}
                            showTip={showTip}
                            hideTip={hideTip}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}

          <div className="nav-group">
            <div className="ng">Session</div>
            <a
              className="ni"
              href="#"
              title={isSlim ? undefined : 'Sign out'}
              aria-label="Sign out"
              onClick={(event) => {
                event.preventDefault();
                hideTip();
                signOut();
              }}
              onMouseEnter={(e) => showTip(e, 'Sign out')}
              onMouseLeave={hideTip}
              onFocus={(e) => showTip(e, 'Sign out')}
              onBlur={hideTip}
            >
              <Icon name="out" size={20} />
              <span className="ni-label">Sign out</span>
            </a>
          </div>
        </div>
      </nav>

      <div className="sfoot" aria-hidden="true">
        Together Towards
        <br />a Better Tomorrow
        <small>ANS Portal v2.0</small>
      </div>
    </aside>
  );
}

function Topbar({ user, page, totals, portals, meta, isDesktop, isSlim }) {
  const isNested = page !== meta.homeId;
  const toggleLabel = isDesktop
    ? isSlim
      ? 'Expand sidebar'
      : 'Collapse sidebar'
    : 'Open navigation menu';

  return (
    <header className="top">
      <button
        type="button"
        className="mn"
        onClick={toggleNav}
        aria-label={toggleLabel}
        aria-expanded={isDesktop ? !isSlim : ui.nav}
        title={toggleLabel}
      >
        <Icon name="menu" size={20} />
      </button>
      {isNested && (
        <a className="back-btn" href={`#${meta.homeId}`} title={`Back to ${meta.homeLabel}`}>
          <Icon name="left" size={16} />
          <span>{meta.homeLabel}</span>
        </a>
      )}
      <div className="top-title">
        <div className="crumb" aria-label="Breadcrumb">
          <span className={`crumb-portal ${meta.portalKind}`}>{meta.portalName}</span>
          {meta.groupLabel && (
            <>
              <span className="crumb-sep" aria-hidden="true">
                /
              </span>
              <span>{meta.groupLabel}</span>
            </>
          )}
          {meta.subGroupLabel && (
            <>
              <span className="crumb-sep" aria-hidden="true">
                /
              </span>
              <span>{meta.subGroupLabel}</span>
            </>
          )}
        </div>
        <h1>{meta.title}</h1>
      </div>
      {isSlim && (
        <PortalTabs
          user={user}
          portals={portals}
          activeIndex={meta.portalIndex}
          totals={totals}
          variant="top"
        />
      )}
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
        type="button"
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
        type="button"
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

function notificationCategory(n) {
  const link = n.link || '';
  const text = (n.text || '').toLowerCase();
  if (['payroll', 'payslips'].includes(link) || text.includes('payroll') || text.includes('payslip')) {
    return 'Payroll & Payslips';
  }
  if (['announcements'].includes(link) || text.includes('announcement')) {
    return 'Announcements';
  }
  if (['calendar'].includes(link) || text.includes('event')) {
    return 'Upcoming Events';
  }
  if (['support', 'tickets'].includes(link) || text.includes('ticket') || text.includes('help')) {
    return 'Help Desk';
  }
  if (
    ['pm-projects', 'pm-tasks', 'team-reports', 'blockers', 'my-projects', 'work-reports'].includes(
      link,
    ) ||
    text.includes('task') ||
    text.includes('blocker') ||
    text.includes('project') ||
    text.includes('report')
  ) {
    return 'Projects & Work';
  }
  if (
    ['q-leave', 'q-permission', 'q-wfh', 'q-correction', 'q-admin', 'approvals', 'history'].includes(
      link,
    ) ||
    text.includes('leave') ||
    text.includes('permission') ||
    text.includes('wfh') ||
    text.includes('request')
  ) {
    return 'Requests & Approvals';
  }
  return 'General';
}

function NotificationCentreBody({ user }) {
  useAppState();
  const [cat, setCat] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const permitted = allowed(user);
  const all = db.notifications
    .filter((n) => n.to === user.id)
    .slice()
    .reverse();

  const categories = [...new Set(all.map(notificationCategory))];
  const filtered = all.filter((n) => {
    if (unreadOnly && n.read) return false;
    if (cat && notificationCategory(n) !== cat) return false;
    return true;
  });

  return (
    <>
      <div className="tt" style={{ justifyContent: 'space-between' }}>
        <div className="btn-row">
          <Select
            name="ncCat"
            options={[['', 'All categories'], ...categories]}
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            aria-label="Notification category"
          />
          <button
            type="button"
            className={`btn sm ${unreadOnly ? '' : 'gh'}`}
            onClick={() => setUnreadOnly((v) => !v)}
          >
            Unread only ({all.filter((n) => !n.read).length})
          </button>
        </div>
        {all.some((n) => !n.read) && (
          <button type="button" className="btn sm gh" onClick={markAllNotificationsRead}>
            <Icon name="check" size={15} />
            Mark all read
          </button>
        )}
      </div>

      {filtered.length ? (
        <div className="list">
          {filtered.map((n) => {
            const category = notificationCategory(n);
            const hasLink = n.link && permitted.includes(n.link);
            const modLabel = hasLink ? pageTitle(user, n.link) : null;
            return (
              <div
                key={n.id}
                className="li"
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  marginBottom: '6px',
                  background: n.read ? 'transparent' : 'var(--bg-f2f6ff)',
                }}
              >
                <div className="grow">
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                    <Badge status={n.read ? 'todo' : 'info'} text={n.read ? 'Read' : 'Unread'} />
                    <Badge status="cancelled" text={category} />
                    {modLabel && <small className="muted">Module: {modLabel}</small>}
                  </div>
                  <b style={{ display: 'block', marginBottom: 2 }}>{n.text}</b>
                  <small className="muted">{formatDateTime(n.at)}</small>
                </div>
                <div className="ra">
                  {hasLink && (
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() => {
                        closeModal();
                        openNotification({ id: n.id });
                      }}
                    >
                      Open
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn sm gh"
                    onClick={() => toggleNotificationRead({ id: n.id })}
                  >
                    {n.read ? 'Mark unread' : 'Mark read'}
                  </button>
                  <button
                    type="button"
                    className="btn sm bad"
                    onClick={() => clearNotification({ id: n.id })}
                  >
                    Clear
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-s">
          {unreadOnly || cat ? 'No notifications match the selected filter.' : 'You’re all caught up.'}
        </div>
      )}
    </>
  );
}

function openNotificationCentre(user) {
  ui.pop = null;
  openModal(
    'Notification Centre',
    <NotificationCentreBody user={user} />,
    <button type="button" className="btn" onClick={closeModal}>
      Done
    </button>,
    { drawer: true, wide: true },
  );
}

function NotificationsPopup({ user }) {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const permitted = allowed(user);
  const all = db.notifications
    .filter((n) => n.to === user.id)
    .slice()
    .reverse();
  const list = (unreadOnly ? all.filter((n) => !n.read) : all).slice(0, 20);

  return (
    <div className="pop" role="dialog" aria-label="Notifications">
      <header>
        <h3>Notifications ({all.filter((n) => !n.read).length})</h3>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {all.some((n) => !n.read) && (
            <button type="button" className="lnk" onClick={markAllNotificationsRead}>
              Mark all read
            </button>
          )}
          <button
            type="button"
            className="lnk"
            onClick={() => openNotificationCentre(user)}
          >
            View all
          </button>
        </div>
      </header>
      <div
        style={{
          display: 'flex',
          gap: 6,
          padding: '8px 12px',
          borderBottom: '1px solid var(--line)',
          background: 'var(--bg-fafbff)',
        }}
      >
        <button
          type="button"
          className={`btn sm ${!unreadOnly ? '' : 'gh'}`}
          onClick={() => setUnreadOnly(false)}
        >
          All ({all.length})
        </button>
        <button
          type="button"
          className={`btn sm ${unreadOnly ? '' : 'gh'}`}
          onClick={() => setUnreadOnly(true)}
        >
          Unread ({all.filter((n) => !n.read).length})
        </button>
      </div>
      <div className="nl">
        {list.map((n) => {
          const cat = notificationCategory(n);
          const modLabel = n.link && permitted.includes(n.link) ? pageTitle(user, n.link) : null;
          return (
            <button
              type="button"
              key={n.id}
              className={n.read ? '' : 'un'}
              onClick={() => openNotification({ id: n.id })}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 3 }}>
                <small style={{ margin: 0, fontWeight: 600, color: 'var(--bluet)' }}>{cat}</small>
                {modLabel && <small style={{ margin: 0 }}>{modLabel}</small>}
              </div>
              {n.text}
              <small>{formatDateTime(n.at)}</small>
            </button>
          );
        })}
        {!list.length && (
          <p className="muted" style={{ padding: 16, margin: 0 }}>
            {unreadOnly ? 'No unread notifications.' : 'You’re all caught up.'}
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
        <button type="button" onClick={() => goTo({ to: 'profile' })}>
          <Icon name="user" />
          My profile
        </button>
        <button type="button" onClick={() => goTo({ to: 'settings' })}>
          <Icon name="cog" />
          Settings
        </button>
        <button type="button" onClick={() => goTo({ to: 'support' })}>
          <Icon name="bell" />
          Help &amp; support
        </button>
        <button type="button" onClick={signOut}>
          <Icon name="door" />
          Switch role / sign out
        </button>
        <button type="button" onClick={openResetData}>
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
    const portals = portalGroupsFor(user);
    const matches = [];
    for (const portal of portals) {
      for (const group of portal.groups) {
        for (const entry of group.items) {
          const items = Array.isArray(entry) ? [entry] : entry.items;
          for (const [id, label, icon] of items) {
            if (label.toLowerCase().includes(text) || portal.name.toLowerCase().includes(text)) {
              matches.push([id, label, icon, portal.name]);
            }
          }
        }
      }
    }
    pages = matches.slice(0, 6);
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
          {pages.map(([id, label, icon, portalName]) => (
            <button
              type="button"
              key={id}
              style={{ gap: 10, alignItems: 'center', minHeight: 40 }}
              onClick={() => {
                setQuery('');
                goToPage({ to: id });
              }}
            >
              <Icon name={icon} />
              <span style={{ flex: 1, minWidth: 0 }}>{label}</span>
              <small className="muted" style={{ fontSize: 11.5 }}>
                {portalName}
              </small>
            </button>
          ))}
          {people.map((e) => (
            <button
              type="button"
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
