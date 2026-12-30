import { hash, initials } from '../lib/utils.js';
import { photoOf } from '../store/engine.js';

export function Avatar({ employee, size = 34 }) {
  if (!employee) return null;
  const photo = photoOf(employee.id);
  return (
    <span
      className="av"
      style={{
        '--h': hash(employee.id) % 360,
        width: size,
        height: size,
        fontSize: Math.round(size * 0.36),
      }}
    >
      {photo ? <img src={photo} alt="" /> : initials(employee.name)}
    </span>
  );
}

export function Person({ employee, detail }) {
  if (!employee) return '—';
  return (
    <span className="who">
      <Avatar employee={employee} />
      <span>
        <b>{employee.name}</b>
        <small>{detail ?? `${employee.code} · ${employee.desig}`}</small>
      </span>
    </span>
  );
}
