/* Modal and toast state, kept apart so opening one doesn't re-render the page behind it. */
import { useSyncExternalStore } from 'react';

function createStore(initial) {
  let value = initial;
  const listeners = new Set();
  return {
    get: () => value,
    set(next) {
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const modalStore = createStore(null);
const toastStore = createStore([]);
let nextId = 1;

export const useModal = () => useSyncExternalStore(modalStore.subscribe, modalStore.get);
export const useToasts = () => useSyncExternalStore(toastStore.subscribe, toastStore.get);
export const isModalOpen = () => modalStore.get() !== null;

export function openModal(title, body, footer = null, options = {}) {
  modalStore.set({ id: nextId++, title, body, footer, ...options });
}

export function closeModal() {
  if (isModalOpen()) modalStore.set(null);
}

export function dismissToast(id) {
  if (!toastStore.get().some((t) => t.id === id)) return;
  toastStore.set(toastStore.get().map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  setTimeout(() => toastStore.set(toastStore.get().filter((t) => t.id !== id)), 180);
}

export function toast(message, tone = '') {
  const id = nextId++;
  toastStore.set([...toastStore.get(), { id, message, tone }].slice(-3));
  const duration = tone === 'bad' ? 4800 : 3600;
  setTimeout(() => dismissToast(id), duration);
}
