import { pickDay } from '../actions/navigation.js';
import { formatDate, pad } from '../lib/utils.js';
import { dayInfo, statusKey } from '../store/engine.js';

export function MonthCalendar({ employee: e, year: y, month: m, selected: selD, today: T }) {
  const first = new Date(y, m, 1),
    n = new Date(y, m + 1, 0).getDate(),
    off = (first.getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < off; i++) cells.push(<div key={`blank-${i}`} className="cd blank" />);
  for (let d = 1; d <= n; d++) {
    const ds = `${y}-${pad(m + 1)}-${pad(d)}`;
    const i = dayInfo(e, ds, T);
    const k = statusKey(i);
    const lab =
      {
        present: 'Present',
        late: 'Late',
        absent: 'Absent',
        leave: 'Leave',
        wfh: 'WFH',
        'wfh-planned': 'WFH',
        holiday: 'Holiday',
        weekoff: 'Off',
        notyet: '—',
        future: '',
        na: '',
      }[k] || '';
    cells.push(
      <button
        onClick={() => pickDay({ d: ds })}
        key={ds}
        className={`cd ${k}${ds === selD ? ' sel' : ''}${ds === T ? ' td' : ''}`}
        aria-label={`${formatDate(ds)}: ${lab}`}
      >
        <b>{d}</b>
        <small>{lab}</small>
      </button>,
    );
  }
  return (
    <>
      <div className="cal">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => (
          <div key={w} className="wh">
            {w}
          </div>
        ))}
        {cells}
      </div>
      <div className="legend">
        {[
          ['#34b06f', 'Present'],
          ['#f0b429', 'Late'],
          ['#e5484d', 'Absent'],
          ['#8a63e6', 'Leave'],
          ['#1aa39d', 'WFH'],
          ['#7ea2f0', 'Holiday'],
          ['var(--trk)', 'Week off'],
        ].map(([c, l]) => (
          <span key={c}>
            <i style={{ background: c }} />
            {l}
          </span>
        ))}
      </div>
    </>
  );
}
