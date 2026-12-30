import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Card, DayBadge, PageHeader } from '../components/ui.jsx';
import { formatDateTime, formatTime, today } from '../lib/utils.js';
import { dayInfo, employeeById, nameOf } from '../store/engine.js';
import { db } from '../store/state.js';

export function MonitoringPage() {
  const T = today();
  const team = db.employees.filter((e) => ['Human Resources', 'Administration'].includes(e.dept));
  const acts = db.audit
    .filter((a) => ['hr', 'admin'].includes(a.role))
    .slice(-12)
    .reverse();
  return (
    <>
      <PageHeader
        title="HR / Admin Monitoring"
        subtitle="Attendance of the HR and Admin teams, their queues and recent actions."
      />
      <div className="grid">
        <div className="c6">
          <Card title="Team today">
            <div className="list">
              {team.map((e) => {
                const i = dayInfo(e, T, T);
                return (
                  <div key={e.id} className="li">
                    <Person employee={e} />
                    <span className="grow" />
                    <DayBadge day={i} />
                    <small className="muted nowrap">{formatTime(i.in)}</small>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
        <div className="c6">
          <Card title="Queues">
            <div className="list">
              {[
                [
                  'Pending with HR',
                  db.requests.filter((r) => r.status === 'pending' && r.routeTo.includes('hr'))
                    .length +
                    db.corrections.filter((c) => c.status === 'pending' && c.routeTo.includes('hr'))
                      .length,
                ],
                [
                  'Pending with Admin',
                  db.requests.filter((r) => r.status === 'pending' && r.routeTo.includes('admin'))
                    .length,
                ],
                [
                  'HR’s own requests (with management)',
                  db.requests.filter(
                    (r) => r.status === 'pending' && employeeById(r.empId).role === 'hr',
                  ).length,
                ],
                [
                  'Open requirements from Admin',
                  db.requirements.filter((r) => r.status === 'pending').length,
                ],
              ].map(([l, v]) => (
                <div key={l} className="li">
                  <div className="grow">
                    <b>{l}</b>
                  </div>
                  <b style={{ fontSize: '18px' }}>{v}</b>
                </div>
              ))}
            </div>
          </Card>
        </div>
        <div className="c12">
          <Card title="Recent HR & Admin actions">
            <DataTable
              columns={[
                { l: 'When' },
                { l: 'By' },
                { l: 'Action' },
                { l: 'Target' },
                { l: 'Details' },
              ]}
              rows={acts.map((a) => ({
                cells: [
                  <span className="nowrap">{formatDateTime(a.at)}</span>,
                  nameOf(a.by),
                  a.action,
                  a.target,
                  a.details,
                ],
              }))}
              empty="No actions recorded yet."
            />
          </Card>
        </div>
      </div>
    </>
  );
}
