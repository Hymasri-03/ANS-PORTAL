import { openTicketReply } from '../actions/support.jsx';
import { Ticket } from '../components/Ticket.jsx';
import { Card, PageHeader, orEmpty } from '../components/ui.jsx';
import { db } from '../store/state.js';

export function HelpDeskPage() {
  const l = db.tickets
    .slice()
    .sort(
      (a, b) =>
        (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || b.at.localeCompare(a.at),
    );
  return (
    <>
      <PageHeader
        title="Help Desk"
        subtitle="Questions employees have sent to HR. Unanswered ones come first."
      />
      <Card>
        {orEmpty(
          l.map((t) => (
            <Ticket
              key={t.id}
              ticket={t}
              action={
                <button
                  onClick={() => openTicketReply({ id: t.id })}
                  className={`btn sm${t.status === 'open' ? '' : ' gh'}`}
                  style={{ marginTop: '8px' }}
                >
                  Reply
                </button>
              }
            />
          )),
          <div className="empty-s">No questions yet.</div>,
        )}
      </Card>
    </>
  );
}
