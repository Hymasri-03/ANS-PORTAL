import { currentUser, getPref } from '../store/engine.js';
import { db } from '../store/state.js';

/* Light, dark or match-device appearance. */
const deviceDark = window.matchMedia('(prefers-color-scheme:dark)');

export function applyTheme() {
  const user = db && currentUser();
  let theme = 'auto';
  try {
    if (user) localStorage.setItem('ans-theme', getPref('theme', user));
    theme = localStorage.getItem('ans-theme') || 'auto';
  } catch {
    if (user) theme = getPref('theme', user);
  }
  document.documentElement.dataset.ans =
    theme === 'auto' ? (deviceDark.matches ? 'dark' : 'light') : theme;
}

deviceDark.addEventListener('change', applyTheme);
