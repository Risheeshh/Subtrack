import { useCallback, useState } from 'react';
import {
  deleteSubscription,
  updateSubscriptionStatus,
} from '../api/subscriptions.js';
import ConfirmationDialog from '../components/ConfirmationDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Spinner from '../components/Spinner.jsx';
import SubscriptionCard from '../components/SubscriptionCard.jsx';
import Toast from '../components/Toast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useSubscriptions from '../hooks/useSubscriptions.js';
import { getServerErrorMessage } from '../utils/authForm.js';
import { SUBSCRIPTION_STATUS } from '../utils/constants.js';
import { Link } from 'react-router-dom';

export default function SubscriptionsPage() {
  const { user } = useAuth();
  const {
    subscriptions,
    isLoading,
    error,
    refresh,
    replaceSubscription,
    removeSubscription,
  } = useSubscriptions();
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
              isDisabled={isMutating}
              key={subscription._id}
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
