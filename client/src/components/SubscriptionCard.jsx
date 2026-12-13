import { Link } from 'react-router-dom';
import {
  formatBillingCycle,
  formatCurrency,
  formatDate,
  formatDaysUntil,
} from '../utils/format.js';
import { SUBSCRIPTION_STATUS as STATUS } from '../utils/constants.js';

const statusStyles = {
  [STATUS.ACTIVE]: 'bg-emerald-50 text-emerald-700',
  [STATUS.TRIAL]: 'bg-amber-50 text-amber-800',
  [STATUS.PAUSED]: 'bg-slate-100 text-slate-700',
  [STATUS.CANCELLED]: 'bg-rose-50 text-rose-700',
};

const statusActions = {
  [STATUS.TRIAL]: [
    { label: 'Activate', status: STATUS.ACTIVE },
    { label: 'Pause', status: STATUS.PAUSED },
    { label: 'Cancel', status: STATUS.CANCELLED },
  ],
  [STATUS.ACTIVE]: [
    { label: 'Pause', status: STATUS.PAUSED },
    { label: 'Cancel', status: STATUS.CANCELLED },
  ],
  [STATUS.PAUSED]: [
    { label: 'Resume', status: STATUS.ACTIVE },
    { label: 'Cancel', status: STATUS.CANCELLED },
  ],
  [STATUS.CANCELLED]: [{ label: 'Reactivate', status: STATUS.ACTIVE }],
};

export default function SubscriptionCard({
  currency,
  isDisabled,
  onMarkPaid,
  onDelete,
  onStatusChange,
  subscription,
}) {
  const daysUntil = subscription.daysUntilNextBilling;
  const nextBillingStyle =
    daysUntil <= 1
      ? 'bg-rose-50 text-rose-700'
      : 'bg-indigo-50 text-indigo-700';
  const canMarkPaid = [STATUS.ACTIVE, STATUS.TRIAL].includes(subscription.status);

  return (
    <article className="app-card rounded-xl border p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {subscription.name}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{subscription.category}</p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
              statusStyles[subscription.status] ??
              'bg-slate-100 text-slate-700'
            }`}
          >
            {subscription.status}
          </span>
          {canMarkPaid && subscription.isPaid && (
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              Paid
            </span>
          )}
        </div>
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
      <div className="mt-4 flex flex-wrap gap-2">
        {canMarkPaid && !subscription.isPaid && (
          <button
            className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isDisabled}
            onClick={() => onMarkPaid(subscription)}
            type="button"
          >
            {subscription.status === STATUS.TRIAL ? 'Subscribed' : 'Mark paid'}
          </button>
        )}
        <Link
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          to={`/subscriptions/${subscription._id}/edit`}
        >
          Edit
        </Link>
        {(statusActions[subscription.status] ?? []).map(({ label, status }) => (
          <button
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isDisabled}
            key={status}
            onClick={() => onStatusChange(subscription, status)}
            type="button"
          >
            {label}
          </button>
        ))}
        <button
          className="rounded-md border border-rose-300 px-3 py-1.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isDisabled}
          onClick={() => onDelete(subscription)}
          type="button"
        >
          Delete
        </button>
      </div>
    </article>
  );
}
