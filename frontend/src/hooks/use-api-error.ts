'use client';

import { useCallback, useState } from 'react';
import { useToast } from '@/providers/toast-provider';
import { AxiosError } from 'axios';

interface ApiErrorResponse {
  message?: string;
  error?: string;
  success?: boolean;
  errors?: Array<{ field: string; message: string }>;
  code?: string;
}

interface UseApiErrorReturn {
  error: ApiErrorResponse | null;
  isError: boolean;
  clearError: () => void;
  handleError: (err: unknown, defaultMessage?: string) => string;
  getFieldError: (field: string) => string | undefined;
}

export function useApiError(): UseApiErrorReturn {
  const { error: showError } = useToast();
  const [error, setError] = useState<ApiErrorResponse | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const handleError = useCallback((err: unknown, defaultMessage = 'An error occurred'): string => {
    console.error('[useApiError] Handling error:', err);
    
    let errorMessage = defaultMessage;

    if (err instanceof AxiosError) {
      const response = err.response?.data as ApiErrorResponse;
      
      if (err.code === 'ERR_NETWORK' || err.message === 'Network Error') {
        errorMessage = 'Cannot connect to server. Please check your connection.';
        showError(errorMessage);
        setError({ message: errorMessage, error: 'NETWORK_ERROR', success: false });
        return errorMessage;
      }

      if (response) {
        setError(response);

        // Extract the most user-friendly message
        if (response.errors && Array.isArray(response.errors) && response.errors.length > 0) {
          errorMessage = response.errors[0].message;
        } else if (response.message) {
          errorMessage = response.message;
        } else if (err.response?.status === 401) {
          errorMessage = 'You are not authenticated. Please log in.';
        } else if (err.response?.status === 403) {
          errorMessage = 'You do not have permission to perform this action.';
        } else if (err.response?.status === 404) {
          errorMessage = 'The requested resource was not found.';
        } else if (err.response?.status === 409) {
          errorMessage = 'A conflict occurred. The resource may already exist.';
        } else if (err.response?.status === 400) {
          errorMessage = 'Invalid request. Please check your input.';
        }
      } else {
        errorMessage = err.message || defaultMessage;
      }
    } else if (err instanceof Error) {
      errorMessage = err.message || defaultMessage;
      setError({ message: errorMessage, error: err.name, success: false });
    }

    showError(errorMessage);
    return errorMessage;
  }, [showError]);

  const getFieldError = useCallback((field: string): string | undefined => {
    if (!error?.errors) return undefined;
    return error.errors.find(e => e.field === field)?.message;
  }, [error]);

  return {
    error,
    isError: !!error,
    clearError,
    handleError,
    getFieldError,
  };
}

// Utility function to extract error message from any error type
export function getErrorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    const response = err.response?.data as ApiErrorResponse;
    
    if (err.code === 'ERR_NETWORK' || err.message === 'Network Error') {
      return 'Cannot connect to server. Please check your connection.';
    }

    if (response?.errors && Array.isArray(response.errors) && response.errors.length > 0) {
      return response.errors[0].message;
    }
    if (response?.message) {
      return response.message;
    }
    if (err.response?.status === 401) {
      return 'You are not authenticated. Please log in.';
    }
    if (err.response?.status === 403) {
      return 'You do not have permission.';
    }
    if (err.response?.status === 404) {
      return 'Resource not found.';
    }
    if (err.response?.status === 409) {
      return 'A conflict occurred. The resource may already exist.';
    }
    if (err.response?.status === 400) {
      return 'Invalid request. Please check your input.';
    }
    if (!err.response) {
      return 'Network error. Please check your connection.';
    }
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'An unexpected error occurred';
}

// Utility to format validation errors into a record
export function formatValidationErrors(errors: Array<{ field: string; message: string }>): Record<string, string> {
  const formatted: Record<string, string> = {};
  errors.forEach(err => {
    formatted[err.field] = err.message;
  });
  return formatted;
}

export default useApiError;
