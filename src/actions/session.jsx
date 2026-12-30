import { ROLES, STORAGE_KEY } from '../data/constants.js';
import { allowed } from '../data/navigation.js';
import { migrate, seed } from '../data/seed.js';
import { createId, nowISO } from '../lib/utils.js';
import { currentUser, employeeById, getPref } from '../store/engine.js';
import { closeModal, openModal, toast } from '../store/overlay.js';
import { db, refresh, ui } from '../store/state.js';
import { save } from '../store/store.js';

export function demoSignIn(d) {
  return signIn(d.id);
}

export function signOut() {
  const user = currentUser();
  if (db.session) {
    const s = db.sessions.find((x) => x.id === db.session.sid);
    if (s) s.out = nowISO();
  }
  db.session = null;
  ui.pop = null;
  ui.nav = false;
  save();
  history.replaceState(null, '', '#');
  refresh();
  if (user) toast('Signed out. Your attendance was not changed.');
}

export function signIn(id) {
  const e = employeeById(id);
  if (!e) return;
  const sid = createId();
  db.sessions.push({
    id: sid,
    empId: id,
    in: nowISO(),
    out: null,
    device: /Mobi/.test(navigator.userAgent) ? 'Mobile · Browser' : 'Web · Browser',
  });
  db.session = { uid: id, sid };
  ui.pop = null;
  ui.portal = 0;
  save();
  {
    const st = getPref('start', e);
    history.replaceState(null, '', '#' + (allowed(e).includes(st) ? st : ''));
  }
  refresh();
  toast(`Signed in as ${e.name} (${ROLES[e.role]})`, 'ok');
}

export function openForgotPassword() {
  return openModal(
    'Reset your password',
    <>
      <p className="mt0">
        Password recovery sends a secure reset link to your work email once the portal is connected
        to Supabase Auth.
      </p>
      <p className="muted">
        For now, contact HR or Admin to reset your password. Accounts are created by administrators
        only.
      </p>
    </>,
    <button onClick={closeModal} className="btn">
      Got it
    </button>,
  );
}

export function openResetData() {
  return openModal(
    'Reset sample data?',
    <p className="mt0">
      This restores the original sample employees, requests, attendance and payroll in this browser.
      Anything you’ve submitted in this preview will be cleared.
    </p>,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button onClick={resetData} className="btn bad">
        Reset data
      </button>
    </>,
  );
}

export function resetData() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    ui.pop = null;
  }
  seed();
  migrate();
  save();
  closeModal();
  ui.pop = null;
  history.replaceState(null, '', '#');
  refresh();
  toast('Sample data restored', 'ok');
}

export function submitLogin(f, fail) {
  const em = f.email.value.trim().toLowerCase();
  if (!em || !f.pw.value) return fail('Enter your work email and password.');
  const e = db.employees.find((x) => x.email === em);
  if (!e) return fail('No account with that email. Accounts are created by HR or Admin.');
  if (e.status === 'Inactive') return fail('This account is inactive. Contact HR.');
  signIn(e.id);
}
