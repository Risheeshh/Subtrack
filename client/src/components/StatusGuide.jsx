import { useState } from 'react';

const statusMeanings = [
  {
    label: 'Active',
    detail: 'The subscription is running and follows its billing cycle.',
    style: 'bg-emerald-50 text-emerald-700',
  },
  {
    label: 'Trial',
    detail: 'Free access is available until the trial end date.',
    style: 'bg-amber-50 text-amber-800',
  },
  {
    label: 'Activate',
    detail: 'Start billing for a trial subscription now.',
    style: 'bg-indigo-50 text-indigo-700',
  },
  {
    label: 'Reactivate',
    detail: 'Resume a cancelled subscription.',
    style: 'bg-violet-50 text-violet-700',
  },
  {
    label: 'Paid',
    detail: 'The current billing period was marked paid externally.',
    style: 'bg-emerald-100 text-emerald-800',
  },
  {
    label: 'Cancelled',
    detail: 'The subscription is no longer expected to renew.',
    style: 'bg-rose-50 text-rose-700',
  },
  {
    label: 'Paused',
    detail: 'Renewals are on hold until the subscription is resumed.',
    style: 'bg-slate-100 text-slate-700',
  },
];

export default function StatusGuide() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section
      className={`status-guide mb-5 rounded-xl border p-3 sm:p-4 ${
        isOpen ? 'status-guide-open' : ''
      }`}
    >
      <button
        aria-controls="subscription-status-meanings"
        aria-expanded={isOpen}
        className="status-guide-trigger flex w-full items-center gap-3 text-left"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <span aria-hidden="true" className="status-guide-spark">
          ✦
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-800">
            A quick guide to your subscription labels
          </span>
          <span className="mt-0.5 block text-xs text-slate-500">
            See what each status and action means
          </span>
        </span>
        <svg
          aria-hidden="true"
          className={`size-5 shrink-0 text-indigo-600 transition-transform duration-300 ${
            isOpen ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          viewBox="0 0 24 24"
        >
          <path
            d="m6 9 6 6 6-6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {isOpen && (
        <dl
          className="status-guide-panel mt-4 grid gap-3 border-t border-indigo-100/70 pt-4 sm:grid-cols-2 lg:grid-cols-3"
          id="subscription-status-meanings"
        >
          {statusMeanings.map(({ detail, label, style }) => (
            <div className="flex items-start gap-2.5" key={label}>
              <dt
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}
              >
                {label}
              </dt>
              <dd className="pt-0.5 text-xs leading-5 text-slate-600">
                {detail}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
