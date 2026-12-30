import { submitEmployee } from '../actions/employees.jsx';
import { Form, FormError } from './Form.jsx';
import { Select } from './ui.jsx';
import { DEPARTMENTS, ROLES } from '../data/constants.js';
import { today } from '../lib/utils.js';
import { can, currentUser } from '../store/engine.js';
import { db } from '../store/state.js';

export function EmployeeForm({ employee: e }) {
  const user = currentUser();
  const isNew = !e;
  e = e || {
    name: '',
    dept: 'Engineering',
    desig: '',
    mgr: '',
    join: today(),
    status: 'Active',
    email: '',
    phone: '',
    role: 'emp',
    type: 'Full-time',
    loc: 'Hyderabad',
  };
  return (
    <Form onSubmit={submitEmployee} id="femp">
      <input type="hidden" name="id" defaultValue={isNew ? '' : e.id} />
      <div className="fsec">Personal &amp; Contact Details</div>
      <div className="fr">
        <label className="fld">
          <span>Full name</span>
          <input type="text" name="name" defaultValue={e.name} required />
        </label>
        <label className="fld">
          <span>Official email</span>
          <input type="email" name="email" defaultValue={e.email} required />
        </label>
        <label className="fld">
          <span>Phone</span>
          <input type="text" name="phone" defaultValue={e.phone} />
        </label>
        <label className="fld">
          <span>Joining date</span>
          <input type="date" name="join" defaultValue={e.join} required />
        </label>
      </div>
      <div className="fsec">Role &amp; Organization</div>
      <div className="fr">
        <label className="fld">
          <span>Department</span>
          <Select name="dept" options={DEPARTMENTS} defaultValue={e.dept} />
        </label>
        <label className="fld">
          <span>Designation</span>
          <input type="text" name="desig" defaultValue={e.desig} required />
        </label>
        <label className="fld">
          <span>Reporting manager</span>
          <Select
            name="mgr"
            options={[
              ['', '—'],
              ...db.employees
                .filter((x) => ['ceo', 'cofounder', 'gm', 'hr', 'admin', 'pm'].includes(x.role))
                .map((x) => [x.id, x.name + ' · ' + ROLES[x.role]]),
            ]}
            defaultValue={e.mgr || ''}
          />
        </label>
        <label className="fld">
          <span>Status</span>
          <Select
            name="status"
            options={['Active', 'Notice period', 'Inactive']}
            defaultValue={e.status}
          />
        </label>
        <label className="fld">
          <span>Employment type</span>
          <Select name="type" options={['Full-time', 'Contract', 'Intern']} defaultValue={e.type} />
        </label>
        <label className="fld">
          <span>
            Portal role{' '}
            {can('roleChange', user) ? null : <small>(only the CEO can change roles)</small>}
          </span>
          <Select
            name="role"
            options={Object.entries(ROLES)}
            defaultValue={e.role}
            disabled={!can('roleChange', user)}
          />
        </label>
      </div>
      <FormError />
      <small className="muted">
        {isNew
          ? 'An administrator-provisioned account is created; the employee sets a password via the reset link.'
          : 'Changes are written to the audit log with before and after values.'}
      </small>
    </Form>
  );
}
