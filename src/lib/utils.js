/* Date, time, money and id helpers. */
export const pad = (n) => String(n).padStart(2, '0');

export const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const toDateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const today = () => toDateKey(new Date());

export const addDays = (s, n) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateKey(d);
};

export const formatDate = (s) => {
  if (!s) return '—';
  const d = parseDate(s);
  return `${pad(d.getDate())} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
};

export const formatDay = (s) => {
  const d = parseDate(s);
  return `${WEEKDAYS[d.getDay()]}, ${pad(d.getDate())} ${MONTHS_SHORT[d.getMonth()]}`;
};

export const formatTime = (m) => {
  if (m == null) return '—';
  m = Math.floor(m);
  let h = Math.floor(m / 60) % 24;
  const mm = m % 60,
    ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${pad(mm)} ${ap}`;
};

export const formatDuration = (m) =>
  m == null || m < 0 ? '—' : `${Math.floor(m / 60)}h ${pad(Math.floor(m % 60))}m`;

export const formatDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${pad(d.getDate())} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}, ${formatTime(d.getHours() * 60 + d.getMinutes())}`;
};

export const formatINR = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');

export const nowMinutes = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
};

export const parseTime = (s) => {
  if (!s) return null;
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};

export const toTimeInput = (m) =>
  m == null ? '' : `${pad(Math.floor(m / 60))}:${pad(Math.floor(m % 60))}`;

export const nowISO = () => new Date().toISOString();

export const createId = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);

export const initials = (n) =>
  n
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
