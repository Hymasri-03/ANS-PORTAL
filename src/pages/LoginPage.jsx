import { demoSignIn, openForgotPassword, openResetData, submitLogin } from '../actions/session.jsx';
import { Avatar } from '../components/Avatar.jsx';
import { Form, FormError } from '../components/Form.jsx';
import { PlexusCanvas } from '../components/Globe.jsx';
import { Icon } from '../components/Icon.jsx';
import { ROLES } from '../data/constants.js';
import { today } from '../lib/utils.js';
import { employeeById } from '../store/engine.js';

import logo from '../assets/logo-login.png';
export function LoginPage() {
  const demo = [
    ['e1001', 'ceo'],
    ['e1002', 'cofounder'],
    ['e1003', 'gm'],
    ['e1004', 'hr'],
    ['e1006', 'admin'],
    ['e1009', 'pm'],
    ['e1012', 'emp'],
  ];
  return (
    <div className="login">
      <div className="lp">
        <PlexusCanvas />
        <div>
          <span className="lg">
            <img src={logo} alt="ANS Oceanverse Technologies — Innovate, Build, Connect, Grow" />
          </span>
        </div>
        <div>
          <h1>{'Employee & Management Portal'}</h1>
          <p>
            One sign-in for attendance, requests, approvals, payroll and projects — each person sees
            the desk for their role.
          </p>
          <ul>
            {[
              ['clock', 'Check in and out separately from portal sign-in'],
              ['check', 'Leave, permission and WFH approvals with a full trail'],
              ['pay', 'Payroll: HR prepares → GM verifies → CEO approves'],
              ['shield', 'Role-based access for all seven roles'],
            ].map(([i, t]) => (
              <li key={i}>
                <i>
                  <Icon name={i} size={16} />
                </i>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <small style={{ color: '#9fb3e6' }}>
          © {today().slice(0, 4)} ANS Oceanverse Technologies Pvt. Ltd.
        </small>
      </div>
      <div className="rp">
        <div className="lf">
          <h2>Sign in</h2>
          <p>Use the account provided by HR or Admin. There is no self-registration.</p>
          <Form onSubmit={submitLogin}>
            <label className="fld">
              <span>Work email</span>
              <input
                type="email"
                name="email"
                autoComplete="username"
                placeholder="name@ansoceanverse.com"
                required
              />
            </label>
            <label className="fld">
              <span>Password</span>
              <input type="password" name="pw" autoComplete="current-password" required />
            </label>
            <FormError />
            <button className="btn lg" type="submit" style={{ width: '100%' }}>
              Sign in
            </button>
          </Form>
          <div style={{ marginTop: '12px', textAlign: 'center' }}>
            <button onClick={openForgotPassword} className="lnk">
              Forgot password?
            </button>
          </div>
          <div className="demo">
            <h3>Demo sign-in</h3>
            <p>
              This preview runs on sample data. Pick a role to explore its dashboard — any password
              works above for these emails.
            </p>
            <div className="tiles">
              {demo.map(([id, r]) => {
                const e = employeeById(id);
                return (
                  <button key={id} onClick={() => demoSignIn({ id: id })} className="tile">
                    <Avatar employee={e} size={34} />
                    <span>
                      <b>{ROLES[r]}</b>
                      <small>{e.name}</small>
                    </span>
                  </button>
                );
              })}
            </div>
            <p style={{ margin: '14px 0 0', textAlign: 'center' }}>
              <button onClick={openResetData} className="lnk">
                Reset sample data
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
