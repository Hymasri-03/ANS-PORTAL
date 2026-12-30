import { markAllAnnouncementsRead, openNewAnnouncement } from '../actions/announcements.jsx';
import { AnnouncementItem } from '../components/AnnouncementItem.jsx';
import { Icon } from '../components/Icon.jsx';
import { Card, PageHeader, orEmpty } from '../components/ui.jsx';
import { can, canSeeAnnouncement, myProjects } from '../store/engine.js';
import { db } from '../store/state.js';

export function AnnouncementsPage({ user }) {
  let list = db.announcements.filter((a) => canSeeAnnouncement(user, a));
  if (user.role === 'pm')
    list = list.filter(
      (a) => a.scope === 'company' || myProjects(user).some((p) => p.id === a.projectId),
    );
  list.sort((a, b) => b.pinned - a.pinned || b.at.localeCompare(a.at));
  const unread = list.filter((a) => !(db.reads[a.id] || []).includes(user.id)).length;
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
      <Card>
        {orEmpty(
          list.map((a) => <AnnouncementItem key={a.id} user={user} announcement={a} />),
          <div className="empty-s">No announcements yet.</div>,
        )}
      </Card>
    </>
  );
}
