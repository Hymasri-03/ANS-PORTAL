import { submitLeave } from '../actions/requests.jsx';
import { Form, FormError } from './Form.jsx';
import { Icon } from './Icon.jsx';
import { Select } from './ui.jsx';
import { today } from '../lib/utils.js';
import { countWorkdays, leaveBalance } from '../store/engine.js';
import { db } from '../store/state.js';

import { useState } from 'react';

export function LeaveForm({ user, nextWorkday }) {
  const policy = db.policy;
  const min = today();
  const [leaveType, setLeaveType] = useState('CL');
  const [half, setHalf] = useState(false);
  const [from, setFrom] = useState(nextWorkday);
  const [to, setTo] = useState(nextWorkday);
  const end = half ? from : to;

  let summary = 'Check the dates';
  if (from && end && end >= from) {
    const days = half ? 0.5 : countWorkdays(from, end);
    const left = leaveBalance(user.id, leaveType);
    summary = `${days} working day${days === 1 ? '' : 's'}${left != null ? ` · balance after approval: ${left - days}` : ' · unpaid'}`;
  }

  return (
    <Form onSubmit={submitLeave}>
      <div className="fr">
        <label className="fld">
          <span>Leave type</span>
          <Select
            name="leaveType"
            options={policy.leaveTypes.map((l) => [
              l.code,
              l.name + (l.days != null ? ` (${leaveBalance(user.id, l.code)} left)` : ''),
            ])}
            value={leaveType}
            onChange={(event) => setLeaveType(event.target.value)}
          />
        </label>
        <label className="chk" style={{ alignSelf: 'end', minHeight: 44 }}>
          <input
            type="checkbox"
            name="half"
            checked={half}
            onChange={(event) => setHalf(event.target.checked)}
          />{' '}
          Half day
        </label>
      </div>
      <div className="fr">
        <label className="fld">
          <span>From</span>
          <input
            type="date"
            name="from"
            min={min}
            required
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </label>
        <label className="fld">
          <span>To</span>
          <input
            type="date"
            name="to"
            min={min}
            required
            disabled={half}
            value={end}
            onChange={(event) => setTo(event.target.value)}
          />
        </label>
      </div>
      <p className="note" style={{ margin: '0 0 14px' }}>
        <Icon name="cal" />
        <span>{summary}</span>
      </p>
      <label className="fld">
        <span>Reason</span>
        <textarea name="reason" required placeholder="Share a short reason for your manager" />
      </label>
      <label className="fld">
        <span>
          Supporting document <small>(required for sick leave over {policy.slDocDays} days)</small>
        </span>
        <input type="file" name="att" accept=".pdf,.jpg,.jpeg,.png" />
      </label>
      <FormError />
      <button className="btn lg" type="submit">
        <Icon name="check" />
        Submit leave request
      </button>
    </Form>
  );
}
