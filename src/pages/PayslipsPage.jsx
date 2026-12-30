import { downloadPayslip, viewPayslip } from '../actions/payroll.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Icon } from '../components/Icon.jsx';
import { Card, PageHeader } from '../components/ui.jsx';
import { MONTHS, formatINR } from '../lib/utils.js';
import { netPay } from '../store/engine.js';
import { db } from '../store/state.js';

export function PayslipsPage({ user }) {
  const runs = db.payroll
    .filter((r) => r.status === 'published')
    .sort((a, b) => b.month.localeCompare(a.month));
  const rows = runs
    .map((r) => ({ r, l: r.lines.find((l) => l.empId === user.id) }))
    .filter((x) => x.l);
  return (
    <>
      <PageHeader
        title="My Payslips"
        subtitle="Only your own published payslips are visible here."
      />
      <Card>
        <DataTable
          columns={[
            { l: 'Month' },
            { l: 'Paid days', n: 1 },
            { l: 'Gross', n: 1 },
            { l: 'Deductions', n: 1 },
            { l: 'Net pay', n: 1 },
            { l: '' },
          ]}
          rows={rows.map(({ r, l }) => {
            const [y, m] = r.month.split('-');
            return {
              cells: [
                <b>
                  {MONTHS[m - 1]} {y}
                </b>,
                `${l.paid} / ${l.tw}`,
                formatINR(l.gross),
                formatINR(l.gross - netPay(l)),
                <b>{formatINR(netPay(l))}</b>,
                <div className="ra">
                  <button
                    onClick={() => downloadPayslip({ run: r.id, emp: user.id })}
                    className="btn sm"
                  >
                    <Icon name="down" size={16} />
                    PDF
                  </button>
                  <button
                    onClick={() => viewPayslip({ run: r.id, emp: user.id })}
                    className="btn sm gh"
                  >
                    <Icon name="eye" size={16} />
                    View
                  </button>
                </div>,
              ],
            };
          })}
          empty="No payslips published yet."
        />
      </Card>
    </>
  );
}
