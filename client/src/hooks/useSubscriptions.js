import { useCallback, useEffect, useState } from 'react';
import { getSubscriptions } from '../api/subscriptions.js';
import { getServerErrorMessage } from '../utils/authForm.js';

export default function useSubscriptions({
  category = '',
  order = 'asc',
  search = '',
  sort = 'nextBilling',
  status = '',
} = {}) {
  const [subscriptions, setSubscriptions] = useState([]);
  const [error, setError] = useState('');
  const [loadVersion, setLoadVersion] = useState(0);
  const [completedRequestKey, setCompletedRequestKey] = useState('');
  const requestKey = JSON.stringify([
    category,
    order,
    search,
    sort,
    status,
    loadVersion,
  ]);

  useEffect(() => {
    let active = true;
    const params = { order, sort };
    if (category) {
      params.category = category;
    }
    if (search) {
      params.search = search;
    }
    if (status) {
      params.status = status;
    }

    getSubscriptions(params)
      .then((data) => {
        if (active) {
          setSubscriptions(data);
          setError('');
          setCompletedRequestKey(requestKey);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getServerErrorMessage(requestError));
          setCompletedRequestKey(requestKey);
        }
      });

    return () => {
      active = false;
    };
  }, [category, order, requestKey, search, sort, status]);

  const refresh = useCallback(() => {
    setLoadVersion((version) => version + 1);
  }, []);

  const replaceSubscription = useCallback((updatedSubscription) => {
    setSubscriptions((currentSubscriptions) => {
      const matchesFilters =
        (!status || updatedSubscription.status === status) &&
        (!category || updatedSubscription.category === category) &&
        (!search ||
          updatedSubscription.name
            .toLowerCase()
            .includes(search.toLowerCase()));

      return currentSubscriptions.flatMap((subscription) => {
        if (subscription._id !== updatedSubscription._id) {
          return [subscription];
        }

        return matchesFilters
          ? [{ ...subscription, ...updatedSubscription }]
          : [];
      });
    });
  }, [category, search, status]);

  const removeSubscription = useCallback((subscriptionId) => {
    setSubscriptions((currentSubscriptions) =>
      currentSubscriptions.filter(
        (subscription) => subscription._id !== subscriptionId,
      ),
    );
  }, []);

  return {
    subscriptions,
    isLoading: completedRequestKey !== requestKey,
    error,
    refresh,
    replaceSubscription,
    removeSubscription,
  };
}
