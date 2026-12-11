import { useCallback, useEffect, useState } from 'react';
import { getSubscriptions } from '../api/subscriptions.js';
import { getServerErrorMessage } from '../utils/authForm.js';

export default function useSubscriptions() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadVersion, setLoadVersion] = useState(0);

  useEffect(() => {
    let active = true;

    getSubscriptions()
      .then((data) => {
        if (active) {
          setSubscriptions(data);
          setError('');
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getServerErrorMessage(requestError));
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
  }, [loadVersion]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setLoadVersion((version) => version + 1);
  }, []);

  const replaceSubscription = useCallback((updatedSubscription) => {
    setSubscriptions((currentSubscriptions) =>
      currentSubscriptions.map((subscription) =>
        subscription._id === updatedSubscription._id
          ? updatedSubscription
          : subscription,
      ),
    );
  }, []);

  const removeSubscription = useCallback((subscriptionId) => {
    setSubscriptions((currentSubscriptions) =>
      currentSubscriptions.filter(
        (subscription) => subscription._id !== subscriptionId,
      ),
    );
  }, []);

  return {
    subscriptions,
    isLoading,
    error,
    refresh,
    replaceSubscription,
    removeSubscription,
  };
}
