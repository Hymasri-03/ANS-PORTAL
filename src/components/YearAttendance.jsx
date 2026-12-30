import { openMonth } from '../actions/navigation.js';
import { Icon } from './Icon.jsx';
import { Card, Select } from './ui.jsx';
import { MONTHS, MONTHS_SHORT, pad, parseDate, today } from '../lib/utils.js';
import { yearRates } from '../store/engine.js';
import { ui } from '../store/state.js';
import { setFilter } from '../store/store.js';

export function YearGrid({ user }) {
  const cy = +today().slice(0, 4),
    y = ui.dy || cy,
    cm = parseDate(today()).getMonth();
  return (
    <div className="yg">
      {yearRates(user, y).map((r, i) => (
        <button
          key={i}
          onClick={() => openMonth({ m: `${y}-${pad(i + 1)}` })}
          className={`${r == null ? 'na' : r < 96 ? 'lo' : ''}${y === cy && i === cm ? ' cur' : ''}`}
          aria-label={`${MONTHS[i]} ${y}: ${r == null ? 'no data' : r + '% attendance'}`}
        >
          <i />
          {MONTHS_SHORT[i]}
          <small>{r == null ? '–' : r + '%'}</small>
        </button>
      ))}
    </div>
  );
}

export function YearSelect() {
  const y = +today().slice(0, 4);
  return (
    <Select
      name="dy"
      options={[y, y - 1]}
      value={ui.dy || y}
      onChange={(event) => setFilter('dy', event.target.value)}
      aria-label="Year"
      className="compact-sel"
    />
  );
}

export function YearBars({ user }) {
  const y = +today().slice(0, 4);
  return (
    <Card
      title={
        <>
          <Icon name="chart" />
          {`Attendance by month, ${y}`}
        </>
      }
    >
      <div className="colb">
        {yearRates(user, y).map((r, i) => (
          <div key={i}>
            <b>{r == null ? '–' : r + '%'}</b>
            <i style={{ '--v': r || 2, background: r == null ? 'var(--trk)' : undefined }} />
            {MONTHS_SHORT[i]}
          </div>
        ))}
      </div>
    </Card>
  );
}
