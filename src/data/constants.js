/* Shared labels, roles and permissions. */
export const STORAGE_KEY = 'ans-portal-v1';

export const ROLES = {
  ceo: 'Founder / CEO',
  cofounder: 'Co-Founder',
  gm: 'General Manager',
  admin: 'Admin Manager',
  hr: 'HR Manager',
  pm: 'Project Manager',
  emp: 'Employee',
};

export const DEPARTMENTS = [
  'Management',
  'Human Resources',
  'Administration',
  'Engineering',
  'Design',
  'Quality Assurance',
  'Sales & Marketing',
  'Operations',
  'Finance & Accounts',
];

export const REQUEST_TYPES = {
  leave: 'Leave',
  permission: 'Permission',
  wfh: 'WFH',
  correction: 'Attendance correction',
};

export const DEMO_IDS = new Set(['e1001', 'e1002', 'e1003', 'e1004', 'e1006', 'e1009', 'e1012']);

export const STATUS = {
  present: ['Present', 'ok'],
  late: ['Late', 'warn'],
  absent: ['Absent', 'bad'],
  leave: ['On leave', 'leave'],
  wfh: ['WFH', 'wfh'],
  'wfh-planned': ['WFH planned', 'wfh'],
  holiday: ['Holiday', 'hol'],
  weekoff: ['Week off', ''],
  notyet: ['Not checked in', ''],
  future: ['—', ''],
  na: ['—', ''],
  pending: ['Pending', 'warn'],
  approved: ['Approved', 'ok'],
  rejected: ['Rejected', 'bad'],
  cancelled: ['Cancelled', ''],
  'on hold': ['On hold', 'warn'],
  draft: ['Draft', ''],
  prepared: ['Awaiting GM verification', 'warn'],
  verified: ['Awaiting CEO approval', 'info'],
  published: ['Published', 'ok'],
  returned: ['Returned to HR', 'bad'],
  'On track': ['On track', 'ok'],
  'At risk': ['At risk', 'warn'],
  Delayed: ['Delayed', 'bad'],
  Completed: ['Completed', 'info'],
  todo: ['To do', ''],
  progress: ['In progress', 'info'],
  blocked: ['Blocked', 'bad'],
  done: ['Done', 'ok'],
  Active: ['Active', 'ok'],
  'Notice period': ['Notice period', 'warn'],
  Inactive: ['Inactive', ''],
};

export const PERMISSIONS = {
  directory: ['hr', 'admin', 'gm', 'ceo', 'cofounder'],
  salary: ['hr', 'gm', 'ceo', 'cofounder'],
  payroll: ['hr', 'gm', 'ceo', 'cofounder'],
  announce: ['hr', 'admin', 'gm', 'ceo', 'cofounder', 'pm'],
  policy: ['hr', 'ceo'],
  editEmp: ['admin', 'hr', 'ceo'],
  roleChange: ['ceo'],
  reqSubmit: ['admin'],
  reqDecide: ['gm', 'ceo', 'cofounder'],
  override: ['gm', 'ceo', 'cofounder'],
  audit: ['gm', 'ceo', 'cofounder', 'admin', 'hr'],
  orgAtt: ['hr', 'admin', 'gm', 'ceo', 'cofounder'],
  reports: ['hr', 'admin', 'gm', 'ceo', 'cofounder'],
  balAdj: ['hr'],
};
