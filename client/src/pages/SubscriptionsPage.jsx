import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Spinner from '../components/Spinner.jsx';
import SubscriptionCard from '../components/SubscriptionCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useSubscriptions from '../hooks/useSubscriptions.js';
import { Link } from 'react-router-dom';

export default function SubscriptionsPage() {
  const { user } = useAuth();
  const { subscriptions, isLoading, error, refresh } = useSubscriptions();

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
            Your recurring costs
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Subscriptions
          </h1>
        </div>
        <Link
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          to="/subscriptions/new"
        >
          Add subscription
        </Link>
      </div>

      {isLoading ? (
        <Spinner label="Loading subscriptions" />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : subscriptions.length === 0 ? (
        <EmptyState
          description="Add a subscription or free trial to keep its renewal date and cost in view."
          title="No subscriptions yet"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {subscriptions.map((subscription) => (
            <SubscriptionCard
              currency={user.currency}
              key={subscription._id}
              subscription={subscription}
            />
          ))}
        </div>
      )}
    </section>
  );
}
