export default function ErrorState({ message, onRetry }) {
  return (
    <div
      className="rounded-xl border border-rose-200 bg-rose-50 p-5"
      role="alert"
    >
      <p className="font-medium text-rose-900">{message}</p>
      <button
        className="mt-3 rounded-lg border border-rose-300 px-3 py-1.5 text-sm font-semibold text-rose-800 hover:bg-rose-100"
        onClick={onRetry}
        type="button"
      >
        Try again
      </button>
    </div>
  );
}
