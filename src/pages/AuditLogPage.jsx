import { DataTable } from '../components/DataTable.jsx';
import { Card, PageHeader } from '../components/ui.jsx';
import { ROLES } from '../data/constants.js';
import { formatDateTime } from '../lib/utils.js';
import { nameOf } from '../store/engine.js';
import { db } from '../store/state.js';

export function AuditLogPage() {
  const list = db.audit.slice().reverse();
  return (
    <>
      <PageHeader
        title="Audit Log"
        subtitle="Sensitive edits, approvals, overrides, payroll transitions and policy changes. Entries cannot be edited."
      />
      <Card>
        <DataTable
          columns={[
            { l: 'When' },
            { l: 'By' },
            { l: 'Role' },
            { l: 'Action' },
            { l: 'Target' },
            { l: 'Details' },
          ]}
          rows={list.map((a) => ({
            cells: [
              <span className="nowrap">{formatDateTime(a.at)}</span>,
              nameOf(a.by),
              ROLES[a.role] || '—',
              <b>{a.action}</b>,
              a.target,
              a.details,
            ],
          }))}
          search="Search the audit log"
          empty="No audit entries yet."
        />
      </Card>
    </>
  );
}
