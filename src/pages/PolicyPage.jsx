import { addHoliday, removeHoliday, submitPolicy } from '../actions/policy.js';
import { Form } from '../components/Form.jsx';
import { Icon } from '../components/Icon.jsx';
import { RolePermissionMatrix } from '../components/RolePermissionMatrix.jsx';
import { Card, PageHeader, Select, Tabs } from '../components/ui.jsx';
import { DEPARTMENTS } from '../data/constants.js';
import { formatDay, toTimeInput } from '../lib/utils.js';
import { db, ui } from '../store/state.js';

export function PolicyPage() {
  const P = db.policy;
  const tab = ui.tab.policyTab || 'policy';
  const days = [
    [1, 'Mon'],
    [2, 'Tue'],
    [3, 'Wed'],
    [4, 'Thu'],
    [5, 'Fri'],
    [6, 'Sat'],
    [0, 'Sun'],
  ];
  return (
    <>
      <PageHeader
        title="Policy Settings"
        subtitle={`Version ${P.version}. Shift, leave, permission and payroll rules, plus Role & Permission Matrix preview.`}
      />
      <div className="tt" style={{ marginBottom: 0 }}>
        <Tabs
          name="policyTab"
          items={[
            ['policy', 'Policy Configuration'],
            ['matrix', 'Role & Permission Matrix (Preview)'],
          ]}
          current={tab}
        />
      </div>
      {tab === 'matrix' ? (
        <RolePermissionMatrix />
      ) : (
        <>
          <p className="note warn">
            <Icon name="alert" />
            <span>
              Break duration, working days, holidays, grace period, permission entitlement, leave
              categories and deduction rates must come from the approved ANS policy. Every save
              creates a new policy version in the audit log.
            </span>
          </p>
          <Form onSubmit={submitPolicy}>
        <div className="grid">
          <div className="c6">
            <Card title="Shift & attendance">
              <div className="fr">
                <label className="fld">
                  <span>Shift start</span>
                  <input type="time" name="shiftStart" defaultValue={toTimeInput(P.shiftStart)} />
                </label>
                <label className="fld">
                  <span>Shift end</span>
                  <input type="time" name="shiftEnd" defaultValue={toTimeInput(P.shiftEnd)} />
                </label>
                <label className="fld">
                  <span>Grace period (minutes)</span>
                  <input type="number" name="grace" min="0" max="60" defaultValue={P.grace} />
                </label>
                <label className="fld">
                  <span>Break (minutes)</span>
                  <input
                    type="number"
                    name="breakMin"
                    min="0"
                    max="120"
                    defaultValue={P.breakMin}
                  />
                </label>
              </div>
              <div className="fld">
                <span>Working days</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px' }}>
                  {days.map(([d, l]) => (
                    <label key={d} className="chk" style={{ margin: '0' }}>
                      <input
                        type="checkbox"
                        name="wd"
                        value={d}
                        defaultChecked={P.workDays.includes(d)}
                      />{' '}
                      {l}
                    </label>
                  ))}
                </div>
              </div>
            </Card>
            <Card title="Permission & routing">
              <div className="fr">
                <label className="fld">
                  <span>Max hours per permission</span>
                  <input
                    type="number"
                    name="permMax"
                    min="0.5"
                    max="8"
                    step="0.5"
                    defaultValue={P.permMaxMin / 60}
                  />
                </label>
                <label className="fld">
                  <span>WFH days per month</span>
                  <input
                    type="number"
                    name="wfhPer"
                    min="0"
                    max="31"
                    defaultValue={P.wfhPerMonth}
                  />
                </label>
                <label className="fld">
                  <span>Permissions per month</span>
                  <input
                    type="number"
                    name="permPer"
                    min="0"
                    max="10"
                    defaultValue={P.permPerMonth}
                  />
                </label>
              </div>
              <label className="fld">
                <span>Admin Manager approves requests from</span>
                <Select
                  name="adminScope"
                  options={DEPARTMENTS.map((d) => [d, d])}
                  defaultValue={P.adminScope[0]}
                />
              </label>
              <label className="chk">
                <input type="checkbox" name="cof" defaultChecked={P.cofounderApprovals} />{' '}
                Co-Founder may approve HR’s own requests and requirements
              </label>
            </Card>
          </div>
          <div className="c6">
            <Card title="Leave types (days per year)">
              <div className="fr">
                {P.leaveTypes
                  .filter((l) => l.days != null)
                  .map((l) => (
                    <label key={l.code} className="fld">
                      <span>{l.name}</span>
                      <input
                        type="number"
                        name={`lt_${l.code}`}
                        min="0"
                        max="60"
                        defaultValue={l.days}
                      />
                    </label>
                  ))}
                <label className="fld">
                  <span>Sick-leave document after (days)</span>
                  <input type="number" name="slDoc" min="0" max="10" defaultValue={P.slDocDays} />
                </label>
              </div>
            </Card>
            <Card title="Statutory configuration">
              <div className="fr">
                <label className="fld">
                  <span>PF rate (%)</span>
                  <input type="number" name="pfRate" step="0.01" defaultValue={P.pfRate} />
                </label>
                <label className="fld">
                  <span>PF wage ceiling (₹)</span>
                  <input type="number" name="pfCeiling" defaultValue={P.pfCeiling} />
                </label>
                <label className="fld">
                  <span>ESI employee rate (%)</span>
                  <input type="number" name="esiRate" step="0.01" defaultValue={P.esiRate} />
                </label>
                <label className="fld">
                  <span>ESI gross ceiling (₹)</span>
                  <input type="number" name="esiCeiling" defaultValue={P.esiCeiling} />
                </label>
              </div>
              <small className="muted">
                Professional tax slabs: up to ₹15,000 nil · ₹15,001–20,000 ₹150 · above ₹20,000 ₹200
                (verify for your state).
              </small>
            </Card>
          </div>
          <div className="c12">
            <Card title={`Holiday calendar (${P.holidays.length})`}>
              <div className="list">
                {P.holidays
                  .slice()
                  .sort((a, b) => a[0].localeCompare(b[0]))
                  .map(([d, n]) => (
                    <div key={d} className="li">
                      <div className="grow">
                        <b>{n}</b>
                        <small>
                          {formatDay(d)} {d.slice(0, 4)}
                        </small>
                      </div>
                      <button
                        onClick={() => removeHoliday({ d: d })}
                        type="button"
                        className="btn sm bad"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
              </div>
              <div className="fr" style={{ marginTop: '12px' }}>
                <label className="fld">
                  <span>Date</span>
                  <input type="date" name="hd" />
                </label>
                <label className="fld">
                  <span>Holiday name</span>
                  <input type="text" name="hn" placeholder="e.g. Bathukamma" />
                </label>
              </div>
              <button onClick={addHoliday} type="button" className="btn gh">
                <Icon name="plus" />
                Add holiday
              </button>
            </Card>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
          <button className="btn lg" type="submit">
            <Icon name="check" />
            Save policy as version {P.version + 1}
          </button>
        </div>
      </Form>
        </>
      )}
    </>
  );
}
