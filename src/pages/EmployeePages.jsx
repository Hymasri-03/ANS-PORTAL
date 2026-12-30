import { EmployeeList } from '../components/EmployeeList.jsx';

export function DirectoryPage({ user }) {
  return <EmployeeList user={user} />;
}

export function RecordsPage({ user }) {
  return <EmployeeList user={user} records />;
}
