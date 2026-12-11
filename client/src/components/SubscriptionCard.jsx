import {
  formatBillingCycle,
  formatCurrency,
  formatDate,
  formatDaysUntil,
} from '../utils/format.js';
import { SUBSCRIPTION_STATUS } from '../utils/constants.js';

const statusStyles = {
  [SUBSCRIPTION_STATUS.ACTIVE]: 'bg-emerald-50 text-emerald-700',
  [SUBSCRIPTION_STATUS.TRIAL]: 'bg-amber-50 text-amber-800',
  [SUBSCRIPTION_STATUS.PAUSED]: 'bg-slate-100 text-slate-700',
  [SUBSCRIPTION_STATUS.CANCELLED]: 'bg-rose-50 text-rose-700',
};

export default function SubscriptionCard({ currency, subscription }) {
  const daysUntil = subscription.daysUntilNextBilling;
  const nextBillingStyle =
    daysUntil <= 1
      ? 'bg-rose-50 text-rose-700'
      : 'bg-indigo-50 text-indigo-700';

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {subscription.name}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{subscription.category}</p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
            statusStyles[subscription.status] ??
            'bg-slate-100 text-slate-700'
          }`}
        >
          {subscription.status}
        </span>
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xl font-bold text-slate-900">
            {formatCurrency(subscription.amount, currency)}
            <span className="ml-1 text-sm font-normal text-slate-500">
              / {formatBillingCycle(subscription.billingCycle).toLowerCase()}
            </span>
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {formatCurrency(subscription.monthlyCost, currency)} / month
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Next billing
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-800">
            {formatDate(subscription.nextBillingDate)}
          </p>
          <span
            className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${nextBillingStyle}`}
          >
            {formatDaysUntil(daysUntil)}
          </span>
        </div>
      </div>
    </article>
  );
}
