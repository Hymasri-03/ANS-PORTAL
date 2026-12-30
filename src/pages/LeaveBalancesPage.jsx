import { openBalanceAdjustment } from '../actions/employees.jsx';
import { Fragment } from 'react';
import { Person } from '../components/Avatar.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { DepartmentFilter } from '../components/DepartmentFilter.jsx';
import { Card, PageHeader, StatCard } from '../components/ui.jsx';
import { today } from '../lib/utils.js';
import { can, leaveBalance, pendingLeaveDays, usedLeaveDays } from '../store/engine.js';
import { db, ui } from '../store/state.js';

export function LeaveBalancesPage({ user }) {
  const yr = today().slice(0, 4);
  const lts = db.policy.leaveTypes.filter((l) => l.days != null);
  let list = db.employees.filter((e) => e.status !== 'Inactive');
  if (ui.dept) list = list.filter((e) => e.dept === ui.dept);

  const lowBalanceCount = list.filter((e) =>
    lts.some((l) => leaveBalance(e.id, l.code) <= 1),
  ).length;
  const totalPending = list.reduce(
    (sum, e) => sum + lts.reduce((s, l) => s + pendingLeaveDays(e.id, l.code), 0),
    0,
  );
  const totalLop = list.reduce((sum, e) => sum + usedLeaveDays(e.id, 'LOP', yr), 0);

  return (
    <>
      <PageHeader
        title="Leave Balances"
        subtitle={`Remaining balance for ${yr}. Rejected and cancelled requests never consume balance. Adjustments are audited.`}
      />
      <div className="stats">
        <StatCard label="Active employees" value={list.length} icon="users" />
        <StatCard
          label="Low balance (≤ 1 day)"
          value={lowBalanceCount}
          tone={lowBalanceCount ? 'warn' : 'ok'}
          icon="alert"
        />
        <StatCard label="Pending leave days" value={totalPending} tone="leave" icon="clock" />
        <StatCard label="LOP days taken" value={totalLop} icon="cal" />
      </div>
      <Card>
        <DataTable
          columns={[
            { l: 'Employee' },
            ...lts.map((l) => ({ l: `${l.code} left`, n: 1 })),
            { l: 'Pending', n: 1 },
            { l: 'LOP taken', n: 1 },
            { l: '' },
          ]}
          rows={list.map((e) => ({
            cells: [
              <Person employee={e} detail={e.code} />,
              ...lts.map((l) => {
                const b = leaveBalance(e.id, l.code);
                return (
                  <Fragment key={l.code}>
                    <b style={{ color: b <= 1 ? 'var(--bad)' : 'inherit' }}>{b}</b>{' '}
                    <small className="muted">/ {l.days}</small>
                  </Fragment>
                );
              }),
              lts.reduce((s, l) => s + pendingLeaveDays(e.id, l.code), 0),
              usedLeaveDays(e.id, 'LOP', yr),
              can('balAdj', user) ? (
                <div className="ra">
                  <button onClick={() => openBalanceAdjustment({ id: e.id })} className="btn sm gh">
                    Adjust
                  </button>
                </div>
              ) : null,
            ],
          }))}
          search="Search employee"
          tools={<DepartmentFilter />}
        />
      </Card>
    </>
  );
}
