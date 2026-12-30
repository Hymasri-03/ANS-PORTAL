import { submitPermission, submitWfh } from '../actions/requests.jsx';
import { Form, FormError } from './Form.jsx';
import { Icon } from './Icon.jsx';
import { LeaveForm } from './LeaveForm.jsx';
import { Badge, Card, PageHeader } from './ui.jsx';
import { REQUEST_TYPES, ROLES } from '../data/constants.js';
import { addDays, formatDate, today } from '../lib/utils.js';
import {
  approverRolesFor,
  isWorkday,
  leaveBalance,
  pendingLeaveDays,
  requestLabel,
  usedLeaveDays,
} from '../store/engine.js';
import { db } from '../store/state.js';

export function RequestPage({ user, type }) {
  const T = today();
  const P = db.policy;
  const mine = db.requests
    .filter((r) => r.empId === user.id && r.type === type)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
  const nextW = (() => {
    let d = T;
    do {
      d = addDays(d, 1);
    } while (!isWorkday(d));
    return d;
  })();
  const route = approverRolesFor(user)
    .map((r) => ROLES[r])
    .join(' / ');
  let form = '',
    side = '';
  if (type === 'leave') {
    form = <LeaveForm user={user} nextWorkday={nextW} />;
    side = (
      <Card title="Your balance">
        <div className="list">
          {P.leaveTypes
            .filter((l) => l.days != null)
            .map((l) => (
              <div key={l.code} className="li">
                <div className="grow">
                  <b>{l.name}</b>
                  <small>
                    Used {usedLeaveDays(user.id, l.code, T.slice(0, 4))} · pending{' '}
                    {pendingLeaveDays(user.id, l.code)}
                  </small>
                </div>
                <b style={{ fontSize: '18px' }}>{leaveBalance(user.id, l.code)}</b>
              </div>
            ))}
        </div>
      </Card>
    );
  } else if (type === 'permission') {
    form = (
      <Form onSubmit={submitPermission}>
        <label className="fld">
          <span>Date</span>
          <input type="date" name="date" defaultValue={T} min={T} required />
        </label>
        <div className="fr">
          <label className="fld">
            <span>From</span>
            <input type="time" name="fromT" defaultValue="16:00" required />
          </label>
          <label className="fld">
            <span>To</span>
            <input type="time" name="toT" defaultValue="18:00" required />
          </label>
        </div>
        <label className="fld">
          <span>Reason</span>
          <textarea name="reason" required placeholder="Why do you need this time?" />
        </label>
        <label className="fld">
          <span>Supporting document (optional)</span>
          <input type="file" name="att" />
        </label>
        <FormError />
        <button className="btn lg" type="submit">
          <Icon name="check" />
          Submit permission request
        </button>
      </Form>
    );
    const ym = T.slice(0, 7);
    const usedP = db.requests.filter(
      (r) =>
        r.empId === user.id &&
        r.type === 'permission' &&
        r.status === 'approved' &&
        r.date.slice(0, 7) === ym,
    ).length;
    side = (
      <Card title="Permission rules">
        <div className="list">
          <div className="li">
            <div className="grow">
              <b>Maximum per request</b>
            </div>
            <b>{P.permMaxMin / 60} hours</b>
          </div>
          <div className="li">
            <div className="grow">
              <b>Allowed per month</b>
            </div>
            <b>{P.permPerMonth}</b>
          </div>
          <div className="li">
            <div className="grow">
              <b>Used this month</b>
            </div>
            <b>{usedP}</b>
          </div>
        </div>
        <p className="muted" style={{ fontSize: '12.5px', margin: '10px 0 0' }}>
          Approved permission excuses late arrival or early exit for the approved window.
        </p>
      </Card>
    );
  } else {
    form = (
      <Form onSubmit={submitWfh}>
        <div className="fr">
          <label className="fld">
            <span>From</span>
            <input type="date" name="from" defaultValue={nextW} min={T} required />
          </label>
          <label className="fld">
            <span>To</span>
            <input type="date" name="to" defaultValue={nextW} min={T} required />
          </label>
        </div>
        <label className="fld">
          <span>Reason</span>
          <textarea name="reason" required placeholder="Reason and your availability window" />
        </label>
        <label className="fld">
          <span>Supporting document (optional)</span>
          <input type="file" name="att" />
        </label>
        <FormError />
        <button className="btn lg" type="submit">
          <Icon name="check" />
          Submit WFH request
        </button>
      </Form>
    );
    side = (
      <Card title="WFH guidelines">
        <p className="muted mt0" style={{ fontSize: '14px' }}>
          You can take up to {P.wfhPerMonth} WFH days a month. Raise WFH at least one working day in
          advance except in emergencies. Approved WFH days are marked as WFH in attendance; you
          still check in and out.
        </p>
      </Card>
    );
  }
  return (
    <>
      <PageHeader
        title={`${REQUEST_TYPES[type]} Application`}
        subtitle={`Requests go to ${route} for a decision. You’ll be notified when it’s decided.`}
      />
      <div className="grid">
        <div className="c7">
          <Card title="New request">{form}</Card>
        </div>
        <div className="c5">
          {side}
          <Card title={'Recent ' + REQUEST_TYPES[type].toLowerCase() + ' requests'}>
            {mine.length ? (
              <div className="list">
                {mine.map((r, index) => (
                  <div key={index} className="li">
                    <div className="grow">
                      <b>
                        {r.type === 'permission'
                          ? formatDate(r.date)
                          : formatDate(r.from) + (r.to !== r.from ? ' – ' + formatDate(r.to) : '')}
                      </b>
                      <small>{requestLabel(r)}</small>
                    </div>
                    <Badge status={r.status} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-s">No requests yet.</div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
