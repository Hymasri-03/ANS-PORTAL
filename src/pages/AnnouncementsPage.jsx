import { markAllAnnouncementsRead, openNewAnnouncement } from '../actions/announcements.jsx';
import { AnnouncementItem } from '../components/AnnouncementItem.jsx';
import { Icon } from '../components/Icon.jsx';
import { Card, PageHeader, Select, StatCard, orEmpty } from '../components/ui.jsx';
import { can, canSeeAnnouncement, employeeById, myProjects, upcomingEvents } from '../store/engine.js';
import { db } from '../store/state.js';

import { useState } from 'react';

export function AnnouncementsPage({ user }) {
  const [catFilter, setCatFilter] = useState('');
  const [search, setSearch] = useState('');

  let all = db.announcements.filter((a) => canSeeAnnouncement(user, a));
  if (user.role === 'pm') {
    all = all.filter(
      (a) => a.scope === 'company' || myProjects(user).some((p) => p.id === a.projectId),
    );
  }
  all.sort((a, b) => b.pinned - a.pinned || b.at.localeCompare(a.at));

  const unread = all.filter((a) => !(db.reads[a.id] || []).includes(user.id)).length;
  const important = all.filter((a) => a.priority === 'high').length;
  const pinned = all.filter((a) => a.pinned).length;
  const eventsCount = upcomingEvents(user).length;

  const q = search.trim().toLowerCase();
  const list = all.filter((a) => {
    const author = employeeById(a.by);
    if (catFilter === 'unread' && (db.reads[a.id] || []).includes(user.id)) return false;
    if (catFilter === 'high' && a.priority !== 'high') return false;
    if (catFilter === 'company' && a.scope !== 'company') return false;
    if (catFilter === 'project' && !a.projectId) return false;
    if (catFilter === 'hr' && author?.role !== 'hr' && a.category !== 'HR') return false;
    if (catFilter === 'admin' && author?.role !== 'admin' && a.category !== 'Administrative')
      return false;
    if (q && !`${a.title} ${a.body} ${author?.name || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <>
      <PageHeader
        title={user.role === 'pm' ? 'Project Announcements' : 'Announcements'}
        subtitle="Company and project updates. New ones show a blue dot until you mark them read."
        actions={
          <>
            {unread ? (
              <button onClick={markAllAnnouncementsRead} className="btn gh">
                <Icon name="check" />
                Mark all read
              </button>
            ) : null}
            {can('announce', user) ? (
              <button onClick={openNewAnnouncement} className="btn">
                <Icon name="plus" />
                New announcement
              </button>
            ) : null}
          </>
        }
      />

      <div className="stats">
        <StatCard label="Total announcements" value={all.length} icon="mega" />
        <StatCard label="Pinned" value={pinned} tone="ok" icon="flag" />
        <StatCard
          label="Important"
          value={important}
          tone={important ? 'bad' : ''}
          icon="alert"
        />
        <StatCard label="Unread" value={unread} tone={unread ? 'warn' : 'ok'} icon="bell" />
        <StatCard label="Upcoming events" value={eventsCount} icon="cal" to="calendar" />
      </div>

      <Card>
        <div className="tt">
          <label className="sr">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Search announcements"
              aria-label="Search announcements"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <Select
            name="annCat"
            options={[
              ['', 'All categories'],
              ['company', 'Company-Wide'],
              ['project', 'Project Announcements'],
              ['hr', 'HR Announcements'],
              ['admin', 'Administrative'],
              ['high', 'Important / High Priority'],
              ['unread', 'Unread only'],
            ]}
            value={catFilter}
            onChange={(event) => setCatFilter(event.target.value)}
            aria-label="Announcement category"
          />
          {(catFilter || search) && (
            <button
              type="button"
              className="btn sm gh"
              onClick={() => {
                setCatFilter('');
                setSearch('');
              }}
            >
              Clear
            </button>
          )}
        </div>

        {orEmpty(
          list.map((a) => <AnnouncementItem key={a.id} user={user} announcement={a} />),
          <div className="empty-s">
            {catFilter || search
              ? 'No announcements match the selected filter.'
              : 'No announcements yet.'}
          </div>,
        )}
      </Card>
    </>
  );
}
