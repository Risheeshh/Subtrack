export default function Spinner({ label = 'Loading' }) {
  return (
    <div
      aria-label={label}
      className="flex items-center justify-center py-12"
      role="status"
    >
      <span className="size-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
