export default function FormField({
  autoComplete,
  error,
  id,
  label,
  maxLength,
  name,
  onChange,
  type = 'text',
  value,
}) {
  const errorId = `${id}-error`;

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor={id}>
        {label}
      </label>
      <input
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        autoComplete={autoComplete}
        className={`w-full rounded-lg border px-3 py-2.5 text-slate-900 shadow-sm placeholder:text-slate-400 ${
          error
            ? 'border-rose-400 focus:border-rose-500'
            : 'border-slate-300 focus:border-indigo-500'
        }`}
        id={id}
        maxLength={maxLength}
        name={name ?? id}
        onChange={onChange}
        required
        type={type}
        value={value}
      />
      {error && (
        <p className="mt-1 text-sm text-rose-700" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
