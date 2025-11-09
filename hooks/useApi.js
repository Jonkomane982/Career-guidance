import { useState, useCallback } from 'react';

// Simple API hook without complex imports
const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const callApi = useCallback(async (apiCall, options = {}) => {
    const { showLoading = true } = options;

    if (showLoading) setLoading(true);
    setError(null);

    try {
      const response = await apiCall;
      return {
        success: true,
        data: response.data.data,
        message: response.data.message
      };
    } catch (err) {
      const errorMessage = err.response?.data?.error?.message || 'Request failed';
      setError(errorMessage);
      return { 
        success: false, 
        error: errorMessage 
      };
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    loading,
    error,
    callApi,
    clearError
  };
};

export default useApi;