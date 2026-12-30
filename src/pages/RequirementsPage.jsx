import { openNewRequirement, openRequirementDecision } from '../actions/requirements.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Icon } from '../components/Icon.jsx';
import { Approver, Badge, Card, PageHeader } from '../components/ui.jsx';
import { formatDate, formatINR } from '../lib/utils.js';
import { can } from '../store/engine.js';
import { db } from '../store/state.js';

export function RequirementsPage({ user }) {
  const list = db.requirements.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const dec = can('reqDecide', user);
  return (
    <>
      <PageHeader
        title={user.role === 'admin' ? 'Requirements to Management' : 'Requirements'}
        subtitle="Operational needs with estimated cost, priority and documents, decided by management."
        actions={
          can('reqSubmit', user) ? (
            <button onClick={openNewRequirement} className="btn">
              <Icon name="plus" />
              New requirement
            </button>
          ) : null
        }
      />
      <Card>
        <DataTable
          columns={[
            { l: 'Requirement' },
            { l: 'Estimated cost', n: 1 },
            { l: 'Priority' },
            { l: 'Needed by' },
            { l: 'Status' },
            { l: 'Decision' },
            { l: '' },
          ]}
          rows={list.map((r) => ({
            cells: [
              <>
                <b>{r.title}</b>
                <br />
                <small className="muted">
                  {r.category}
                  {r.doc ? ' · 📎 ' + r.doc : ''}
                </small>
                <br />
                <small className="muted">{r.desc}</small>
              </>,
              formatINR(r.cost),
              <Badge
                status={r.priority === 'High' || r.priority === 'Critical' ? 'pending' : 'todo'}
                text={r.priority}
              />,
              <span className="nowrap">{formatDate(r.needBy)}</span>,
              <Badge status={r.status} />,
              <Approver request={{ ...r, routeTo: ['gm', 'ceo', 'cofounder'] }} />,
              dec && r.status !== 'approved' && r.status !== 'rejected' ? (
                <div className="ra">
                  <button
                    onClick={() => openRequirementDecision({ v: 'approved', id: r.id })}
                    className="btn sm ok"
                  >
                    Approve
                  </button>
                  {r.status !== 'on hold' ? (
                    <button
                      onClick={() => openRequirementDecision({ v: 'on hold', id: r.id })}
                      className="btn sm gh"
                    >
                      Hold
                    </button>
                  ) : null}
                  <button
                    onClick={() => openRequirementDecision({ v: 'rejected', id: r.id })}
                    className="btn sm bad"
                  >
                    Reject
                  </button>
                </div>
              ) : null,
            ],
          }))}
          search="Search requirements"
          empty="No requirements raised yet."
        />
      </Card>
    </>
  );
}
