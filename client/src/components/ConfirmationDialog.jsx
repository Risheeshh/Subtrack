import { useEffect, useRef } from 'react';

export default function ConfirmationDialog({
  confirmLabel,
  isOpen,
  isPending,
  message,
  onCancel,
  onConfirm,
  title,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return (
    <dialog
      aria-describedby="confirmation-message"
      aria-labelledby="confirmation-title"
      className="app-card w-[calc(100%-2rem)] max-w-md rounded-2xl border p-0 shadow-2xl backdrop:bg-slate-900/40"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      ref={dialogRef}
      role="alertdialog"
    >
      <div className="p-6">
        <h2 className="text-lg font-bold text-slate-900" id="confirmation-title">
          {title}
        </h2>
        <p className="mt-2 text-sm text-slate-600" id="confirmation-message">
          {message}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            autoFocus
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            disabled={isPending}
            onClick={onCancel}
            type="button"
          >
            Keep it
          </button>
          <button
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            disabled={isPending}
            onClick={onConfirm}
            type="button"
          >
            {isPending ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
