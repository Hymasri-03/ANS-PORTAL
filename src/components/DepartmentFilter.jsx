import { Select } from './ui.jsx';
import { DEPARTMENTS } from '../data/constants.js';
import { ui } from '../store/state.js';
import { setFilter } from '../store/store.js';

export function DepartmentFilter() {
  return (
    <Select
      name="dept"
      options={[['', 'All departments'], ...DEPARTMENTS]}
      value={ui.dept}
      onChange={(event) => setFilter('dept', event.target.value)}
      aria-label="Department"
    />
  );
}
