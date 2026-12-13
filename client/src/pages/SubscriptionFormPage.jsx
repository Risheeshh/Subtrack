import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  createSubscription,
  getSubscription,
  updateSubscription,
} from '../api/subscriptions.js';
import ErrorState from '../components/ErrorState.jsx';
import Spinner from '../components/Spinner.jsx';
import SubscriptionForm from '../components/SubscriptionForm.jsx';
import {
  getServerErrorMessage,
  getServerFieldErrors,
} from '../utils/authForm.js';

export default function SubscriptionFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);
  const [subscription, setSubscription] = useState(null);
  const [isLoading, setIsLoading] = useState(isEditing);
  const [loadError, setLoadError] = useState('');
  const [loadVersion, setLoadVersion] = useState(0);
  const [serverError, setServerError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!id) {
      return undefined;
    }

    let active = true;

    getSubscription(id)
      .then((data) => {
        if (active) {
          setSubscription(data);
          setLoadError('');
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(getServerErrorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, loadVersion]);

  function retrySubscriptionLoad() {
    setIsLoading(true);
    setLoadError('');
    setLoadVersion((version) => version + 1);
  }

  async function handleSubmit(payload) {
    setIsSubmitting(true);
    setServerError('');
    setServerFieldErrors({});

    try {
      if (isEditing) {
        await updateSubscription(id, payload);
      } else {
        await createSubscription(payload);
      }

      navigate('/subscriptions', { replace: true });
    } catch (error) {
      setServerError(getServerErrorMessage(error));
      setServerFieldErrors(getServerFieldErrors(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <Spinner label="Loading subscription" />;
  }

  if (loadError) {
    return <ErrorState message={loadError} onRetry={retrySubscriptionLoad} />;
  }

  return (
    <section className="mx-auto max-w-3xl">
      <Link
        className="mb-1 inline-flex text-sm font-semibold text-indigo-700 transition-colors hover:text-indigo-900"
        to="/subscriptions"
      >
        &larr; Back to subscriptions
      </Link>
      <div className="mb-6 mt-4">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
          {isEditing ? 'Update your details' : 'Add a recurring cost'}
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">
          {isEditing ? 'Edit subscription' : 'New subscription'}
        </h1>
      </div>
      <SubscriptionForm
        isEditing={isEditing}
        isSubmitting={isSubmitting}
        onCancel={() => navigate('/subscriptions')}
        onSubmit={handleSubmit}
        serverError={serverError}
        serverFieldErrors={serverFieldErrors}
        subscription={subscription}
      />
    </section>
  );
}
