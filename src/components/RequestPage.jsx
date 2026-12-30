import { submitPermission, submitWfh, viewRequest } from '../actions/requests.jsx';
import { Form, FormError } from './Form.jsx';
import { Icon } from './Icon.jsx';
import { LeaveForm } from './LeaveForm.jsx';
import { Badge, Card, PageHeader, StatCard } from './ui.jsx';
import { REQUEST_TYPES, ROLES } from '../data/constants.js';
import { addDays, formatDate, formatDuration, parseTime, today } from '../lib/utils.js';
import {
  approverRolesFor,
  countWorkdays,
  isWorkday,
  leaveBalance,
  pendingLeaveDays,
  permissionsLeft,
  requestLabel,
  usedLeaveDays,
  wfhLeft,
  wfhUsed,
} from '../store/engine.js';
import { db } from '../store/state.js';

import { useState } from 'react';

function PermissionForm({ policy, minDate }) {
  const [date, setDate] = useState(minDate);
  const [fromT, setFromT] = useState('16:00');
  const [toT, setToT] = useState('18:00');
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState({});

  const fromMin = parseTime(fromT);
  const toMin = parseTime(toT);
  const duration = fromMin != null && toMin != null ? toMin - fromMin : null;
  const workdayOk = date ? isWorkday(date) : true;
  const timeInvalid = duration != null && duration <= 0;
  const tooLong = duration != null && duration > policy.permMaxMin;

  let summary = 'Choose date and time window to preview duration.';
  let tone = '';
  if (!workdayOk) {
    summary = 'Selected date is a holiday or week-off.';
    tone = 'warn';
  } else if (timeInvalid) {
    summary = 'End time must be after start time.';
    tone = 'bad';
  } else if (tooLong) {
    summary = `Duration (${formatDuration(duration)}) exceeds the ${policy.permMaxMin / 60}-hour limit.`;
    tone = 'bad';
  } else if (duration != null) {
    summary = `Total permission duration: ${formatDuration(duration)} (max ${policy.permMaxMin / 60} hours)`;
  }

  const handleReset = () => {
    setDate(minDate);
    setFromT('16:00');
    setToT('18:00');
    setReason('');
    setTouched({});
  };

  return (
    <Form onSubmit={submitPermission}>
      <label className="fld">
        <span>Permission date</span>
        <input
          type="date"
          name="date"
          value={date}
          min={minDate}
          required
          onChange={(event) => setDate(event.target.value)}
        />
        {!workdayOk && (
          <small style={{ color: 'var(--warn)' }}>
            Note: this date is not a scheduled working day.
          </small>
        )}
      </label>

      <div className="fr">
        <label className="fld">
          <span>From time</span>
          <input
            type="time"
            name="fromT"
            value={fromT}
            required
            onChange={(event) => setFromT(event.target.value)}
          />
        </label>
        <label className="fld">
          <span>To time</span>
          <input
            type="time"
            name="toT"
            value={toT}
            required
            onChange={(event) => setToT(event.target.value)}
          />
          {timeInvalid && (
            <small style={{ color: 'var(--bad)' }}>End time must be after start time.</small>
          )}
        </label>
      </div>

      <p className={`note${tone ? ' ' + tone : ''}`} style={{ margin: '0 0 14px' }}>
        <Icon name={tone === 'bad' || tone === 'warn' ? 'alert' : 'clock'} />
        <span>{summary}</span>
      </p>

      <label className="fld">
        <span>Reason for permission</span>
        <textarea
          name="reason"
          required
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, reason: true }))}
          placeholder="Why do you need this short-hour permission?"
        />
        {touched.reason && reason.trim().length > 0 && reason.trim().length < 4 && (
          <small style={{ color: 'var(--bad)' }}>Please enter at least 4 characters.</small>
        )}
      </label>

      <label className="fld">
        <span>
          Supporting document <small>(optional)</small>
        </span>
        <input type="file" name="att" accept=".pdf,.jpg,.jpeg,.png" />
      </label>

      <FormError />

      <div className="factions">
        <button className="btn lg" type="submit">
          <Icon name="check" />
          Submit permission request
        </button>
        <button type="button" className="btn lg gh" onClick={handleReset}>
          Cancel
        </button>
      </div>
    </Form>
  );
}

function WfhForm({ user, minDate, nextWorkday }) {
  const [from, setFrom] = useState(nextWorkday);
  const [to, setTo] = useState(nextWorkday);
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState({});

  const validRange = Boolean(from && to && to >= from);
  const days = validRange ? countWorkdays(from, to) : 0;
  const remainingThisMonth = wfhLeft(user.id);

  let summary = 'Select dates to preview WFH working days.';
  let tone = '';
  if (validRange) {
    if (days === 0) {
      summary = 'Selected dates fall only on holidays or week-offs (0 working days).';
      tone = 'warn';
    } else if (days > remainingThisMonth && from.slice(0, 7) === minDate.slice(0, 7)) {
      summary = `${days} working day${days === 1 ? '' : 's'} requested · exceeds ${remainingThisMonth} WFH day(s) left this month.`;
      tone = 'bad';
    } else {
      summary = `Total WFH days: ${days} working day${days === 1 ? '' : 's'} (${remainingThisMonth} left this month)`;
    }
  } else if (from && to && to < from) {
    summary = '“To” date cannot be earlier than “From” date.';
    tone = 'bad';
  }

  const handleReset = () => {
    setFrom(nextWorkday);
    setTo(nextWorkday);
    setReason('');
    setTouched({});
  };

  return (
    <Form onSubmit={submitWfh}>
      <div className="fr">
        <label className="fld">
          <span>From date</span>
          <input
            type="date"
            name="from"
            value={from}
            min={minDate}
            required
            onChange={(event) => {
              const next = event.target.value;
              setFrom(next);
              if (to < next) setTo(next);
            }}
          />
        </label>
        <label className="fld">
          <span>To date</span>
          <input
            type="date"
            name="to"
            value={to}
            min={from || minDate}
            required
            onChange={(event) => setTo(event.target.value)}
          />
          {to < from && (
            <small style={{ color: 'var(--bad)' }}>End date must be on or after From date.</small>
          )}
        </label>
      </div>

      <p className={`note${tone ? ' ' + tone : ''}`} style={{ margin: '0 0 14px' }}>
        <Icon name={tone === 'bad' || tone === 'warn' ? 'alert' : 'wfh'} />
        <span>{summary}</span>
      </p>

      <label className="fld">
        <span>Reason for work from home</span>
        <textarea
          name="reason"
          required
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, reason: true }))}
          placeholder="Reason and your availability window"
        />
        {touched.reason && reason.trim().length > 0 && reason.trim().length < 4 && (
          <small style={{ color: 'var(--bad)' }}>Please enter at least 4 characters.</small>
        )}
      </label>

      <label className="fld">
        <span>
          Supporting document <small>(optional)</small>
        </span>
        <input type="file" name="att" accept=".pdf,.jpg,.jpeg,.png" />
      </label>

      <FormError />

      <div className="factions">
        <button className="btn lg" type="submit">
          <Icon name="check" />
          Submit WFH request
        </button>
        <button type="button" className="btn lg gh" onClick={handleReset}>
          Cancel
        </button>
      </div>
    </Form>
  );
}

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

  let summaryCards = null;
  let form = '';
  let side = '';

  if (type === 'leave') {
    const ltds = P.leaveTypes.filter((l) => l.days != null);
    summaryCards = (
      <div className="stats">
        {ltds.map((l) => (
          <StatCard
            key={l.code}
            label={l.name}
            value={leaveBalance(user.id, l.code)}
            note={`Used ${usedLeaveDays(user.id, l.code, T.slice(0, 4))} · pending ${pendingLeaveDays(user.id, l.code)}`}
            tone="leave"
            icon="leave"
          />
        ))}
      </div>
    );
    form = <LeaveForm user={user} nextWorkday={nextW} />;
    side = (
      <Card title="Leave balance breakdown">
        <div className="list">
          {ltds.map((l) => (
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
    const ym = T.slice(0, 7);
    const usedP = db.requests.filter(
      (r) =>
        r.empId === user.id &&
        r.type === 'permission' &&
        r.status === 'approved' &&
        r.date.slice(0, 7) === ym,
    ).length;
    const leftP = permissionsLeft(user.id);
    summaryCards = (
      <div className="stats">
        <StatCard label="Permissions left" value={leftP} note="This month" tone="ok" icon="perm" />
        <StatCard label="Used this month" value={usedP} note={`Of ${P.permPerMonth} allowed`} icon="clock" />
        <StatCard
          label="Max duration"
          value={`${P.permMaxMin / 60}h`}
          note="Per request"
          tone="warn"
          icon="cal"
        />
      </div>
    );
    form = <PermissionForm policy={P} minDate={T} />;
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
              <b>Remaining this month</b>
            </div>
            <b>{leftP}</b>
          </div>
        </div>
        <p className="muted" style={{ fontSize: '12.5px', margin: '10px 0 0' }}>
          Approved permission excuses late arrival or early exit for the approved window.
        </p>
      </Card>
    );
  } else {
    const ym = T.slice(0, 7);
    const usedW = wfhUsed(user.id, ym);
    const leftW = wfhLeft(user.id);
    summaryCards = (
      <div className="stats">
        <StatCard label="WFH days left" value={leftW} note="This month" tone="wfh" icon="wfh" />
        <StatCard label="Used this month" value={usedW} note={`Of ${P.wfhPerMonth} allowed`} icon="check" />
        <StatCard label="Monthly limit" value={P.wfhPerMonth} note="Working days" icon="cal" />
      </div>
    );
    form = <WfhForm user={user} minDate={T} nextWorkday={nextW} />;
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
        actions={
          <a className="btn gh" href="#history">
            <Icon name="hist" />
            Request history
          </a>
        }
      />
      {summaryCards}
      <div className="grid">
        <div className="c7">
          <Card title="New request">{form}</Card>
        </div>
        <div className="c5" style={{ display: 'grid', gap: '18px', alignContent: 'start' }}>
          {side}
          <Card title={'Recent ' + REQUEST_TYPES[type].toLowerCase() + ' requests'}>
            {mine.length ? (
              <div className="list">
                {mine.map((r) => (
                  <div key={r.id} className="li">
                    <div className="grow">
                      <b>
                        {r.type === 'permission'
                          ? formatDate(r.date)
                          : formatDate(r.from) + (r.to !== r.from ? ' – ' + formatDate(r.to) : '')}
                      </b>
                      <small>{requestLabel(r)}</small>
                    </div>
                    <Badge status={r.status} />
                    <button
                      type="button"
                      className="btn sm gh"
                      onClick={() => viewRequest({ id: r.id })}
                    >
                      Details
                    </button>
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
