import { formatDate, formatTime } from '../lib/utils.js';

/* Plain-text version of a request's dates. */
export function reqWhenText(r) {
  if (r.type === 'permission')
    return `${formatDate(r.date)} · ${formatTime(r.fromT)} – ${formatTime(r.toT)}`;
  if (r.type === 'correction')
    return `${formatDate(r.date)} · ${formatTime(r.newIn)} – ${formatTime(r.newOut)}`;
  const dates =
    r.to !== r.from ? `${formatDate(r.from)} – ${formatDate(r.to)}` : formatDate(r.from);
  return `${dates} · ${r.days} day${r.days === 1 ? '' : 's'}${r.half ? ' (half day)' : ''}`;
}
