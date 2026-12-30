import { Icon } from './Icon.jsx';
import { Payslip } from './Payslip.jsx';
import { closeModal, dismissToast, useModal, useToasts } from '../store/overlay.js';
import { ui, useAppState } from '../store/state.js';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export function Modal() {
  const modal = useModal();
  return modal && <ModalWindow key={modal.id} modal={modal} />;
}

function ModalWindow({ modal }) {
  const { title, body, footer, drawer, wide } = modal;
  const windowRef = useRef(null);

  /* Focus the first field on open and return focus on close. */
  useEffect(() => {
    const previous = document.activeElement;
    const box = windowRef.current;
    const first =
      box.querySelector('input:not([type=hidden]),select,textarea,button.btn') ||
      box.querySelector('.x');
    first.focus({ preventScroll: true });
    return () => previous?.focus?.({ preventScroll: true });
  }, []);

  return (
    <div
      className={`mb${drawer ? ' dr' : ''}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <div
        className={`md${wide ? ' wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={windowRef}
      >
        <header>
          <h3>{title}</h3>
          <button className="x" onClick={closeModal} aria-label="Close" title="Close">
            <Icon name="x" size={16} />
          </button>
        </header>
        <div className="mbody">{body}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  );
}

export function Toasts() {
  return (
    <div className="toasts" aria-live="polite">
      {useToasts().map((t) => (
        <div key={t.id} className={`toast ${t.tone}${t.leaving ? ' out' : ''}`} role="status">
          <Icon name={t.tone === 'bad' ? 'alert' : 'check'} size={16} />
          <span>{t.message}</span>
          <button
            type="button"
            className="tx"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            title="Dismiss"
          >
            <Icon name="x" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* Holds the last opened payslip; print styles show only this. */
export function PrintArea() {
  useAppState();
  return createPortal(
    <div id="printArea">{ui.slip && <Payslip run={ui.slip.run} line={ui.slip.l} />}</div>,
    document.body,
  );
}
