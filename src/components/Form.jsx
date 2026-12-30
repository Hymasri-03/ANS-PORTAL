import { Icon } from './Icon.jsx';
import { dataVersion } from '../store/state.js';

import { createContext, useContext, useState } from 'react';

const ErrorContext = createContext('');

/* Calls onSubmit(formElement, fail). fail(message) shows the message in <FormError />.
   After a successful save the fields go back to their defaults. */
export function Form({ onSubmit, children, className = '', ...props }) {
  const [error, setError] = useState('');
  const [validated, setValidated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [round, setRound] = useState(0);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError('');
    setValidated(true);
    setSubmitting(true);
    const fail = (message) => {
      setError(message);
      return false;
    };
    const before = dataVersion;
    try {
      await onSubmit(event.currentTarget, fail);
    } finally {
      setSubmitting(false);
    }
    if (dataVersion !== before) {
      setValidated(false);
      setRound((r) => r + 1);
    }
  };

  const cls = [className, validated && 'was-validated', submitting && 'submitting']
    .filter(Boolean)
    .join(' ');

  return (
    <ErrorContext value={error}>
      <form key={round} noValidate aria-busy={submitting} onSubmit={handleSubmit} className={cls} {...props}>
        {children}
      </form>
    </ErrorContext>
  );
}

export function FormError() {
  const message = useContext(ErrorContext);
  if (!message) return null;
  return (
    <p className="err" role="alert">
      <Icon name="alert" size={15} />
      <span>{message}</span>
    </p>
  );
}
