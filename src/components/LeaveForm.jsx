import { submitLeave } from '../actions/requests.jsx';
import { Form, FormError } from './Form.jsx';
import { Icon } from './Icon.jsx';
import { Select } from './ui.jsx';
import { today } from '../lib/utils.js';
import { countWorkdays, leaveBalance, pendingLeaveDays } from '../store/engine.js';
import { db } from '../store/state.js';

import { useState } from 'react';

export function LeaveForm({ user, nextWorkday }) {
  const policy = db.policy;
  const min = today();
  const [leaveType, setLeaveType] = useState('CL');
  const [half, setHalf] = useState(false);
  const [from, setFrom] = useState(nextWorkday);
  const [to, setTo] = useState(nextWorkday);
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState({});
  const end = half ? from : to;

  const validRange = Boolean(from && end && end >= from);
  const days = validRange ? (half ? 0.5 : countWorkdays(from, end)) : 0;
  const left = leaveBalance(user.id, leaveType);
  const pending = pendingLeaveDays(user.id, leaveType);
  const availableAfterPending = left != null ? left - pending : null;
  const needsDoc = leaveType === 'SL' && days > policy.slDocDays;
  const insufficient = availableAfterPending != null && days > availableAfterPending;

  let summary = 'Select valid dates to preview leave duration';
  let summaryTone = '';
  if (validRange) {
    if (days === 0) {
      summary = 'Selected dates fall only on holidays or week-offs (0 working days).';
      summaryTone = 'warn';
    } else if (insufficient) {
      summary = `${days} working day${days === 1 ? '' : 's'} requested · exceeds available balance (${availableAfterPending} left after ${pending} pending).`;
      summaryTone = 'bad';
    } else {
      summary = `${days} working day${days === 1 ? '' : 's'}${left != null ? ` · balance after approval: ${left - days}` : ' · unpaid (LOP)'}`;
    }
  } else if (from && end && end < from) {
    summary = '“To” date cannot be earlier than “From” date.';
    summaryTone = 'bad';
  }

  const handleReset = () => {
    setLeaveType('CL');
    setHalf(false);
    setFrom(nextWorkday);
    setTo(nextWorkday);
    setReason('');
    setTouched({});
  };

  return (
    <Form onSubmit={submitLeave}>
      <div className="fr">
        <label className="fld">
          <span>Leave type</span>
          <Select
            name="leaveType"
            required
            options={policy.leaveTypes.map((l) => [
              l.code,
              l.name + (l.days != null ? ` (${leaveBalance(user.id, l.code)} left)` : ''),
            ])}
            value={leaveType}
            onChange={(event) => setLeaveType(event.target.value)}
          />
          <small>
            {left != null
              ? `Available: ${left} day(s)${pending ? ` (${pending} pending)` : ''}`
              : 'Unpaid leave category'}
          </small>
        </label>
        <div className="fld">
          <span>Duration type</span>
          <label className="chk" style={{ minHeight: 42, margin: 0 }}>
            <input
              type="checkbox"
              name="half"
              checked={half}
              onChange={(event) => setHalf(event.target.checked)}
            />
            Half-day leave (0.5 day)
          </label>
          <small>{half ? 'Applies to From date only' : 'Full working day(s)'}</small>
        </div>
      </div>

      <div className="fr">
        <label className="fld">
          <span>From date</span>
          <input
            type="date"
            name="from"
            min={min}
            required
            value={from}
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
            min={from || min}
            required
            disabled={half}
            value={end}
            onChange={(event) => setTo(event.target.value)}
          />
          {!half && end < from && (
            <small style={{ color: 'var(--bad)' }}>End date must be on or after From date.</small>
          )}
        </label>
      </div>

      <p className={`note${summaryTone ? ' ' + summaryTone : ''}`} style={{ margin: '0 0 14px' }}>
        <Icon name={summaryTone === 'bad' || summaryTone === 'warn' ? 'alert' : 'cal'} />
        <span>{summary}</span>
      </p>

      <label className="fld">
        <span>Reason for leave</span>
        <textarea
          name="reason"
          required
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, reason: true }))}
          placeholder="Share a short reason for your manager"
        />
        {touched.reason && reason.trim().length > 0 && reason.trim().length < 4 && (
          <small style={{ color: 'var(--bad)' }}>Please enter at least 4 characters.</small>
        )}
      </label>

      <label className="fld">
        <span>
          Supporting document{' '}
          <small>
            ({needsDoc ? `required for sick leave over ${policy.slDocDays} days` : 'optional'})
          </small>
        </span>
        <input type="file" name="att" accept=".pdf,.jpg,.jpeg,.png" required={needsDoc} />
      </label>

      <FormError />

      <div className="factions">
        <button className="btn lg" type="submit">
          <Icon name="check" />
          Submit leave request
        </button>
        <button type="button" className="btn lg gh" onClick={handleReset}>
          Cancel
        </button>
      </div>
    </Form>
  );
}
