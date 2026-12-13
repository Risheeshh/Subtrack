import { Link } from 'react-router-dom';
import ErrorState from '../components/ErrorState.jsx';
import Spinner from '../components/Spinner.jsx';
import SpendingByCategoryChart from '../components/SpendingByCategoryChart.jsx';
import useSummary from '../hooks/useSummary.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  formatBillingCycle,
  formatCurrency,
  formatDate,
  formatDaysUntil,
} from '../utils/format.js';

function SummaryCard({ label, value, detail }) {
  return (
    <article className="app-card rounded-xl border p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      {detail && <p className="mt-1 text-sm text-slate-500">{detail}</p>}
    </article>
  );
}

function UpcomingAlerts({ alerts, currency }) {
  return (
    <section
      aria-labelledby="upcoming-alerts-title"
      className="app-card rounded-xl border p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          className="text-lg font-semibold text-slate-900"
          id="upcoming-alerts-title"
        >
          Coming up
        </h2>
        <Link
          className="text-sm font-semibold text-indigo-700 hover:text-indigo-900"
          to="/subscriptions"
        >
          All subscriptions
        </Link>
      </div>
      {alerts.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          No upcoming renewals or trial endings in your reminder windows.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {alerts.map((alert) => (
            <li
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              key={`${alert.subscriptionId}-${alert.type}`}
            >
              <div>
                <p className="font-medium text-slate-900">{alert.name}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {alert.type === 'trial_ending' ? 'Trial ends' : 'Renews'}{' '}
                  {formatDate(alert.date)} - {formatDaysUntil(alert.daysLeft)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    alert.severity === 'urgent'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {alert.severity === 'urgent' ? 'Soon' : 'Upcoming'}
                </span>
                <span className="text-sm font-semibold text-slate-700">
                  {formatCurrency(alert.amount, currency)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RecentlyPaid({ payments, currency }) {
  return (
    <section
      aria-labelledby="recently-paid-title"
      className="app-card mt-6 rounded-xl border p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2
            className="text-lg font-semibold text-slate-900"
            id="recently-paid-title"
          >
            Recently paid
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Payments marked in the last 30 days
          </p>
        </div>
        <span className="payment-history-mark" aria-hidden="true">
          ✓
        </span>
      </div>
      {payments.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          No subscriptions have been marked paid recently.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {payments.map((payment) => (
            <li
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              key={payment.subscriptionId}
            >
              <div>
                <p className="font-medium text-slate-900">{payment.name}</p>
                <p className="mt-1 text-sm text-slate-500">
                  Paid {formatDate(payment.paidAt)} ·{' '}
                  {formatBillingCycle(payment.billingCycle).toLowerCase()}
                </p>
              </div>
              <span className="text-sm font-semibold text-slate-700">
                {formatCurrency(payment.amount, currency)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { summary, error, isLoading, refresh } = useSummary();

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
            Your subscriptions at a glance
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Dashboard</h1>
        </div>
        <Link
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700"
          to="/subscriptions"
        >
          Manage subscriptions
        </Link>
      </div>

      {isLoading ? (
        <Spinner label="Loading spending summary" />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : summary.subscriptionCount === 0 ? (
        <div className="app-card rounded-2xl border p-8 text-center">
          <h2 className="text-xl font-semibold text-slate-900">
            Start tracking your subscriptions
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
            Add a subscription or free trial to see your spending and upcoming
            renewals here.
          </p>
          <Link
            className="mt-5 inline-flex rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            to="/subscriptions/new"
          >
            Add your first subscription
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
              label="Monthly spend"
              value={formatCurrency(summary.monthlyTotal, user.currency)}
            />
            <SummaryCard
              label="Yearly spend"
              value={formatCurrency(summary.yearlyTotal, user.currency)}
            />
            <SummaryCard
              label="Active subscriptions"
              value={summary.activeCount}
            />
            <SummaryCard
              detail={`${formatCurrency(summary.pendingAfterTrials, user.currency)} / month after trial conversion`}
              label="Current free trials"
              value={summary.trialCount}
            />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <SpendingByCategoryChart
              categories={summary.byCategory}
              currency={user.currency}
            />
            <UpcomingAlerts alerts={summary.alerts} currency={user.currency} />
          </div>
          <RecentlyPaid
            currency={user.currency}
            payments={summary.recentlyPaid}
          />
        </>
      )}
    </section>
  );
}
