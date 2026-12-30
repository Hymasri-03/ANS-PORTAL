import { openEmployeeDrawer, openNewEmployee } from '../actions/employees.jsx';
import { Person } from './Avatar.jsx';
import { DataTable } from './DataTable.jsx';
import { DepartmentFilter } from './DepartmentFilter.jsx';
import { Icon } from './Icon.jsx';
import { Badge, Card, DayBadge, PageHeader, Select, StatCard } from './ui.jsx';
import { formatDate, today } from '../lib/utils.js';
import { can, dayInfo, nameOf } from '../store/engine.js';
import { db, ui } from '../store/state.js';
import { setFilter } from '../store/store.js';

import { useState } from 'react';

export function EmployeeList({ user, records: rec }) {
  const T = today();
  const [desigFilter, setDesigFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const designations = [...new Set(db.employees.map((e) => e.desig).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );

  const activeCount = db.employees.filter((e) => e.status === 'Active').length;
  const noticeCount = db.employees.filter((e) => e.status === 'Notice period').length;
  const deptCount = new Set(db.employees.map((e) => e.dept)).size;

  let list = db.employees.slice();
  if (ui.dept) list = list.filter((e) => e.dept === ui.dept);
  if (desigFilter) list = list.filter((e) => e.desig === desigFilter);
  if (statusFilter) list = list.filter((e) => e.status === statusFilter);

  const hasFilters = Boolean(ui.dept || desigFilter || statusFilter);

  return (
    <>
      <PageHeader
        title={rec ? 'Employee Records' : 'Employee Directory'}
        subtitle={
          rec
            ? 'Add and edit approved employee information. Every change is recorded in the audit log.'
            : 'Search by employee name or ID. Filter by department, designation or status and inspect full profiles.'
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

      <div className="stats">
        <StatCard label="Total employees" value={db.employees.length} icon="users" />
        <StatCard label="Active" value={activeCount} tone="ok" icon="check" />
        <StatCard
          label="Notice period"
          value={noticeCount}
          tone={noticeCount ? 'warn' : ''}
          icon="clock"
        />
        <StatCard label="Departments" value={deptCount} icon="grid" />
      </div>

      <Card>
        <DataTable
          columns={[
            { l: 'Employee' },
            { l: 'Department & Designation' },
            { l: 'Reporting to' },
            { l: 'Contact' },
            { l: 'Joined' },
            { l: 'Status' },
            { l: 'Today' },
            { l: '' },
          ]}
          rows={list.map((e) => ({
            onClick: () => openEmployeeDrawer({ id: e.id }),
            cells: [
              <Person employee={e} detail={e.code} />,
              <>
                <b>{e.dept}</b>
                <br />
                <small className="muted">{e.desig}</small>
              </>,
              nameOf(e.mgr),
              <>
                <span className="nowrap">{e.email}</span>
                {e.phone ? (
                  <>
                    <br />
                    <small className="muted nowrap">{e.phone}</small>
                  </>
                ) : null}
              </>,
              <span className="nowrap">{formatDate(e.join)}</span>,
              <Badge status={e.status} />,
              <DayBadge day={dayInfo(e, T, T)} />,
              <div className="ra">
                <button
                  type="button"
                  className="btn sm gh"
                  onClick={(event) => {
                    event.stopPropagation();
                    openEmployeeDrawer({ id: e.id });
                  }}
                >
                  <Icon name="eye" size={15} />
                  View profile
                </button>
              </div>,
            ],
          }))}
          search="Search by name, ID, designation or email"
          empty="No employees match the selected filters."
          tools={
            <>
              <DepartmentFilter />
              <Select
                name="desig"
                options={[['', 'All designations'], ...designations]}
                value={desigFilter}
                onChange={(event) => setDesigFilter(event.target.value)}
                aria-label="Designation"
              />
              <Select
                name="empStatus"
                options={[['', 'All statuses'], 'Active', 'Notice period', 'Inactive']}
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Employment status"
              />
              {hasFilters && (
                <button
                  type="button"
                  className="btn sm gh"
                  onClick={() => {
                    setFilter('dept', '');
                    setDesigFilter('');
                    setStatusFilter('');
                  }}
                >
                  Clear filters
                </button>
              )}
            </>
          }
        />
      </Card>
    </>
  );
}
