/* Maps each #hash route to its page component. */
import { ProfilePage } from './ProfilePage.jsx';
import { DashboardPage } from './DashboardPage.jsx';
import { AttendancePage } from './AttendancePage.jsx';
import { RequestHistoryPage } from './RequestHistoryPage.jsx';
import { AnnouncementsPage } from './AnnouncementsPage.jsx';
import { MyProjectsPage } from './MyProjectsPage.jsx';
import { WorkReportsPage } from './WorkReportsPage.jsx';
import { PayslipsPage } from './PayslipsPage.jsx';
import { OrgAttendancePage } from './OrgAttendancePage.jsx';
import { SessionsPage } from './SessionsPage.jsx';
import { YearlyAttendancePage } from './YearlyAttendancePage.jsx';
import { HrAccessPage } from './HrAccessPage.jsx';
import { OnLeavePage } from './OnLeavePage.jsx';
import { LeaveBalancesPage } from './LeaveBalancesPage.jsx';
import { PayrollPage } from './PayrollPage.jsx';
import { ApprovalsPage } from './ApprovalsPage.jsx';
import { MonitoringPage } from './MonitoringPage.jsx';
import { AllProjectsPage } from './AllProjectsPage.jsx';
import { RequirementsPage } from './RequirementsPage.jsx';
import { ReportsPage } from './ReportsPage.jsx';
import { AuditLogPage } from './AuditLogPage.jsx';
import { PolicyPage } from './PolicyPage.jsx';
import { AssignedProjectsPage } from './AssignedProjectsPage.jsx';
import { TeamPage } from './TeamPage.jsx';
import { TasksPage } from './TasksPage.jsx';
import { TeamReportsPage } from './TeamReportsPage.jsx';
import { BlockersPage } from './BlockersPage.jsx';
import { CalendarPage } from './CalendarPage.jsx';
import { SupportPage } from './SupportPage.jsx';
import { HelpDeskPage } from './HelpDeskPage.jsx';
import { SettingsPage } from './SettingsPage.jsx';
import { ApplyLeavePage, ApplyPermissionPage, ApplyWfhPage } from './ApplyPages.jsx';
import {
  HrOverviewPage,
  AdminOverviewPage,
  OperationsOverviewPage,
  ExecutiveOverviewPage,
} from './OverviewPages.jsx';
import { DirectoryPage, RecordsPage } from './EmployeePages.jsx';
import {
  LeaveQueuePage,
  PermissionQueuePage,
  WfhQueuePage,
  CorrectionQueuePage,
  AdminQueuePage,
  OversightPage,
} from './QueuePages.jsx';
import { PermissionTrackerPage, WfhTrackerPage } from './TrackerPages.jsx';

export const PAGES = {
  profile: ProfilePage,
  dashboard: DashboardPage,
  attendance: AttendancePage,
  history: RequestHistoryPage,
  announcements: AnnouncementsPage,
  'my-projects': MyProjectsPage,
  'work-reports': WorkReportsPage,
  payslips: PayslipsPage,
  'org-attendance': OrgAttendancePage,
  sessions: SessionsPage,
  yearly: YearlyAttendancePage,
  'hr-access': HrAccessPage,
  'on-leave': OnLeavePage,
  balances: LeaveBalancesPage,
  payroll: PayrollPage,
  approvals: ApprovalsPage,
  monitor: MonitoringPage,
  'all-projects': AllProjectsPage,
  requirements: RequirementsPage,
  reports: ReportsPage,
  audit: AuditLogPage,
  policy: PolicyPage,
  'pm-projects': AssignedProjectsPage,
  team: TeamPage,
  'pm-tasks': TasksPage,
  'team-reports': TeamReportsPage,
  blockers: BlockersPage,
  calendar: CalendarPage,
  support: SupportPage,
  tickets: HelpDeskPage,
  settings: SettingsPage,
  'apply-leave': ApplyLeavePage,
  'apply-permission': ApplyPermissionPage,
  'apply-wfh': ApplyWfhPage,
  hr: HrOverviewPage,
  admin: AdminOverviewPage,
  ops: OperationsOverviewPage,
  exec: ExecutiveOverviewPage,
  directory: DirectoryPage,
  records: RecordsPage,
  'q-leave': LeaveQueuePage,
  'q-permission': PermissionQueuePage,
  'q-wfh': WfhQueuePage,
  'q-correction': CorrectionQueuePage,
  'q-admin': AdminQueuePage,
  oversight: OversightPage,
  't-permission': PermissionTrackerPage,
  't-wfh': WfhTrackerPage,
};
