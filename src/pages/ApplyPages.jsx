import { RequestPage } from '../components/RequestPage.jsx';

export function ApplyLeavePage({ user }) {
  return <RequestPage user={user} type="leave" />;
}

export function ApplyPermissionPage({ user }) {
  return <RequestPage user={user} type="permission" />;
}

export function ApplyWfhPage({ user }) {
  return <RequestPage user={user} type="wfh" />;
}
