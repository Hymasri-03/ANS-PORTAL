import { MONTHS, formatDate, formatINR } from '../lib/utils.js';
import { employeeById, netPay } from '../store/engine.js';

import logo from '../assets/logo-light.png';
export function Payslip({ run, line: l }) {
  const e = employeeById(l.empId);
  const [y, m] = run.month.split('-');
  const adj = l.adj.reduce((s, a) => s + a.amount, 0);
  return (
    <div className="pay">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '12px',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          marginBottom: '12px',
        }}
      >
        <div>
          <img
            className="slg"
            src={logo}
            alt="ANS Oceanverse Technologies"
            style={{ height: '34px', width: 'auto', display: 'block' }}
          />
          <small className="muted" style={{ display: 'block', marginTop: '4px' }}>
            ANS Oceanverse Technologies Pvt. Ltd.
          </small>
        </div>
        <div style={{ textAlign: 'right' }}>
          <b>
            Payslip · {MONTHS[m - 1]} {y}
          </b>
          <br />
          <small className="muted">
            {run.status === 'published' ? 'Published' : 'Draft — not released'}
          </small>
        </div>
      </div>
      <dl className="kv" style={{ marginBottom: '12px' }}>
        {[
          ['Employee', e.name],
          ['Employee ID', e.code],
          ['Designation', e.desig],
          ['Department', e.dept],
          ['Location', e.loc || 'Hyderabad'],
          ['Joined', formatDate(e.join)],
          ['Paid days', `${l.paid} of ${l.tw}`],
          ['Loss of pay days', l.lop || 0],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <table>
        <thead>
          <tr>
            <th>Earnings</th>
            <th className="n">Amount</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['Basic', l.earn.basic],
            ['House rent allowance', l.earn.hra],
            ['Conveyance', l.earn.conveyance],
            ['Special allowance', l.earn.special],
          ].map(([k, v]) => (
            <tr key={k}>
              <td>{k}</td>
              <td className="n">{formatINR(v)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Gross earnings</td>
            <td className="n">{formatINR(l.gross)}</td>
          </tr>
        </tfoot>
      </table>
      <table style={{ marginTop: '12px' }}>
        <thead>
          <tr>
            <th>{'Deductions & adjustments'}</th>
            <th className="n">Amount</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['Provident fund', l.ded.pf],
            ['ESI', l.ded.esi],
            ['Professional tax', l.ded.pt],
          ].map(([k, v]) => (
            <tr key={k}>
              <td>{k}</td>
              <td className="n">{formatINR(v)}</td>
            </tr>
          ))}
          {l.adj.map((a, index) => (
            <tr key={index}>
              <td>{a.label}</td>
              <td className="n">
                {a.amount > 0 ? '+' : '−'}
                {formatINR(Math.abs(a.amount))}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Total deductions</td>
            <td className="n">{formatINR(l.ded.pf + l.ded.esi + l.ded.pt - adj)}</td>
          </tr>
        </tfoot>
      </table>
      <div className="net">
        <span>Net pay</span>
        <b>{formatINR(netPay(l))}</b>
      </div>
      <p className="muted" style={{ fontSize: '12px', margin: '10px 0 0' }}>
        Computer-generated payslip from the ANS portal. Sample data.
      </p>
    </div>
  );
}
