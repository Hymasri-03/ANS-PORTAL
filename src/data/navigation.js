/* Side-menu items and page access for each role. */
import { db, ui } from '../store/state.js';

export const EMPLOYEE_MENU = [
  ['dashboard', 'Dashboard', 'home'],
  ['profile', 'My Profile', 'user'],
  ['attendance', 'Attendance', 'clock'],
  ['apply-leave', 'Leave Application', 'leave'],
  ['apply-permission', 'Permission Application', 'perm'],
  ['apply-wfh', 'WFH Application', 'wfh'],
  ['history', 'Request History', 'hist'],
  ['announcements', 'Announcements', 'mega'],
  ['my-projects', 'My Projects', 'proj'],
  ['work-reports', 'Daily Work Reports', 'report'],
  ['payslips', 'My Payslips', 'pay'],
  ['calendar', 'Calendar & Events', 'cal'],
  ['support', 'Help & Support', 'bell'],
  ['settings', 'Settings', 'cog'],
];

export const SELF_SERVICE_MENU = [
  ['dashboard', 'My Dashboard', 'home'],
  ['profile', 'My Profile', 'user'],
  ['attendance', 'My Attendance', 'clock'],
  ['apply-leave', 'Apply Leave', 'leave'],
  ['apply-permission', 'Apply Permission', 'perm'],
  ['apply-wfh', 'Apply WFH', 'wfh'],
  ['history', 'My Requests', 'hist'],
  ['announcements', 'Announcements', 'mega'],
  ['my-projects', 'My Projects', 'proj'],
  ['work-reports', 'My Work Reports', 'report'],
  ['payslips', 'My Payslips', 'pay'],
  ['calendar', 'Calendar & Events', 'cal'],
  ['support', 'Help & Support', 'bell'],
  ['settings', 'Settings', 'cog'],
];

export function menuFor(user) {
  const r = user.role;
  if (r === 'emp') return [['Employee Portal', EMPLOYEE_MENU]];
  if (r === 'pm')
    return [
      [
        'Project Portal',
        [
          ['pm-projects', 'Assigned Projects', 'proj'],
          ['team', 'Teams', 'users'],
          ['pm-tasks', 'Tasks', 'task'],
          ['team-reports', 'Daily Work Reports', 'report'],
          ['blockers', 'Blockers & Deadlines', 'flag'],
          ['announcements', 'Project Announcements', 'mega'],
        ],
      ],
      ['Employee Portal', SELF_SERVICE_MENU],
    ];
  if (r === 'hr')
    return [
      [
        'HR Portal',
        [
          ['hr', 'HR Overview', 'grid'],
          ['directory', 'Employee Directory', 'users'],
          ['org-attendance', 'Attendance', 'clock'],
          ['sessions', 'Login/Logout Records', 'door'],
          ['yearly', 'Yearly Attendance', 'cal'],
          ['q-leave', 'Leave Requests', 'leave'],
          ['q-permission', 'Permission Requests', 'perm'],
          ['q-wfh', 'WFH Requests', 'wfh'],
          ['q-correction', 'Attendance Corrections', 'edit'],
          ['balances', 'Leave Balances', 'chart'],
          ['payroll', 'Payroll', 'pay'],
          ['tickets', 'Help Desk', 'bell'],
          ['announcements', 'Announcements', 'mega'],
          ['reports', 'Reports', 'report'],
          ['policy', 'Policy Settings', 'cog'],
          ['audit', 'Audit Log', 'log'],
        ],
      ],
      ['Employee Portal', SELF_SERVICE_MENU],
    ];
  if (r === 'admin')
    return [
      [
        'Admin Portal',
        [
          ['admin', 'Admin Overview', 'grid'],
          ['records', 'Employee Records', 'users'],
          ['hr-access', 'HR Portal Access', 'shield'],
          ['org-attendance', 'Attendance Monitoring', 'clock'],
          ['sessions', 'Login/Logout Records', 'door'],
          ['on-leave', 'Employees on Leave', 'leave'],
          ['t-permission', 'Permission Tracker', 'perm'],
          ['t-wfh', 'WFH Tracker', 'wfh'],
          ['q-admin', 'Leave Approvals', 'check'],
          ['requirements', 'Requirements to Management', 'box'],
          ['announcements', 'Announcements', 'mega'],
          ['reports', 'Reports', 'report'],
          ['audit', 'Audit Log', 'log'],
        ],
      ],
      ['Employee Portal', SELF_SERVICE_MENU],
    ];
  if (r === 'gm')
    return [
      [
        'GM Dashboard',
        [
          ['ops', 'Operations Overview', 'grid'],
          ['org-attendance', 'Employee Attendance', 'clock'],
          ['monitor', 'HR / Admin Monitoring', 'shield'],
          ['oversight', 'Leave & Request Oversight', 'hist'],
          ['approvals', 'Approvals', 'check'],
          ['all-projects', 'Project Progress', 'proj'],
          ['requirements', 'Admin Requirements', 'box'],
          ['payroll', 'Payroll Verification', 'pay'],
          ['directory', 'Employee Directory', 'users'],
          ['yearly', 'Yearly Attendance', 'cal'],
          ['announcements', 'Announcements', 'mega'],
          ['reports', 'Reports', 'report'],
          ['audit', 'Audit Log', 'log'],
        ],
      ],
      ['Employee Portal', SELF_SERVICE_MENU],
    ];
  const ex = [
    ['exec', 'Executive Overview', 'grid'],
    ['directory', 'Employee Directory', 'users'],
    ['monitor', 'HR / Admin Monitoring', 'shield'],
    ['org-attendance', 'Attendance', 'clock'],
    ['approvals', 'Approvals', 'check'],
    ['oversight', 'All Requests', 'hist'],
    ['all-projects', 'Projects', 'proj'],
    ['requirements', 'Requirements', 'box'],
    ['payroll', r === 'ceo' ? 'Payroll Approval' : 'Payroll', 'pay'],
    ['yearly', 'Yearly Attendance', 'cal'],
    ['announcements', 'Announcements', 'mega'],
    ['reports', 'Reports', 'report'],
    ['audit', 'Audit Log', 'log'],
  ];
  if (r === 'ceo') ex.push(['policy', 'Policy Settings', 'cog']);
  return [
    [r === 'ceo' ? 'CEO Dashboard' : 'Co-Founder Dashboard', ex],
    [
      'Employee Portal',
      [
        ['profile', 'My Profile', 'user'],
        ['payslips', 'My Payslips', 'pay'],
        ['calendar', 'Calendar & Events', 'cal'],
        ['support', 'Help & Support', 'bell'],
        ['settings', 'Settings', 'cog'],
      ],
    ],
  ];
}

export const allowed = (user) => menuFor(user).flatMap((g) => g[1].map((i) => i[0]));

export function navCount(user, id, c) {
  return (
    {
      'q-leave': c.leave,
      'q-permission': c.permission,
      'q-wfh': c.wfh,
      'q-correction': c.correction,
      'q-admin': user.role === 'admin' ? c.all : 0,
      approvals: c.appr,
      payroll: c.pay,
      requirements: c.reqm,
      announcements: c.ann,
      tickets: user.role === 'hr' ? db.tickets.filter((t) => t.status === 'open').length : 0,
    }[id] || 0
  );
}

export function portalIndex(user, v) {
  const g = menuFor(user),
    has = (k) => g[k] && g[k][1].some((x) => x[0] === v);
  return has(ui.portal)
    ? ui.portal
    : Math.max(
        0,
        g.findIndex((_, k) => has(k)),
      );
}

export function pageTitle(user, id) {
  const g = menuFor(user),
    x = g[portalIndex(user, id)][1].find((k) => k[0] === id);
  return x ? x[1] : 'Portal';
}
