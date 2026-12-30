import { formatDuration, formatTime, nowMinutes } from '../lib/utils.js';

import { useEffect, useState } from 'react';

function useNow() {
  const [now, setNow] = useState(nowMinutes);
  useEffect(() => {
    const timer = setInterval(() => setNow(nowMinutes()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function Clock() {
  return formatTime(useNow());
}

/* Time worked since a check-in, updating live. */
export function LiveDuration({ since }) {
  return formatDuration(useNow() - since);
}
