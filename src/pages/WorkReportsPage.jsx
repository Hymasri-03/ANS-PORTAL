import { submitWorkReport } from '../actions/projects.jsx';
import { DataTable } from '../components/DataTable.jsx';
import { Form, FormError } from '../components/Form.jsx';
import { Icon } from '../components/Icon.jsx';
import { Card, PageHeader, Select } from '../components/ui.jsx';
import { formatDate, today } from '../lib/utils.js';
import { myProjects } from '../store/engine.js';
import { db } from '../store/state.js';

export function WorkReportsPage({ user }) {
  const ps = myProjects(user);
  const mine = db.reports
    .filter((r) => r.empId === user.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at));
  const T = today();
  return (
    <>
      <PageHeader
        title="Daily Work Reports"
        subtitle="Log what you worked on each day. Your project manager reviews these."
      />
      <div className="grid">
        <div className="c5">
          <Card title="Submit today’s report">
            <Form onSubmit={submitWorkReport}>
              <div className="fr">
                <label className="fld">
                  <span>Date</span>
                  <input type="date" name="date" defaultValue={T} max={T} required />
                </label>
                <label className="fld">
                  <span>Hours</span>
                  <input
                    type="number"
                    name="hours"
                    min="0.5"
                    max="14"
                    step="0.5"
                    defaultValue="8"
                    required
                  />
                </label>
              </div>
              <label className="fld">
                <span>Project</span>
                <Select
                  name="projectId"
                  options={
                    ps.length ? ps.map((p) => [p.id, p.name]) : [['', 'No project assigned']]
                  }
                />
              </label>
              <label className="fld">
                <span>Work done</span>
                <textarea name="summary" required placeholder="What did you complete today?" />
              </label>
              <label className="fld">
                <span>Blockers (optional)</span>
                <input type="text" name="blockers" placeholder="Anything stopping you?" />
              </label>
              <FormError />
              <button className="btn lg" type="submit" disabled={!ps.length}>
                <Icon name="check" />
                Submit report
              </button>
            </Form>
          </Card>
        </div>
        <div className="c7">
          <Card title="My reports">
            <DataTable
              columns={[{ l: 'Date' }, { l: 'Project' }, { l: 'Hours', n: 1 }, { l: 'Summary' }]}
              rows={mine.map((r) => ({
                cells: [
                  <span className="nowrap">{formatDate(r.date)}</span>,
                  (db.projects.find((p) => p.id === r.projectId) || {}).name,
                  r.hours,
                  <>
                    {r.summary}
                    {r.blockers ? (
                      <>
                        <br />
                        <small style={{ color: 'var(--bad)' }}>Blocker: {r.blockers}</small>
                      </>
                    ) : null}
                  </>,
                ],
              }))}
              empty="No reports yet."
            />
          </Card>
        </div>
      </div>
    </>
  );
}
