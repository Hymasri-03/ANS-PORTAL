import { closeNav } from './actions/navigation.js';
import { Layout } from './components/Layout.jsx';
import { Modal, PrintArea, Toasts } from './components/Modal.jsx';
import { allowed, pageMeta } from './data/navigation.js';
import { applyTheme } from './lib/theme.js';
import { LoginPage } from './pages/LoginPage.jsx';
import { currentUser, resetCaches } from './store/engine.js';
import { closeModal, isModalOpen } from './store/overlay.js';
import { refresh, ui, useAppState } from './store/state.js';
import { syncFromOtherTab } from './store/store.js';

import { useEffect } from 'react';
import { PAGES } from './pages/index.js';

const LIVE_PAGES = ['hr', 'admin', 'ops', 'exec', 'org-attendance', 'dashboard'];
const isTyping = () => document.activeElement?.matches('input,textarea,select');

/* The page comes from the URL hash; anything the role can't open falls back to its first page. */
function currentPage(user) {
  const pages = allowed(user);
  const requested = window.location.hash.slice(1);
  return pages.includes(requested) ? requested : pages[0];
}

export function App() {
  useAppState();
  const user = currentUser();
  const page = user ? currentPage(user) : null;

  useEffect(applyTheme);

  useEffect(() => {
    if (user && page) {
      const meta = pageMeta(user, page);
      ui.portal = meta.portalIndex;
      document.title = `${meta.title} · ANS Employee & Management Portal`;
    } else {
      document.title = 'ANS Employee & Management Portal';
    }
    if (page && window.location.hash !== '#' + page)
      window.history.replaceState(null, '', '#' + page);
    window.scrollTo(0, 0);
  }, [page, user]);

  useEffect(() => {
    const onHashChange = () => {
      ui.pop = null;
      ui.nav = false;
      ui.st = '';
      closeModal();
      refresh();
    };
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (isModalOpen()) closeModal();
      else if (ui.pop) {
        ui.pop = null;
        refresh();
      } else if (ui.nav) closeNav();
    };
    const onClick = (event) => {
      if (!ui.pop || event.target.closest('.pop, [data-popup-toggle]')) return;
      ui.pop = null;
      refresh();
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('storage', syncFromOtherTab);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('storage', syncFromOtherTab);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onClick);
    };
  }, []);

  /* Refresh live attendance screens at the start of each minute. */
  useEffect(() => {
    let minute = new Date().getMinutes();
    const timer = setInterval(() => {
      const now = new Date().getMinutes();
      if (now === minute) return;
      minute = now;
      if (!LIVE_PAGES.includes(page) || isModalOpen() || ui.pop || isTyping()) return;
      resetCaches();
      refresh();
    }, 1000);
    return () => clearInterval(timer);
  }, [page]);

  const Page = page && PAGES[page];
  return (
    <>
      {user ? (
        <Layout user={user} page={page}>
          <Page key={user.id + page} user={user} />
        </Layout>
      ) : (
        <LoginPage />
      )}
      <Modal />
      <Toasts />
      <PrintArea />
    </>
  );
}
