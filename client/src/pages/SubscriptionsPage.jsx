import { useCallback, useEffect, useState } from 'react';
import {
  deleteSubscription,
  markSubscriptionPaid,
  updateSubscriptionStatus,
} from '../api/subscriptions.js';
import ConfirmationDialog from '../components/ConfirmationDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import StatusGuide from '../components/StatusGuide.jsx';
import Spinner from '../components/Spinner.jsx';
import SubscriptionCard from '../components/SubscriptionCard.jsx';
import Toast from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useSubscriptions from '../hooks/useSubscriptions.js';
import { getServerErrorMessage } from '../utils/authForm.js';
import {
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
  SUBSCRIPTION_STATUS,
} from '../utils/constants.js';
import { Link } from 'react-router-dom';

export default function SubscriptionsPage() {
  const { user } = useAuth();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    status: '',
    sort: 'nextBilling',
    order: 'asc',
  });
  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setSearch(searchInput.trim()),
      300,
    );
    return () => window.clearTimeout(timeoutId);
  }, [searchInput]);

  const {
    subscriptions,
    isLoading,
    error,
    refresh,
    replaceSubscription,
    removeSubscription,
  } = useSubscriptions({ ...filters, search });
  const [pendingAction, setPendingAction] = useState(null);
  const [isMutating, setIsMutating] = useState(false);
  const [toast, setToast] = useState(null);
  const dismissToast = useCallback(() => setToast(null), []);

  const saveStatus = async (subscription, status) => {
    const updatedSubscription = await updateSubscriptionStatus(
      subscription._id,
      status,
    );
    replaceSubscription(updatedSubscription);
    setToast({
      message: `${subscription.name} status updated to ${status}.`,
      type: 'success',
    });
  };

  const changeStatus = async (subscription, status) => {
    setIsMutating(true);
    try {
      await saveStatus(subscription, status);
    } catch (requestError) {
      setToast({ message: getServerErrorMessage(requestError), type: 'error' });
    } finally {
      setIsMutating(false);
    }
  };

  const markPaid = async (subscription) => {
    setIsMutating(true);
    try {
      const updatedSubscription = await markSubscriptionPaid(subscription._id);
      replaceSubscription(updatedSubscription);
      setToast({
        message:
          subscription.status === SUBSCRIPTION_STATUS.TRIAL
            ? `${subscription.name} subscribed.`
            : `${subscription.name} marked as paid.`,
        type: 'success',
      });
    } catch (requestError) {
      setToast({ message: getServerErrorMessage(requestError), type: 'error' });
    } finally {
      setIsMutating(false);
    }
  };

  const requestStatusChange = (subscription, status) => {
    if (status === SUBSCRIPTION_STATUS.CANCELLED) {
      setPendingAction({ type: 'status', status, subscription });
      return;
    }

    void changeStatus(subscription, status);
  };

  const runPendingAction = async () => {
    if (!pendingAction) {
      return;
    }

    setIsMutating(true);
    try {
      const { subscription } = pendingAction;
      if (pendingAction.type === 'delete') {
        await deleteSubscription(subscription._id);
        removeSubscription(subscription._id);
        setToast({ message: `${subscription.name} deleted.`, type: 'success' });
      } else {
        await saveStatus(subscription, pendingAction.status);
      }
    } catch (requestError) {
      setToast({ message: getServerErrorMessage(requestError), type: 'error' });
    } finally {
      setIsMutating(false);
      setPendingAction(null);
    }
  };

  const dialogDetails = pendingAction
    ? pendingAction.type === 'delete'
      ? {
          confirmLabel: 'Delete subscription',
          message: `Delete ${pendingAction.subscription.name}? This cannot be undone.`,
          title: 'Delete subscription?',
        }
      : {
          confirmLabel: 'Cancel subscription',
          message: `Cancel ${pendingAction.subscription.name}? You can reactivate it later.`,
          title: 'Cancel subscription?',
        }
    : null;
  const hasFilters =
    Boolean(searchInput) ||
    Boolean(filters.category) ||
    Boolean(filters.status) ||
    filters.sort !== 'nextBilling' ||
    filters.order !== 'asc';

  const updateFilter = (event) => {
    const { name, value } = event.target;
    setFilters((currentFilters) => ({ ...currentFilters, [name]: value }));
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setFilters({
      category: '',
      status: '',
      sort: 'nextBilling',
      order: 'asc',
    });
  };

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
            Your recurring costs
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">
            Subscriptions
          </h1>
        </div>
        <Link
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700"
          to="/subscriptions/new"
        >
          Add subscription
        </Link>
      </div>

      <StatusGuide />

      <div className="app-card mb-6 rounded-xl border p-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block text-sm font-medium text-slate-700">
            Search by name
            <input
              autoComplete="off"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              maxLength={80}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="e.g. Music"
              type="search"
              value={searchInput}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Category
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              name="category"
              onChange={updateFilter}
              value={filters.category}
            >
              <option value="">All categories</option>
              {SUBSCRIPTION_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Status
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              name="status"
              onChange={updateFilter}
              value={filters.status}
            >
              <option value="">All statuses</option>
              {SUBSCRIPTION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Sort by
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              name="sort"
              onChange={updateFilter}
              value={filters.sort}
            >
              <option value="nextBilling">Next billing</option>
              <option value="cost">Monthly cost</option>
              <option value="name">Name</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Order
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              name="order"
              onChange={updateFilter}
              value={filters.order}
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </label>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm text-slate-500">
            {isLoading
              ? 'Updating results...'
              : `${subscriptions.length} subscription${subscriptions.length === 1 ? '' : 's'}`}
          </p>
          {hasFilters && (
            <button
              className="rounded-md px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
              onClick={clearFilters}
              type="button"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <Spinner label="Loading subscriptions" />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : subscriptions.length === 0 ? (
        <EmptyState
          description={
            hasFilters
              ? 'Try changing or clearing the selected filters.'
              : 'Add a subscription or free trial to keep its renewal date and cost in view.'
          }
          title={hasFilters ? 'No matching subscriptions' : 'No subscriptions yet'}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {subscriptions.map((subscription) => (
            <SubscriptionCard
              currency={user.currency}
              isDisabled={isMutating}
              key={subscription._id}
              onMarkPaid={markPaid}
              onDelete={(selectedSubscription) =>
                setPendingAction({
                  type: 'delete',
                  subscription: selectedSubscription,
                })
              }
              onStatusChange={requestStatusChange}
              subscription={subscription}
            />
          ))}
        </div>
      )}
      {dialogDetails && (
        <ConfirmationDialog
          {...dialogDetails}
          isOpen={Boolean(pendingAction)}
          isPending={isMutating}
          onCancel={() => setPendingAction(null)}
          onConfirm={() => void runPendingAction()}
        />
      )}
      {toast && (
        <Toast
          message={toast.message}
          onDismiss={dismissToast}
          type={toast.type}
        />
      )}
    </section>
  );
}
