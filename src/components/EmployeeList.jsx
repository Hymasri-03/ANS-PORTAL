import { openEmployeeDrawer, openNewEmployee } from '../actions/employees.jsx';
import { Person } from './Avatar.jsx';
import { DataTable } from './DataTable.jsx';
import { DepartmentFilter } from './DepartmentFilter.jsx';
import { Icon } from './Icon.jsx';
import { Badge, Card, DayBadge, PageHeader } from './ui.jsx';
import { formatDate, today } from '../lib/utils.js';
import { can, dayInfo, nameOf } from '../store/engine.js';
import { db, ui } from '../store/state.js';

export function EmployeeList({ user, records: rec }) {
  const T = today();
  let list = db.employees.slice();
  if (ui.dept) list = list.filter((e) => e.dept === ui.dept);
  return (
    <>
      <PageHeader
        title={rec ? 'Employee Records' : 'Employee Directory'}
        subtitle={
          rec
            ? 'Add and edit approved employee information. Every change is recorded in the audit log.'
            : 'Search by employee ID or name. Select an employee for profile, attendance, balances and request history.'
        }
        actions={
          rec || can('editEmp', user) ? (
            <button onClick={openNewEmployee} className="btn">
              <Icon name="plus" />
              Add employee
            </button>
          ) : null
        }
      />
      <Card>
        <DataTable
          columns={[
            { l: 'Employee' },
            { l: 'Department' },
            { l: 'Reporting to' },
            { l: 'Joined' },
            { l: 'Status' },
            { l: 'Today' },
          ]}
          rows={list.map((e) => ({
            onClick: () => openEmployeeDrawer({ id: e.id }),
            cells: [
              <Person employee={e} />,
              e.dept,
              nameOf(e.mgr),
              <span className="nowrap">{formatDate(e.join)}</span>,
              <Badge status={e.status} />,
              <DayBadge day={dayInfo(e, T, T)} />,
            ],
          }))}
          search="Search by name, ID, designation"
          tools={<DepartmentFilter />}
        />
      </Card>
    </>
  );
}
