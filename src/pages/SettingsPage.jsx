import { setTheme } from '../actions/navigation.js';
import { openEditProfile } from '../actions/profile.jsx';
import { openForgotPassword, signOut } from '../actions/session.jsx';
import { Icon } from '../components/Icon.jsx';
import { Card, PageHeader } from '../components/ui.jsx';
import { getPref } from '../store/engine.js';

export function SettingsPage({ user }) {
  const cur = getPref('theme');
  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Your own preferences. They don’t affect anyone else."
      />
      <div className="grid">
        <div className="c6">
          <Card title="Appearance">
            <div className="thm" role="radiogroup" aria-label="Appearance">
              {[
                ['light', 'sun', 'Light', 'Always light'],
                ['dark', 'moon', 'Dark', 'Always dark'],
                ['auto', 'screen', 'Match device', 'Follows your phone or computer'],
              ].map(([t, i, l, n]) => (
                <button
                  key={t}
                  onClick={() => setTheme({ t: t })}
                  type="button"
                  role="radio"
                  aria-checked={cur === t}
                >
                  <Icon name={i} size={24} />
                  {l}
                  <small>{n}</small>
                </button>
              ))}
            </div>
          </Card>
        </div>
        <div className="c6">
          <Card title="Account">
            <p className="mt0">
              Signed in as <b>{user.email}</b>
            </p>
            <div className="btn-row">
              <button onClick={openEditProfile} className="btn gh">
                <Icon name="edit" />
                Edit profile
              </button>
              <button onClick={openForgotPassword} className="btn gh">
                <Icon name="lock" />
                Change password
              </button>
              <button onClick={signOut} className="btn bad">
                <Icon name="door" />
                Sign out
              </button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
