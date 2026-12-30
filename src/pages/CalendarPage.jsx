import { openNewEvent, removeEvent } from '../actions/events.jsx';
import { moveEventCalendar } from '../actions/navigation.js';
import { EventRow } from '../components/EventRow.jsx';
import { Icon } from '../components/Icon.jsx';
import { Card, PageHeader, orEmpty } from '../components/ui.jsx';
import { MONTHS, formatDay, pad, today } from '../lib/utils.js';
import {
  approvedRequestOn,
  can,
  canSeeEvent,
  holidayMap,
  upcomingEvents,
} from '../store/engine.js';
import { db, ui } from '../store/state.js';

export function CalendarPage({ user }) {
  const T = today(),
    ym = ui.ecal || T.slice(0, 7),
    [y, m] = ym.split('-').map(Number),
    n = new Date(y, m, 0).getDate(),
    off = (new Date(y, m - 1, 1).getDay() + 6) % 7,
    evs = db.events.filter((e) => canSeeEvent(user, e));
  const cells = Array.from({ length: off }, (_, i) => <div key={`blank-${i}`} className="ec b" />);
  for (let k = 1; k <= n; k++) {
    const ds = `${ym}-${pad(k)}`,
      h = holidayMap().get(ds);
    cells.push(
      <div key={ds} className={`ec${ds === T ? ' t' : ''}`}>
        <b>{k}</b>
        {h ? (
          <span className="h" title={h}>
            {h}
          </span>
        ) : null}
        {approvedRequestOn(user.id, ds, 'leave') ? <span className="l">On leave</span> : null}
        {approvedRequestOn(user.id, ds, 'wfh') ? <span className="w">WFH</span> : null}
        {evs
          .filter((e) => e.date === ds)
          .map((e, index) => (
            <span key={index} title={e.title}>
              {e.title}
            </span>
          ))}
      </div>,
    );
  }
  const up = upcomingEvents(user);
  return (
    <>
      <PageHeader
        title="Calendar & Events"
        subtitle="Company and project events, holidays and your approved leave and WFH."
        actions={
          can('announce', user) ? (
            <button onClick={openNewEvent} className="btn">
              <Icon name="plus" />
              New event
            </button>
          ) : null
        }
      />
      <div className="grid">
        <div className="c8">
          <Card
            title={`${MONTHS[m - 1]} ${y}`}
            side={
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={() => moveEventCalendar({ n: '-1' })}
                  className="btn sm gh"
                  aria-label="Previous month"
                  title="Previous month"
                >
                  <Icon name="left" size={16} />
                </button>
                <button onClick={() => moveEventCalendar({ n: '0' })} className="btn sm gh">
                  Today
                </button>
                <button
                  onClick={() => moveEventCalendar({ n: '1' })}
                  className="btn sm gh"
                  aria-label="Next month"
                  title="Next month"
                >
                  <Icon name="right" size={16} />
                </button>
              </div>
            }
          >
            <div className="cal">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => (
                <div key={w} className="wh">
                  {w}
                </div>
              ))}
              {cells}
            </div>
          </Card>
        </div>
        <div className="c4" style={{ display: 'grid', gap: '16px', alignContent: 'start' }}>
          <Card title="Upcoming events">
            {orEmpty(
              up.map((e) => (
                <EventRow
                  key={e.id}
                  event={e}
                  action={
                    e.by === user.id || ['ceo', 'cofounder'].includes(user.role) ? (
                      <button onClick={() => removeEvent({ id: e.id })} className="btn sm bad">
                        Remove
                      </button>
                    ) : null
                  }
                />
              )),
              <div className="empty-s">Nothing scheduled.</div>,
            )}
          </Card>
          <Card title="Next holidays">
            <div className="list">
              {orEmpty(
                db.policy.holidays
                  .filter((h) => h[0] >= T)
                  .sort((a, b) => a[0].localeCompare(b[0]))
                  .slice(0, 5)
                  .map((h) => (
                    <div key={h[0]} className="li">
                      <div className="grow">
                        <b>{h[1]}</b>
                        <small>
                          {formatDay(h[0])} {h[0].slice(0, 4)}
                        </small>
                      </div>
                    </div>
                  )),
                <div className="empty-s">No holidays listed.</div>,
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
