import { allowed, menuFor } from '../data/navigation.js';
import { pad, toDateKey, today } from '../lib/utils.js';
import { currentUser, getPref } from '../store/engine.js';
import { db, refresh, ui } from '../store/state.js';
import { commit, save, setPref } from '../store/store.js';

export function goTo(d) {
  ui.pop = null;
  ui.nav = false;
  if (location.hash === '#' + d.to) refresh();
  else location.hash = d.to;
}

export function goToPage(d) {
  ui.pop = null;
  ui.nav = false;
  if (location.hash === '#' + d.to) refresh();
  else location.hash = d.to;
}

export function toggleNav() {
  if (innerWidth > 980) {
    setPref('slim', !getPref('slim'));
    return;
  }
  ui.nav = true;
  refresh();
}

export function closeNav() {
  ui.nav = false;
  refresh();
}

export function togglePopup(d) {
  ui.pop = ui.pop === d.p ? null : d.p;
  refresh();
}

export function setTab(d) {
  ui.tab[d.k] = d.v;
  refresh();
}

export function moveCalendar(d) {
  const T = today();
  if (d.n === '0') {
    ui.cal = T.slice(0, 7);
    ui.sel = T;
  } else {
    const [y, m] = (ui.cal || T.slice(0, 7)).split('-').map(Number);
    const x = new Date(y, m - 1 + Number(d.n), 1);
    ui.cal = `${x.getFullYear()}-${pad(x.getMonth() + 1)}`;
  }
  refresh();
}

export function pickDay(d) {
  ui.sel = d.d;
  refresh();
}

export function pickYearlyEmployee(d) {
  ui.emp = d.id;
  refresh();
  window.scrollTo({ top: 0 });
}

export function selectPayrollMonth(d) {
  ui.pay = d.m;
}

export function selectProject(d) {
  ui.proj = d.id;
}

export function openNotification(d) {
  const n = db.notifications.find((x) => x.id === d.id);
  if (!n) return;
  n.read = true;
  ui.pop = null;
  save();
  if (n.link && allowed(currentUser()).includes(n.link)) location.hash = n.link;
  refresh();
}

export function markAllNotificationsRead() {
  const user = currentUser();
  commit(() =>
    db.notifications.forEach((n) => {
      if (n.to === user.id) n.read = true;
    }),
  );
}

export function toggleNotificationRead(d) {
  const user = currentUser();
  const n = db.notifications.find((x) => x.id === d.id && x.to === user.id);
  if (!n) return;
  commit(() => {
    n.read = !n.read;
  });
}

export function clearNotification(d) {
  const user = currentUser();
  commit(() => {
    db.notifications = db.notifications.filter((x) => !(x.id === d.id && x.to === user.id));
  });
}

export function moveEventCalendar(d) {
  const T = today().slice(0, 7);
  if (d.n === '0') ui.ecal = T;
  else {
    const [y, m] = (ui.ecal || T).split('-').map(Number);
    ui.ecal = toDateKey(new Date(y, m - 1 + +d.n, 1)).slice(0, 7);
  }
  refresh();
}

export function openMonth(d) {
  ui.cal = d.m;
  ui.sel = null;
  location.hash = 'attendance';
}

export function setTheme(d) {
  return setPref('theme', d.t);
}

export function switchPortal(d) {
  const user = currentUser();
  if (!user) return;
  const g = menuFor(user)[+d.i];
  if (!g) return;
  ui.portal = +d.i;
  ui.nav = false;
  ui.pop = null;
  const v = g[1][0][0];
  if (location.hash === '#' + v) refresh();
  else location.hash = v;
}

export function toggleRequestsGroup() {
  ui.lrClosed = !ui.lrClosed;
  refresh();
}
