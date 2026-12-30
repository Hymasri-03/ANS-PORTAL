import { submitTicket } from '../actions/support.jsx';
import { AssistantBot } from '../components/AssistantBot.jsx';
import { Form, FormError } from '../components/Form.jsx';
import { Icon } from '../components/Icon.jsx';
import { Ticket } from '../components/Ticket.jsx';
import { Card, PageHeader, Select, orEmpty } from '../components/ui.jsx';
import { ROLES } from '../data/constants.js';
import { approverRolesFor } from '../store/engine.js';
import { db } from '../store/state.js';

export function SupportPage({ user }) {
  const mine = db.tickets
    .filter((t) => t.empId === user.id)
    .slice()
    .reverse();
  return (
    <>
      <PageHeader
        title="Help & Support"
        subtitle="Answers to common questions, and a direct line to HR."
      />
      <div className="grid">
        <div className="c7">
          {user.role === 'hr' ? (
            <Card title="Ask HR">
              <p className="mt0">Questions from employees arrive in your Help Desk.</p>
              <a className="btn" href="#tickets">
                Open Help Desk
              </a>
            </Card>
          ) : (
            <Card title="Ask HR">
              <Form onSubmit={submitTicket}>
                <label className="fld">
                  <span>Topic</span>
                  <Select
                    name="cat"
                    options={[
                      'Attendance',
                      'Leave / Permission / WFH',
                      'Payslip',
                      'Profile details',
                      'Portal problem',
                      'Other',
                    ]}
                  />
                </label>
                <label className="fld">
                  <span>Subject</span>
                  <input type="text" name="subject" maxLength="100" />
                </label>
                <label className="fld">
                  <span>Your question</span>
                  <textarea name="body" />
                </label>
                <FormError />
                <button className="btn lg" type="submit">
                  <Icon name="arrow" />
                  Send to HR
                </button>
              </Form>
            </Card>
          )}
        </div>
        <div className="c5">
          <div className="help">
            <AssistantBot />
            <div>
              <h3>HR support</h3>
              <p>
                You can also write to
                <br />
                <a
                  href="mailto:hransoceanverse@gmail.com"
                  style={{ color: 'var(--blue)', fontWeight: '600' }}
                >
                  hransoceanverse@gmail.com
                </a>
              </p>
              <p style={{ margin: '0' }}>Miyapur, Hyderabad 500049</p>
            </div>
          </div>
        </div>
        {user.role === 'hr' ? null : (
          <div className="c12">
            <Card title="My questions">
              {orEmpty(
                mine.map((t) => <Ticket key={t.id} ticket={t} />),
                <div className="empty-s">You haven’t asked anything yet.</div>,
              )}
            </Card>
          </div>
        )}
        <div className="c12">
          <Card title="Common questions">
            {[
              [
                'I signed in. Am I marked present?',
                'No. Portal sign-in and attendance are separate. Press Check in on your dashboard.',
              ],
              [
                'I checked out by mistake. What do I do?',
                'Press Check in on your dashboard. The time you were checked out is not counted as worked. If you were working then, request a correction from Attendance the next day.',
              ],
              [
                'I forgot to check out. What do I do?',
                'Open Attendance, choose the day and select Request correction. The original times stay on record.',
              ],
              [
                'Who approves my request?',
                `Your requests go to: ${approverRolesFor(user)
                  .map((r) => ROLES[r])
                  .join(' / ')}.`,
              ],
              [
                'When can I see my payslip?',
                'As soon as the Founder/CEO approves that month’s payroll. It then appears under My Payslips.',
              ],
              [
                'Does a rejected leave reduce my balance?',
                'No. Only approved leave uses your balance.',
              ],
            ].map(([q, a]) => (
              <details key={q} className="fq">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}
