/* App state in one small external store. Components read it through useAppState(). */
import { useSyncExternalStore } from 'react';

/* Saved data: employees, requests, payroll, etc. */
export let db = null;
export function setDb(next) {
  db = next;
}

/* Screen state: filters, selected month, open menus. Not saved. */
export const ui = {
  nav: false,
  pop: null,
  cal: null,
  sel: null,
  date: null,
  dept: '',
  st: '',
  tab: {},
  pay: null,
  emp: null,
  yr: null,
  portal: 0,
  lrClosed: false,
  slip: null,
};

/* Goes up each time saved data changes. */
export let dataVersion = 0;
export function bumpDataVersion() {
  dataVersion += 1;
}

let renderVersion = 0;
const listeners = new Set();

/* Re-render everything that uses useAppState(). */
export function refresh() {
  renderVersion += 1;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useAppState = () => useSyncExternalStore(subscribe, () => renderVersion);
