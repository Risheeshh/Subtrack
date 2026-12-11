import { useEffect } from 'react';

const toastStyles = {
  error: 'border-rose-200 bg-rose-50 text-rose-900',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
};

export default function Toast({ message, onDismiss, type = 'success' }) {
  useEffect(() => {
    const timeoutId = window.setTimeout(onDismiss, 5000);
    return () => window.clearTimeout(timeoutId);
  }, [message, onDismiss]);

  return (
    <div
      className={`fixed bottom-4 right-4 z-40 flex max-w-sm items-center gap-4 rounded-lg border px-4 py-3 shadow-lg ${toastStyles[type]}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      <p className="text-sm font-medium">{message}</p>
      <button
        aria-label="Dismiss notification"
        className="rounded px-1 text-sm font-semibold hover:bg-black/5"
        onClick={onDismiss}
        type="button"
      >
        Dismiss
      </button>
    </div>
  );
}
