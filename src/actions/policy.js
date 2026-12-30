import { formatDate, nowISO, parseTime } from '../lib/utils.js';
import { can, currentUser } from '../store/engine.js';
import { toast } from '../store/overlay.js';
import { db } from '../store/state.js';
import { audit, commit } from '../store/store.js';

export function removeHoliday(d) {
  const h = db.policy.holidays.find((x) => x[0] === d.d);
  commit(() => {
    db.policy.holidays = db.policy.holidays.filter((x) => x[0] !== d.d);
    audit('Removed holiday', h ? h[1] : d.d, formatDate(d.d));
  });
  toast('Holiday removed');
}

export function addHoliday() {
  const f = document.querySelector('input[name=hd]').form;
  const d = f.hd.value,
    n = f.hn.value.trim();
  if (!d || !n) return toast('Enter a date and a name', 'bad');
  if (db.policy.holidays.some((x) => x[0] === d))
    return toast('A holiday already exists on that date', 'bad');
  commit(() => {
    db.policy.holidays.push([d, n]);
    audit('Added holiday', n, formatDate(d));
  });
  f.hd.value = '';
  f.hn.value = '';
  toast('Holiday added', 'ok');
}

export function submitPolicy(f) {
  const user = currentUser();
  if (!can('policy', user)) return;
  const P = db.policy;
  const wd = [...f.querySelectorAll('input[name=wd]:checked')].map((x) => +x.value);
  if (!wd.length) return toast('Select at least one working day', 'bad');
  const ss = parseTime(f.shiftStart.value),
    se = parseTime(f.shiftEnd.value);
  if (ss == null || se == null || se <= ss)
    return toast('Shift end must be after shift start', 'bad');
  const nv = {
    shiftStart: ss,
    shiftEnd: se,
    grace: +f.grace.value,
    breakMin: +f.breakMin.value,
    workDays: wd,
    permMaxMin: Math.round(+f.permMax.value * 60),
    permPerMonth: +f.permPer.value,
    wfhPerMonth: +f.wfhPer.value,
    adminScope: [f.adminScope.value],
    cofounderApprovals: f.cof.checked,
    slDocDays: +f.slDoc.value,
    pfRate: +f.pfRate.value,
    pfCeiling: +f.pfCeiling.value,
    esiRate: +f.esiRate.value,
    esiCeiling: +f.esiCeiling.value,
  };
  const ch = [];
  for (const k in nv) if (JSON.stringify(P[k]) !== JSON.stringify(nv[k])) ch.push(k);
  const lt = P.leaveTypes.map((l) =>
    l.days == null ? l : { ...l, days: +f['lt_' + l.code].value },
  );
  if (JSON.stringify(lt) !== JSON.stringify(P.leaveTypes)) ch.push('leaveTypes');
  if (!ch.length) return toast('No changes to save');
  commit(() => {
    Object.assign(P, nv);
    P.leaveTypes = lt;
    P.version++;
    db.policyVersions.push({
      version: P.version,
      at: nowISO(),
      by: user.id,
      changes: ch.join(', '),
    });
    audit('Updated policy', `Version ${P.version}`, `Changed: ${ch.join(', ')}`);
  });
  toast(`Policy saved as version ${db.policy.version}`, 'ok');
}
