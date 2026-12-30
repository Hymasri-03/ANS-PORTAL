import { RequestQueue } from '../components/RequestQueue.jsx';
import { db } from '../store/state.js';

export function LeaveQueuePage({ user }) {
  return (
    <RequestQueue
      user={user}
      types={['leave']}
      title="Leave Requests"
      description="Review policy and balance, then approve or reject with remarks. HR cannot approve their own requests."
    />
  );
}

export function PermissionQueuePage({ user }) {
  return (
    <RequestQueue
      user={user}
      types={['permission']}
      title="Permission Requests"
      description="Approved permission excuses the approved window in attendance."
    />
  );
}

export function WfhQueuePage({ user }) {
  return (
    <RequestQueue
      user={user}
      types={['wfh']}
      title="WFH Requests"
      description="Approved WFH days are marked as WFH in attendance."
    />
  );
}

export function CorrectionQueuePage({ user }) {
  return (
    <RequestQueue
      user={user}
      types={['correction']}
      title="Attendance Corrections"
      description="Missed-punch corrections. Approving keeps the original values on record."
    />
  );
}

export function AdminQueuePage({ user }) {
  return (
    <RequestQueue
      user={user}
      types={['leave', 'permission', 'wfh', 'correction']}
      title="Leave Approvals"
      description={`Requests from your authorized scope (${db.policy.adminScope.join(', ')}).`}
    />
  );
}

export function OversightPage({ user }) {
  return (
    <RequestQueue
      user={user}
      types={['leave', 'permission', 'wfh', 'correction']}
      title={user.role === 'gm' ? 'Leave & Request Oversight' : 'All Requests'}
      description="Every request across the company. Management overrides are recorded as separate, audited actions."
    />
  );
}
