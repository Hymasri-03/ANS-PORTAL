import { STORAGE_KEY } from '../data/constants.js';
import { migrate, seed } from '../data/seed.js';
import { createId, nowISO } from '../lib/utils.js';
import { currentUser, employeeById, resetCaches } from './engine.js';
import { bumpDataVersion, db, refresh, setDb, ui } from './state.js';

/* Saving, loading and changing the portal data. */
let saveTimer = 0;

function flush() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = 0;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* storage is full or blocked */
  }
}

export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 60);
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.v === 1 && saved.employees) return saved;
  } catch {
    /* nothing usable saved */
  }
  return null;
}

export function initStore() {
  const saved = load();
  if (saved) setDb(saved);
  else seed();
  migrate();
  if (db.session && !employeeById(db.session.uid)) db.session = null;
  save();
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush();
  });
}

/* Every change to saved data goes through commit(): change, clear caches, save, re-render. */
export function commit(change) {
  change();
  resetCaches();
  bumpDataVersion();
  save();
  refresh();
}

/* Pick up changes made in another browser tab, keeping this tab's sign-in. */
export function syncFromOtherTab(event) {
  if (event.key !== STORAGE_KEY || !event.newValue) return;
  try {
    const session = db.session;
    setDb(JSON.parse(event.newValue));
    migrate();
    db.session = session;
    resetCaches();
    refresh();
  } catch {
    /* ignore unreadable data */
  }
}

export function audit(action, target, details = '') {
  const user = currentUser();
  db.audit.push({
    id: createId(),
    at: nowISO(),
    by: user ? user.id : null,
    role: user ? user.role : null,
    action,
    target,
    details,
  });
}

export function notify(ids, text, link) {
  for (const to of new Set(ids)) {
    if (to) db.notifications.push({ id: createId(), to, text, link, at: nowISO(), read: false });
  }
}

export function setPref(key, value) {
  const user = currentUser();
  commit(() => {
    (db.prefs[user.id] = db.prefs[user.id] || {})[key] = value;
  });
}

const NUMBER_FILTERS = ['yr', 'dy'];
export function setFilter(key, value) {
  ui[key] = NUMBER_FILTERS.includes(key) ? Number(value) : key === 'date' ? value || null : value;
  refresh();
}
