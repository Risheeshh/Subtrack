import { useState } from 'react';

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
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const isPasswordField = type === 'password';

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          autoComplete={autoComplete}
          className={`w-full rounded-lg border px-3 py-2.5 text-slate-900 shadow-sm placeholder:text-slate-400 ${
            isPasswordField ? 'pr-12' : ''
          } ${
            error
              ? 'border-rose-400 focus:border-rose-500'
              : 'border-slate-300 focus:border-indigo-500'
          }`}
          id={id}
          maxLength={maxLength}
          name={name ?? id}
          onChange={onChange}
          required
          type={isPasswordField && isPasswordVisible ? 'text' : type}
          value={value}
        />
        {isPasswordField && (
          <button
            aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
            aria-pressed={isPasswordVisible}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 transition-colors hover:text-indigo-600"
            onClick={() => setIsPasswordVisible((visible) => !visible)}
            type="button"
          >
            <svg
              aria-hidden="true"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              viewBox="0 0 24 24"
            >
              {isPasswordVisible ? (
                <>
                  <path
                    d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M9.9 5.2A10.7 10.7 0 0112 5c5.2 0 8.7 4.5 9.5 6-.3.6-1.1 1.8-2.3 2.9M6.2 6.2C3.9 7.7 2.7 9.7 2.5 11c.8 1.5 4.3 6 9.5 6 1 0 1.9-.2 2.8-.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              ) : (
                <path
                  d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {!isPasswordVisible && (
                <circle cx="12" cy="12" r="2.5" />
              )}
            </svg>
          </button>
        )}
      </div>
      {error && (
        <p className="mt-1 text-sm text-rose-700" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
