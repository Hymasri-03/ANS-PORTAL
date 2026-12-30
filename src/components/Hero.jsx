import { Clock } from './Clock.jsx';
import { Globe } from './Globe.jsx';
import { Icon } from './Icon.jsx';
import { formatDay, today } from '../lib/utils.js';

export function Hero({ eyebrow: small, title: big, subtitle: sub, children: extra }) {
  return (
    <section className="hero">
      <Globe />
      <div className="ht">
        <h2>
          {small ? <small>{small}</small> : null}
          {big}
        </h2>
        <p>{sub}</p>
        <div className="hc">
          <span className="chip">
            <Icon name="cal" size={16} />
            {formatDay(today())}
          </span>
          <span className="chip">
            <Icon name="clock" size={16} />
            <span>
              <Clock />
            </span>
          </span>
          {extra}
        </div>
      </div>
      <div className="hs" aria-hidden="true">
        Together
        <br />
        Towards a<br />
        Better Tomorrow
      </div>
    </section>
  );
}
