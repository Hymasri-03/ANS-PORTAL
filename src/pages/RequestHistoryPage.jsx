import { cancelRequest, viewRequest } from '../actions/requests.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Approver, Badge, Card, PageHeader, RequestWhen, Tabs } from '../components/ui.jsx';
import { formatDateTime } from '../lib/utils.js';
import { requestLabel } from '../store/engine.js';
import { db, ui } from '../store/state.js';

export function RequestHistoryPage({ user }) {
  const f = ui.tab.hist || 'all';
  const all = [
    ...db.requests.filter((r) => r.empId === user.id),
    ...db.corrections.filter((c) => c.empId === user.id),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const list = f === 'all' ? all : all.filter((r) => r.status === f);
  return (
    <>
      <PageHeader
        title="Request History"
        subtitle="Every request with its decision, approver and timestamp."
      />
      <Card>
        <div className="tt">
          <Tabs
            name="hist"
            items={[
              ['all', `All (${all.length})`],
              ['pending', 'Pending'],
              ['approved', 'Approved'],
              ['rejected', 'Rejected'],
              ['cancelled', 'Cancelled'],
            ]}
            current={f}
          />
        </div>
        <DataTable
          columns={[
            { l: 'Type' },
            { l: 'When' },
            { l: 'Reason' },
            { l: 'Status' },
            { l: 'Approver & decision time' },
            { l: 'Remarks' },
            { l: '' },
          ]}
          rows={list.map((r) => ({
            cells: [
              <>
                <b>{requestLabel(r)}</b>
                <br />
                <small className="muted">Submitted {formatDateTime(r.createdAt)}</small>
              </>,
              <RequestWhen request={r} />,
              r.reason,
              <Badge status={r.status} />,
              <Approver request={r} />,
              r.decision ? r.decision.remarks : '',
              <div className="ra">
                <button onClick={() => viewRequest({ id: r.id })} className="btn sm gh">
                  Details
                </button>
                {r.status === 'pending' ? (
                  <button onClick={() => cancelRequest({ id: r.id })} className="btn sm bad">
                    Cancel
                  </button>
                ) : null}
              </div>,
            ],
          }))}
          empty="No requests here."
        />
      </Card>
    </>
  );
}
