import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Spinner from '../components/Spinner.jsx';
import SubscriptionCard from '../components/SubscriptionCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useSubscriptions from '../hooks/useSubscriptions.js';

export default function SubscriptionsPage() {
  const { user } = useAuth();
  const { subscriptions, isLoading, error, refresh } = useSubscriptions();

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
          Your recurring costs
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Subscriptions
        </h1>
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
