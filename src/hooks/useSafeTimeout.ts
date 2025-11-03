import { useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for safely managing timeouts that automatically cleans up on unmount
 * and prevents multiple timeouts from running simultaneously.
 */
export const useSafeTimeout = () => {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Cleanup timeout on unmount
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const setSafeTimeout = useCallback((callback: () => void, delay: number) => {
    // Clear any existing timeout before setting a new one
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(callback, delay);
  }, []);

  const clearSafeTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  return { setSafeTimeout, clearSafeTimeout };
};
