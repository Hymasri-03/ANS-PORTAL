import { Icon } from './Icon.jsx';
import { formatDay, formatTime, today } from '../lib/utils.js';

export function EventRow({ event: e, action }) {
  return (
    <div className="li">
      <span className="si">
        <Icon name="cal" size={18} />
      </span>
      <div className="grow">
        <b>{e.title}</b>
        <small>
          {e.date === today() ? 'Today' : formatDay(e.date)}, {formatTime(e.from)} –{' '}
          {formatTime(e.to)}
          {e.where ? ' · ' + e.where : ''}
        </small>
      </div>
      {action}
    </div>
  );
}
