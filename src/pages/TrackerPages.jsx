import { RequestTracker } from '../components/RequestTracker.jsx';

export function PermissionTrackerPage() {
  return <RequestTracker type="permission" title="Permission Tracker" />;
}

export function WfhTrackerPage() {
  return <RequestTracker type="wfh" title="WFH Tracker" />;
}
