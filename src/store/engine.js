/* Business rules: attendance, leave balances, approvals and payroll. */
import { DEMO_IDS, PERMISSIONS, REQUEST_TYPES } from '../data/constants.js';
import {
  MONTHS_SHORT,
  addDays,
  createRng,
  formatDay,
  hash,
  nowMinutes,
  pad,
  parseDate,
  today,
} from '../lib/utils.js';
import { db } from './state.js';

export let indexCache = null;

export let holidayCache = null;

export const employeeById = (id) => db.employees.find((e) => e.id === id);

export const currentUser = () => db.session && employeeById(db.session.uid);

export const nameOf = (id) => {
  const e = employeeById(id);
  return e ? e.name : '—';
};

export function holidayMap() {
  if (!holidayCache) holidayCache = new Map(db.policy.holidays);
  return holidayCache;
}

export const isWorkday = (ds) =>
  db.policy.workDays.includes(parseDate(ds).getDay()) && !holidayMap().has(ds);

export function countWorkdays(a, b) {
  let n = 0;
  for (let d = a; d <= b; d = addDays(d, 1)) if (isWorkday(d)) n++;
  return n;
}

export function resetCaches() {
  indexCache = null;
  holidayCache = null;
  dayCache.clear();
  yearCache.clear();
}

export function approvedIndex() {
  if (indexCache) return indexCache;
  indexCache = {};
  for (const r of db.requests) {
    if (r.status !== 'approved') continue;
    (indexCache[r.empId] || (indexCache[r.empId] = { leave: [], wfh: [], permission: [] }))[
      r.type
    ].push(r);
  }
  return indexCache;
}

export function approvedRequestOn(eid, ds, type) {
  const x = approvedIndex()[eid];
  if (!x) return null;
  for (const r of x[type]) {
    if (type === 'permission' ? r.date === ds : ds >= r.from && ds <= r.to) return r;
  }
  return null;
}

export function sampleTimes(e, ds) {
  const r = createRng(hash(e.id + ds));
  const a = r(),
    b = r(),
    c = r();
  if (a < 0.022) return null;
  return { in: 526 + Math.floor(b * b * b * b * b * 70), out: 1072 + Math.floor(c * 96) };
}

export const dayCache = new Map();

export function dayInfo(e, ds, T = today()) {
  const mk = e.id + ds + T;
  let c = dayCache.get(mk);
  if (c) return c;
  c = computeDay(e, ds, T);
  dayCache.set(mk, c);
  return c;
}

export function computeDay(e, ds, T) {
  const r = { ds };
  if (ds < e.join || e.status === 'Inactive') return { ...r, status: 'na' };
  const ov = db.att[e.id + '|' + ds];
  const hn = holidayMap().get(ds);
  const wk = db.policy.workDays.includes(parseDate(ds).getDay());
  if ((hn || !wk) && !ov) return { ...r, status: hn ? 'holiday' : 'weekoff', note: hn };
  const lv = approvedRequestOn(e.id, ds, 'leave');
  if (lv && !lv.half) return { ...r, status: 'leave', leaveType: lv.leaveType, req: lv };
  const wf = approvedRequestOn(e.id, ds, 'wfh');
  if (ds > T) return { ...r, status: wf ? 'wfh-planned' : 'future' };
  let inn = null,
    out = null;
  if (ov) {
    inn = ov.in;
    out = ov.out;
  } else if (!(DEMO_IDS.has(e.id) && ds === T && db.session && db.session.uid === e.id)) {
    const g = sampleTimes(e, ds);
    if (g) {
      inn = g.in;
      out = g.out;
      if (ds === T) {
        const n = nowMinutes();
        if (n < inn) {
          inn = null;
          out = null;
        } else if (n < out) out = null;
      }
    }
  }
  const pm = approvedRequestOn(e.id, ds, 'permission');
  Object.assign(r, {
    in: inn,
    out,
    perm: pm,
    half: lv && lv.half ? lv : null,
    corrected: !!(ov && ov.src === 'correction'),
    orig: ov && ov.orig,
    extra: !!(hn || !wk),
  });
  const P = db.policy;
  if (inn != null) {
    r.status = wf ? 'wfh' : 'present';
    r.late =
      inn > P.shiftStart + P.grace &&
      !(pm && pm.fromT <= P.shiftStart + P.grace && inn <= pm.toT + P.grace) &&
      !(lv && lv.half);
    r.early =
      out != null &&
      out < P.shiftEnd &&
      !(pm && pm.toT >= P.shiftEnd && out >= pm.fromT - P.grace) &&
      !(lv && lv.half);
    if (ov && ov.breaks && ov.breaks.length) {
      r.breaks = ov.breaks;
      r.gap = breakMinutes(ov);
    }
    r.worked =
      out != null ? out - inn - (r.gap || 0) : ds === T ? nowMinutes() - inn - (r.gap || 0) : null;
  } else if (wf) r.status = 'wfh';
  else if (ds === T) r.status = nowMinutes() > P.shiftStart + P.grace ? 'absent' : 'notyet';
  else r.status = 'absent';
  if (ds === T && r.status === 'absent') r.pendingToday = true;
  return r;
}

export const breakMinutes = (ov) =>
  ov && ov.breaks ? ov.breaks.reduce((t, b) => t + Math.max(0, b.in - b.out), 0) : 0;

export const spans = (i) => {
  const o = [];
  let a = i.in;
  for (const b of i.breaks || []) {
    o.push([a, b.out]);
    a = b.in;
  }
  o.push([a, i.out]);
  return o;
};

export const statusKey = (i) => (i.status === 'present' && i.late ? 'late' : i.status);

export function usedLeaveDays(eid, code, yr) {
  let n = 0;
  for (const r of db.requests)
    if (
      r.empId === eid &&
      r.type === 'leave' &&
      r.status === 'approved' &&
      r.leaveType === code &&
      r.from.slice(0, 4) === yr
    )
      n += r.days;
  return n;
}

export function pendingLeaveDays(eid, code) {
  let n = 0;
  for (const r of db.requests)
    if (r.empId === eid && r.type === 'leave' && r.status === 'pending' && r.leaveType === code)
      n += r.days;
  return n;
}

export function leaveBalance(eid, code, yr = today().slice(0, 4)) {
  const lt = db.policy.leaveTypes.find((l) => l.code === code);
  if (!lt || lt.days == null) return null;
  const adj = db.balAdj
    .filter((a) => a.empId === eid && a.code === code)
    .reduce((s, a) => s + a.days, 0);
  return lt.days + adj - usedLeaveDays(eid, code, yr);
}

export function approverRolesFor(e) {
  if (e.role === 'hr') return ['gm', 'ceo', 'cofounder'];
  if (e.role === 'admin') return ['hr'];
  if (['ceo', 'cofounder', 'gm'].includes(e.role))
    return e.role === 'gm' ? ['ceo', 'cofounder'] : ['ceo'];
  if (db.policy.adminScope.includes(e.dept)) return ['admin'];
  return ['hr'];
}

export function canDecide(user, r) {
  if (!user || r.empId === user.id || r.status !== 'pending') return false;
  if (user.role === 'cofounder' && !db.policy.cofounderApprovals) return false;
  return r.routeTo.includes(user.role);
}

export const can = (k, u = currentUser()) => !!u && PERMISSIONS[k].includes(u.role);

export const roleHolders = (roles) =>
  db.employees.filter((e) => roles.includes(e.role) && e.status !== 'Inactive').map((e) => e.id);

export const yearCache = new Map();

export const professionalTax = (g) => {
  for (const [lim, amt] of db.policy.ptSlabs) if (g <= lim) return amt;
  return 0;
};

export function calcPayLine(e, month) {
  const s = db.salary[e.id];
  if (!s) return null;
  const [y, m] = month.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  let tw = 0,
    wd = 0,
    lop = 0;
  const T = today();
  for (let d = 1; d <= n; d++) {
    const ds = `${y}-${pad(m)}-${pad(d)}`;
    if (!isWorkday(ds)) continue;
    tw++;
    if (ds < e.join || ds > T) continue;
    wd++;
    const i = dayInfo(e, ds, T);
    if (i.status === 'absent') lop++;
    else if (i.status === 'leave' && i.leaveType === 'LOP') lop++;
    if (i.half && i.half.leaveType === 'LOP') lop += 0.5;
  }
  const notJoined = tw - wd;
  const paid = Math.max(0, tw - notJoined - lop);
  const ratio = tw ? paid / tw : 0;
  const earn = {
    basic: Math.round(s.basic * ratio),
    hra: Math.round(s.hra * ratio),
    conveyance: Math.round(s.conveyance * ratio),
    special: Math.round(s.special * ratio),
  };
  const gross = earn.basic + earn.hra + earn.conveyance + earn.special;
  const P = db.policy;
  const full = s.basic + s.hra + s.conveyance + s.special;
  const ded = {
    pf: s.pf ? Math.round((Math.min(earn.basic, P.pfCeiling) * P.pfRate) / 100) : 0,
    esi: s.esi && full <= P.esiCeiling ? Math.ceil((gross * P.esiRate) / 100) : 0,
    pt: s.pt ? professionalTax(gross) : 0,
  };
  return {
    empId: e.id,
    tw,
    paid: +paid.toFixed(1),
    lop,
    earn,
    gross,
    ded,
    adj: [],
    net: gross - ded.pf - ded.esi - ded.pt,
  };
}

export function calcPayrollRun(month) {
  return db.employees
    .filter((e) => e.status !== 'Inactive' && e.join <= month + '-31')
    .map((e) => calcPayLine(e, month))
    .filter(Boolean);
}

export const netPay = (l) =>
  l.gross - l.ded.pf - l.ded.esi - l.ded.pt + l.adj.reduce((s, a) => s + a.amount, 0);

export function myQueue(user, types) {
  const out = [];
  for (const r of db.requests) if (types.includes(r.type) && canDecide(user, r)) out.push(r);
  if (types.includes('correction'))
    for (const c of db.corrections) if (canDecide(user, c)) out.push(c);
  return out;
}

export function counts(user) {
  const c = {};
  const q = myQueue(user, ['leave', 'permission', 'wfh', 'correction']);
  c.leave = q.filter((r) => r.type === 'leave').length;
  c.permission = q.filter((r) => r.type === 'permission').length;
  c.wfh = q.filter((r) => r.type === 'wfh').length;
  c.correction = q.filter((r) => r.type === 'correction').length;
  c.all = q.length;
  c.reqm = can('reqDecide', user)
    ? db.requirements.filter((r) => r.status === 'pending').length
    : 0;
  const pr = db.payroll.find(
    (r) =>
      (user.role === 'gm' && r.status === 'prepared') ||
      (db.policy.payrollFinal.includes(user.role) && r.status === 'verified') ||
      (user.role === 'hr' && r.status === 'returned'),
  );
  c.pay = pr ? 1 : 0;
  c.appr = ['ceo', 'cofounder', 'gm'].includes(user.role) ? c.all + c.reqm + c.pay : 0;
  c.notif = db.notifications.filter((n) => n.to === user.id && !n.read).length;
  c.ann = db.announcements.filter(
    (a) => canSeeAnnouncement(user, a) && !(db.reads[a.id] || []).includes(user.id),
  ).length;
  return c;
}

export function myProjects(user) {
  return db.projects.filter((p) => p.members.includes(user.id) || p.pmId === user.id);
}

export const canSeeAnnouncement = (user, a) =>
  a.scope === 'company' ||
  myProjects(user).some((p) => p.id === a.projectId) ||
  ['ceo', 'cofounder', 'gm', 'hr', 'admin'].includes(user.role);

export const requestLabel = (r) =>
  r.type === 'leave'
    ? (db.policy.leaveTypes.find((l) => l.code === r.leaveType) || { name: r.leaveType }).name
    : REQUEST_TYPES[r.type];

export function monthSummary(user, y, m, T) {
  let c = { present: 0, late: 0, absent: 0, leave: 0, wfh: 0, hol: 0 };
  const n = new Date(y, m + 1, 0).getDate();
  for (let d = 1; d <= n; d++) {
    const ds = `${y}-${pad(m + 1)}-${pad(d)}`;
    if (ds > T) break;
    const i = dayInfo(user, ds, T);
    if (i.status === 'present') {
      c.present++;
      if (i.late) c.late++;
    } else if (i.status === 'absent' && !i.pendingToday) c.absent++;
    else if (i.status === 'leave') c.leave++;
    else if (i.status === 'wfh') c.wfh++;
    else if (i.status === 'holiday') c.hol++;
  }
  return c;
}

export function todayOrg(T) {
  const act = db.employees.filter((e) => e.status !== 'Inactive' && e.join <= T);
  const o = {
    total: act.length,
    present: 0,
    absent: 0,
    leave: 0,
    wfh: 0,
    perm: 0,
    late: 0,
    notyet: 0,
    off: 0,
    list: {},
  };
  for (const e of act) {
    const i = dayInfo(e, T, T);
    o.list[e.id] = i;
    if (i.status === 'present') {
      o.present++;
      if (i.late) o.late++;
    } else if (i.status === 'absent') o.absent++;
    else if (i.status === 'leave') o.leave++;
    else if (i.status === 'wfh') o.wfh++;
    else if (i.status === 'notyet') o.notyet++;
    else o.off++;
    if (i.perm) o.perm++;
  }
  return o;
}

export function trend(days = 7) {
  const T = today();
  const out = [];
  let d = T;
  while (out.length < days) {
    if (isWorkday(d)) out.unshift(d);
    d = addDays(d, -1);
  }
  return out.map((ds) => {
    let p = 0,
      n = 0;
    for (const e of db.employees) {
      if (e.status === 'Inactive' || e.join > ds) continue;
      n++;
      const i = dayInfo(e, ds, T);
      if (['present', 'wfh'].includes(i.status)) p++;
    }
    return [formatDay(ds), n ? Math.round((p / n) * 100) : 0];
  });
}

export function payrollMonths() {
  const T = today();
  const d = parseDate(T);
  d.setDate(1);
  const out = [];
  for (let i = 0; i < 5; i++) {
    const x = new Date(d);
    x.setMonth(d.getMonth() - i);
    out.push(`${x.getFullYear()}-${pad(x.getMonth() + 1)}`);
  }
  return out;
}

export const pmProjects = (user) => db.projects.filter((p) => p.pmId === user.id);

export const photoOf = (id) => db.photos && db.photos[id];

export const getPref = (k, u = currentUser()) => {
  const p = u && db.prefs[u.id];
  return p && p[k] != null ? p[k] : { slim: false, theme: 'auto' }[k];
};

export const nextWorkday = (n) => {
  let d = today();
  while (n > 0) {
    d = addDays(d, 1);
    if (isWorkday(d)) n--;
  }
  return d;
};

export const permissionsLeft = (id) => {
  const m = today().slice(0, 7);
  return Math.max(
    0,
    db.policy.permPerMonth -
      db.requests.filter(
        (r) =>
          r.empId === id &&
          r.type === 'permission' &&
          r.status === 'approved' &&
          r.date.slice(0, 7) === m,
      ).length,
  );
};

export const wfhUsed = (id, m) =>
  db.requests
    .filter(
      (r) =>
        r.empId === id && r.type === 'wfh' && r.status === 'approved' && r.from.slice(0, 7) === m,
    )
    .reduce((s, r) => s + r.days, 0);

export const wfhLeft = (id) =>
  Math.max(0, db.policy.wfhPerMonth - wfhUsed(id, today().slice(0, 7)));

export const attendanceRate = (c) => {
  const n = c.present + c.wfh + c.absent;
  return n ? Math.round(((c.present + c.wfh) / n) * 100) : null;
};

export const yearRates = (user, y) => {
  const T = today();
  return MONTHS_SHORT.map((m, i) => attendanceRate(monthSummary(user, y, i, T)));
};

export const projectProgress = (p) => {
  const t = db.tasks.filter((x) => x.projectId === p.id);
  return t.length ? Math.round((t.filter((x) => x.status === 'done').length / t.length) * 100) : 0;
};

export const canSeeEvent = (user, e) =>
  e.scope === 'company' || myProjects(user).some((p) => p.id === e.projectId) || e.by === user.id;

export const upcomingEvents = (user) =>
  db.events
    .filter(
      (e) =>
        canSeeEvent(user, e) && (e.date > today() || (e.date === today() && e.to > nowMinutes())),
    )
    .sort((a, b) => a.date.localeCompare(b.date) || a.from - b.from);

export const nextHoliday = () =>
  db.policy.holidays.filter((h) => h[0] >= today()).sort((a, b) => a[0].localeCompare(b[0]))[0];

export const publishedPayslips = (user) =>
  db.payroll
    .filter((r) => r.status === 'published' && r.lines.some((l) => l.empId === user.id))
    .sort((a, b) => b.month.localeCompare(a.month));
