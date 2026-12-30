import { openNewRequirement, openRequirementDecision } from '../actions/requirements.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Icon } from '../components/Icon.jsx';
import { Approver, Badge, Card, PageHeader, Select, StatCard } from '../components/ui.jsx';
import { formatDate, formatDateTime, formatINR } from '../lib/utils.js';
import { can, nameOf } from '../store/engine.js';
import { closeModal, openModal } from '../store/overlay.js';
import { db } from '../store/state.js';

import { useState } from 'react';

function viewRequirement(r, dec) {
  openModal(
    r.title,
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <Badge status={r.status} />
        <Badge
          status={r.priority === 'High' || r.priority === 'Critical' ? 'pending' : 'todo'}
          text={`Priority: ${r.priority}`}
        />
      </div>
      <dl className="kv">
        {[
          ['Requirement ID', r.id],
          ['Category', r.category],
          ['Submitted by', nameOf(r.by)],
          ['Submitted on', formatDateTime(r.createdAt)],
          ['Estimated cost', formatINR(r.cost)],
          ['Needed by', formatDate(r.needBy)],
          ['Attachment', r.doc || 'None'],
          ['Assigned reviewers', 'GM / Co-Founder / CEO'],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <h4 style={{ margin: '16px 0 6px' }}>Description</h4>
      <p className="mt0">{r.desc}</p>
      {r.decision && (
        <>
          <h4 style={{ margin: '16px 0 6px' }}>Management Decision</h4>
          <p className="mt0">
            <b>{nameOf(r.decision.by)}</b> · {formatDateTime(r.decision.at)}
            {r.decision.remarks ? ` — ${r.decision.remarks}` : ''}
          </p>
        </>
      )}
    </>,
    <>
      {dec && r.status !== 'approved' && r.status !== 'rejected' && (
        <>
          <button
            type="button"
            onClick={() => openRequirementDecision({ v: 'approved', id: r.id })}
            className="btn ok"
          >
            Approve
          </button>
          {r.status !== 'on hold' && (
            <button
              type="button"
              onClick={() => openRequirementDecision({ v: 'on hold', id: r.id })}
              className="btn gh"
            >
              Hold
            </button>
          )}
          <button
            type="button"
            onClick={() => openRequirementDecision({ v: 'rejected', id: r.id })}
            className="btn bad"
          >
            Reject
          </button>
        </>
      )}
      <button type="button" onClick={closeModal} className="btn gh">
        Close
      </button>
    </>,
    { drawer: true },
  );
}

export function RequirementsPage({ user }) {
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const all = db.requirements.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  let list = all;
  if (statusFilter) list = list.filter((r) => r.status === statusFilter);
  if (priorityFilter) list = list.filter((r) => r.priority === priorityFilter);

  const dec = can('reqDecide', user);
  const pendingCount = all.filter((r) => r.status === 'pending').length;
  const approvedCount = all.filter((r) => r.status === 'approved').length;
  const holdRejCount = all.filter((r) => ['on hold', 'rejected'].includes(r.status)).length;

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

      <div className="stats">
        <StatCard label="Total requirements" value={all.length} icon="box" />
        <StatCard label="Pending review" value={pendingCount} tone="warn" icon="clock" />
        <StatCard label="Approved" value={approvedCount} tone="ok" icon="check" />
        <StatCard label="On hold / Rejected" value={holdRejCount} tone="bad" icon="flag" />
      </div>

      <Card>
        <DataTable
          columns={[
            { l: 'Requirement' },
            { l: 'Submitted By' },
            { l: 'Estimated cost', n: 1 },
            { l: 'Priority' },
            { l: 'Needed by' },
            { l: 'Status' },
            { l: 'Decision' },
            { l: '' },
          ]}
          rows={list.map((r) => ({
            onClick: () => viewRequirement(r, dec),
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
              <>
                {nameOf(r.by)}
                <br />
                <small className="muted">{formatDate(r.createdAt.slice(0, 10))}</small>
              </>,
              formatINR(r.cost),
              <Badge
                status={r.priority === 'High' || r.priority === 'Critical' ? 'pending' : 'todo'}
                text={r.priority}
              />,
              <span className="nowrap">{formatDate(r.needBy)}</span>,
              <Badge status={r.status} />,
              <Approver request={{ ...r, routeTo: ['gm', 'ceo', 'cofounder'] }} />,
              <div className="ra">
                {dec && r.status !== 'approved' && r.status !== 'rejected' ? (
                  <>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openRequirementDecision({ v: 'approved', id: r.id });
                      }}
                      className="btn sm ok"
                    >
                      Approve
                    </button>
                    {r.status !== 'on hold' ? (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          openRequirementDecision({ v: 'on hold', id: r.id });
                        }}
                        className="btn sm gh"
                      >
                        Hold
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openRequirementDecision({ v: 'rejected', id: r.id });
                      }}
                      className="btn sm bad"
                    >
                      Reject
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    viewRequirement(r, dec);
                  }}
                  className="btn sm gh"
                >
                  Details
                </button>
              </div>,
            ],
          }))}
          search="Search requirements"
          tools={
            <>
              <Select
                name="rqStatus"
                options={[
                  ['', 'All statuses'],
                  ['pending', 'Pending'],
                  ['approved', 'Approved'],
                  ['on hold', 'On hold'],
                  ['rejected', 'Rejected'],
                ]}
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Status"
              />
              <Select
                name="rqPriority"
                options={[['', 'All priorities'], 'Critical', 'High', 'Medium', 'Low']}
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value)}
                aria-label="Priority"
              />
            </>
          }
          empty="No requirements match the selected filters."
        />
      </Card>
    </>
  );
}
