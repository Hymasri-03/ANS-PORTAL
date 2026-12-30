import { createGlobe } from '../lib/globe.js';
import { createPlexus } from '../lib/plexus.js';

import { useEffect, useRef } from 'react';
import earth from '../assets/earth-night.jpg';

/* Turning globe behind the dashboard banner. */
export function Globe() {
  const ref = useRef(null);
  useEffect(() => createGlobe(ref.current, earth), []);
  return <div className="gl" ref={ref} />;
}

/* Moving network lines behind the sign-in panel. */
export function PlexusCanvas() {
  const ref = useRef(null);
  useEffect(() => createPlexus(ref.current), []);
  return <canvas id="plex" aria-hidden="true" ref={ref} />;
}
