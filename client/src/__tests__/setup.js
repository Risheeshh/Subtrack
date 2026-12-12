import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Globals are not enabled in vite.config.js, so RTL's automatic cleanup
// (which hooks afterEach when globals exist) does not run. Register it
// explicitly so each test starts from an empty DOM.
afterEach(() => {
  cleanup();
});

// jsdom does not implement <dialog>.showModal()/close() (ConfirmationDialog
// relies on them). Polyfill with the `open` attribute, which is how jsdom
// represents dialog visibility to queries.
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal ??= function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function close() {
    this.removeAttribute('open');
  };
}

// jsdom does not implement ResizeObserver, which Recharts'
// ResponsiveContainer needs. Stub it with a no-op observer.
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
