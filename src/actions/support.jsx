import { Form, FormError } from '../components/Form.jsx';
import { createId, nowISO } from '../lib/utils.js';
import { currentUser, nameOf, roleHolders } from '../store/engine.js';
import { closeModal, openModal, toast } from '../store/overlay.js';
import { db } from '../store/state.js';
import { commit, notify } from '../store/store.js';

export function submitTicket(f, fail) {
  const user = currentUser(),
    s = f.subject.value.trim(),
    b = f.body.value.trim();
  if (s.length < 3 || b.length < 5) return fail('Add a subject and your question.');
  commit(() => {
    db.tickets.push({
      id: createId(),
      empId: user.id,
      cat: f.cat.value,
      subject: s,
      body: b,
      status: 'open',
      replies: [],
      at: nowISO(),
    });
    notify(roleHolders(['hr']), `${user.name} asked HR: ${s}`, 'tickets');
  });
  toast('Sent to HR', 'ok');
}

export function openTicketReply(d) {
  const t = db.tickets.find((x) => x.id === d.id);
  if (!t) return;
  openModal(
    'Reply to ' + nameOf(t.empId),
    <Form onSubmit={submitTicketReply} id="ftr">
      <input type="hidden" name="id" defaultValue={t.id} />
      <p className="mt0">
        <b>{t.subject}</b>
        <br />
        {t.body}
      </p>
      <label className="fld">
        <span>Your reply</span>
        <textarea name="text" />
      </label>
      <FormError />
    </Form>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="ftr">
        Send reply
      </button>
    </>,
  );
}

export function submitTicketReply(f, fail) {
  const user = currentUser(),
    t = db.tickets.find((x) => x.id === f.id.value),
    s = f.text.value.trim();
  if (user.role !== 'hr' || !t) return;
  if (s.length < 2) return fail('Write a reply.');
  commit(() => {
    t.replies.push({ by: user.id, text: s, at: nowISO() });
    t.status = 'answered';
    notify([t.empId], `HR replied to “${t.subject}”.`, 'support');
  });
  closeModal();
  toast('Reply sent', 'ok');
}
