import { useCallback, useEffect, useState } from 'react';
import { getSummary } from '../api/summary.js';
import { getServerErrorMessage } from '../utils/authForm.js';

export default function useSummary() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [requestVersion, setRequestVersion] = useState(0);
  const [completedRequestVersion, setCompletedRequestVersion] = useState(-1);
  const isLoading = completedRequestVersion !== requestVersion;

  useEffect(() => {
    let active = true;

    getSummary()
      .then((data) => {
        if (active) {
          setSummary(data);
          setError('');
          setCompletedRequestVersion(requestVersion);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getServerErrorMessage(requestError));
          setCompletedRequestVersion(requestVersion);
        }
      });

    return () => {
      active = false;
    };
  }, [requestVersion]);

  const refresh = useCallback(() => {
    setRequestVersion((version) => version + 1);
  }, []);

  return { summary, error, isLoading, refresh };
}
