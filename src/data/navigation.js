/* Side-menu portals, navigation groups, and page access for each role. */
import { db, ui } from '../store/state.js';

export const REQUEST_PAGES = ['apply-leave', 'apply-permission', 'apply-wfh', 'history'];

export const EMPLOYEE_GROUPS = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      ['dashboard', 'Dashboard', 'home'],
      ['profile', 'My Profile', 'user'],
    ],
  },
  {
    id: 'time-leave',
    label: 'Time & Leave',
    items: [
      ['attendance', 'Attendance', 'clock'],
      {
        id: 'leave-requests',
        label: 'Leave & Requests',
        icon: 'cal',
        collapsible: true,
        items: [
          ['apply-leave', 'Leave Application', 'leave'],
          ['apply-permission', 'Permission Application', 'perm'],
          ['apply-wfh', 'WFH Application', 'wfh'],
          ['history', 'Request History', 'hist'],
        ],
      },
    ],
  },
  {
    id: 'work-pay',
    label: 'Work & Pay',
    items: [
      ['my-projects', 'My Projects', 'proj'],
      ['work-reports', 'Daily Work Reports', 'report'],
      ['payslips', 'My Payslips', 'pay'],
    ],
  },
  {
    id: 'company-account',
    label: 'Company & Account',
    items: [
      ['announcements', 'Announcements', 'mega'],
      ['calendar', 'Calendar & Events', 'cal'],
      ['support', 'Help & Support', 'bell'],
      ['settings', 'Settings', 'cog'],
    ],
  },
];

export const SELF_SERVICE_GROUPS = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      ['dashboard', 'My Dashboard', 'home'],
      ['profile', 'My Profile', 'user'],
    ],
  },
  {
    id: 'time-leave',
    label: 'Time & Leave',
    items: [
      ['attendance', 'My Attendance', 'clock'],
      {
        id: 'leave-requests',
        label: 'Leave & Requests',
        icon: 'cal',
        collapsible: true,
        items: [
          ['apply-leave', 'Apply Leave', 'leave'],
          ['apply-permission', 'Apply Permission', 'perm'],
          ['apply-wfh', 'Apply WFH', 'wfh'],
          ['history', 'My Requests', 'hist'],
        ],
      },
    ],
  },
  {
    id: 'work-pay',
    label: 'Work & Pay',
    items: [
      ['my-projects', 'My Projects', 'proj'],
      ['work-reports', 'My Work Reports', 'report'],
      ['payslips', 'My Payslips', 'pay'],
    ],
  },
  {
    id: 'account-support',
    label: 'Account & Support',
    items: [
      ['calendar', 'Calendar & Events', 'cal'],
      ['support', 'Help & Support', 'bell'],
      ['settings', 'Settings', 'cog'],
    ],
  },
];

const EXEC_SELF_SERVICE_GROUPS = [
  {
    id: 'personal-pay',
    label: 'Personal & Pay',
    items: [
      ['profile', 'My Profile', 'user'],
      ['payslips', 'My Payslips', 'pay'],
    ],
  },
  {
    id: 'account-support',
    label: 'Account & Support',
    items: [
      ['calendar', 'Calendar & Events', 'cal'],
      ['support', 'Help & Support', 'bell'],
      ['settings', 'Settings', 'cog'],
    ],
  },
];

function flattenGroups(groups) {
  const out = [];
  for (const group of groups) {
    for (const entry of group.items) {
      if (Array.isArray(entry)) out.push(entry);
      else out.push(...entry.items);
    }
  }
  return out;
}

export const EMPLOYEE_MENU = flattenGroups(EMPLOYEE_GROUPS);
export const SELF_SERVICE_MENU = flattenGroups(SELF_SERVICE_GROUPS);

function employeePortal(groups) {
  return {
    id: 'employee-portal',
    name: 'Employee Portal',
    kind: 'self-service',
    badge: 'Self-Service',
    icon: 'user',
    groups,
  };
}

/** Returns structured portals and navigation groups permitted for the user's role. */
export function portalGroupsFor(user) {
  const r = user.role;
  if (r === 'emp') return [employeePortal(EMPLOYEE_GROUPS)];

  if (r === 'pm') {
    return [
      {
        id: 'project-portal',
        name: 'Project Portal',
        kind: 'management',
        badge: 'Management',
        icon: 'proj',
        groups: [
          {
            id: 'projects-team',
            label: 'Projects & Team',
            items: [
              ['pm-projects', 'Assigned Projects', 'proj'],
              ['team', 'Teams', 'users'],
            ],
          },
          {
            id: 'execution',
            label: 'Execution',
            items: [
              ['pm-tasks', 'Tasks', 'task'],
              ['team-reports', 'Daily Work Reports', 'report'],
              ['blockers', 'Blockers & Deadlines', 'flag'],
            ],
          },
          {
            id: 'communication',
            label: 'Communication',
            items: [['announcements', 'Project Announcements', 'mega']],
          },
        ],
      },
      employeePortal(SELF_SERVICE_GROUPS),
    ];
  }

  if (r === 'hr') {
    return [
      {
        id: 'hr-portal',
        name: 'HR Portal',
        kind: 'management',
        badge: 'Management',
        icon: 'users',
        groups: [
          {
            id: 'overview',
            label: 'Overview',
            items: [
              ['hr', 'HR Overview', 'grid'],
              ['directory', 'Employee Directory', 'users'],
            ],
          },
          {
            id: 'attendance',
            label: 'Attendance',
            items: [
              ['org-attendance', 'Attendance', 'clock'],
              ['sessions', 'Login/Logout Records', 'door'],
              ['yearly', 'Yearly Attendance', 'cal'],
            ],
          },
          {
            id: 'requests-balances',
            label: 'Requests & Balances',
            items: [
              ['q-leave', 'Leave Requests', 'leave'],
              ['q-permission', 'Permission Requests', 'perm'],
              ['q-wfh', 'WFH Requests', 'wfh'],
              ['q-correction', 'Attendance Corrections', 'edit'],
              ['balances', 'Leave Balances', 'chart'],
            ],
          },
          {
            id: 'payroll-support',
            label: 'Payroll & Support',
            items: [
              ['payroll', 'Payroll', 'pay'],
              ['tickets', 'Help Desk', 'bell'],
            ],
          },
          {
            id: 'governance-reports',
            label: 'Governance & Reports',
            items: [
              ['announcements', 'Announcements', 'mega'],
              ['reports', 'Reports', 'report'],
              ['policy', 'Policy Settings', 'cog'],
              ['audit', 'Audit Log', 'log'],
            ],
          },
        ],
      },
      employeePortal(SELF_SERVICE_GROUPS),
    ];
  }

  if (r === 'admin') {
    return [
      {
        id: 'admin-portal',
        name: 'Admin Portal',
        kind: 'management',
        badge: 'Management',
        icon: 'shield',
        groups: [
          {
            id: 'overview',
            label: 'Overview',
            items: [
              ['admin', 'Admin Overview', 'grid'],
              ['records', 'Employee Records', 'users'],
              ['hr-access', 'HR Portal Access', 'shield'],
            ],
          },
          {
            id: 'attendance-trackers',
            label: 'Attendance & Trackers',
            items: [
              ['org-attendance', 'Attendance Monitoring', 'clock'],
              ['sessions', 'Login/Logout Records', 'door'],
              ['on-leave', 'Employees on Leave', 'leave'],
              ['t-permission', 'Permission Tracker', 'perm'],
              ['t-wfh', 'WFH Tracker', 'wfh'],
            ],
          },
          {
            id: 'approvals-requirements',
            label: 'Approvals & Requirements',
            items: [
              ['q-admin', 'Leave Approvals', 'check'],
              ['requirements', 'Requirements to Management', 'box'],
            ],
          },
          {
            id: 'governance-reports',
            label: 'Governance & Reports',
            items: [
              ['announcements', 'Announcements', 'mega'],
              ['reports', 'Reports', 'report'],
              ['audit', 'Audit Log', 'log'],
            ],
          },
        ],
      },
      employeePortal(SELF_SERVICE_GROUPS),
    ];
  }

  if (r === 'gm') {
    return [
      {
        id: 'gm-dashboard',
        name: 'GM Dashboard',
        kind: 'management',
        badge: 'Management',
        icon: 'grid',
        groups: [
          {
            id: 'overview',
            label: 'Overview',
            items: [
              ['ops', 'Operations Overview', 'grid'],
              ['directory', 'Employee Directory', 'users'],
              ['monitor', 'HR / Admin Monitoring', 'shield'],
            ],
          },
          {
            id: 'attendance',
            label: 'Attendance',
            items: [
              ['org-attendance', 'Employee Attendance', 'clock'],
              ['yearly', 'Yearly Attendance', 'cal'],
            ],
          },
          {
            id: 'approvals-projects',
            label: 'Approvals & Projects',
            items: [
              ['approvals', 'Approvals', 'check'],
              ['oversight', 'Leave & Request Oversight', 'hist'],
              ['all-projects', 'Project Progress', 'proj'],
              ['requirements', 'Admin Requirements', 'box'],
            ],
          },
          {
            id: 'payroll',
            label: 'Payroll',
            items: [['payroll', 'Payroll Verification', 'pay']],
          },
          {
            id: 'governance-reports',
            label: 'Governance & Reports',
            items: [
              ['announcements', 'Announcements', 'mega'],
              ['reports', 'Reports', 'report'],
              ['audit', 'Audit Log', 'log'],
            ],
          },
        ],
      },
      employeePortal(SELF_SERVICE_GROUPS),
    ];
  }

  const isCeo = r === 'ceo';
  const governanceItems = [
    ['announcements', 'Announcements', 'mega'],
    ['reports', 'Reports', 'report'],
  ];
  if (isCeo) governanceItems.push(['policy', 'Policy Settings', 'cog']);
  governanceItems.push(['audit', 'Audit Log', 'log']);

  return [
    {
      id: isCeo ? 'ceo-dashboard' : 'cofounder-dashboard',
      name: isCeo ? 'CEO Dashboard' : 'Co-Founder Dashboard',
      kind: 'management',
      badge: 'Executive',
      icon: 'grid',
      groups: [
        {
          id: 'overview',
          label: 'Overview',
          items: [
            ['exec', 'Executive Overview', 'grid'],
            ['directory', 'Employee Directory', 'users'],
            ['monitor', 'HR / Admin Monitoring', 'shield'],
          ],
        },
        {
          id: 'attendance',
          label: 'Attendance',
          items: [
            ['org-attendance', 'Attendance', 'clock'],
            ['yearly', 'Yearly Attendance', 'cal'],
          ],
        },
        {
          id: 'approvals-projects',
          label: 'Approvals & Projects',
          items: [
            ['approvals', 'Approvals', 'check'],
            ['oversight', 'All Requests', 'hist'],
            ['all-projects', 'Projects', 'proj'],
            ['requirements', 'Requirements', 'box'],
          ],
        },
        {
          id: 'payroll',
          label: 'Payroll',
          items: [['payroll', isCeo ? 'Payroll Approval' : 'Payroll', 'pay']],
        },
        {
          id: 'governance-reports',
          label: 'Governance & Reports',
          items: governanceItems,
        },
      ],
    },
    employeePortal(EXEC_SELF_SERVICE_GROUPS),
  ];
}

export function menuFor(user) {
  return portalGroupsFor(user).map((portal) => [portal.name, flattenGroups(portal.groups)]);
}

export const allowed = (user) => [
  ...new Set(menuFor(user).flatMap((g) => g[1].map((i) => i[0]))),
];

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
  const g = menuFor(user);
  const has = (k) => g[k] && g[k][1].some((x) => x[0] === v);
  return has(ui.portal)
    ? ui.portal
    : Math.max(
        0,
        g.findIndex((_, k) => has(k)),
      );
}

/** Resolves full portal, group, breadcrumb, and title metadata for a page ID. */
export function pageMeta(user, id) {
  const portals = portalGroupsFor(user);
  const idx = portalIndex(user, id);
  const portal = portals[idx] || portals[0];
  const flat = flattenGroups(portal.groups);
  const home = flat[0] || [id, 'Portal', 'grid'];
  let groupLabel = '';
  let subGroupLabel = '';
  let item = null;

  for (const group of portal.groups) {
    for (const entry of group.items) {
      if (Array.isArray(entry)) {
        if (entry[0] === id) {
          groupLabel = group.label;
          item = entry;
          break;
        }
      } else {
        const sub = entry.items.find((x) => x[0] === id);
        if (sub) {
          groupLabel = group.label;
          subGroupLabel = entry.label;
          item = sub;
          break;
        }
      }
    }
    if (item) break;
  }

  return {
    portalIndex: idx,
    portal,
    portalName: portal.name,
    portalKind: portal.kind,
    portalBadge: portal.badge,
    groupLabel,
    subGroupLabel,
    title: item ? item[1] : 'Portal',
    icon: item ? item[2] : 'grid',
    homeId: home[0],
    homeLabel: home[1],
  };
}

export function pageTitle(user, id) {
  return pageMeta(user, id).title;
}
