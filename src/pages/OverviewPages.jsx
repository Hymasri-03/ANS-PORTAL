import { Overview } from '../components/Overview.jsx';

export function HrOverviewPage({ user }) {
  return <Overview user={user} kind="hr" />;
}

export function AdminOverviewPage({ user }) {
  return <Overview user={user} kind="admin" />;
}

export function OperationsOverviewPage({ user }) {
  return <Overview user={user} kind="ops" />;
}

export function ExecutiveOverviewPage({ user }) {
  return <Overview user={user} kind="exec" />;
}
