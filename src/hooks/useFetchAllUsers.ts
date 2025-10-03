import { useState, useEffect, useCallback } from 'react';
import { useLazyGetUsersQuery } from '../store/api';
import type { User } from '../types/user';

interface UseFetchAllUsersParams {
  customerId?: string | null;
  tenantId?: string;
  textSearch?: string;
  enabled?: boolean;
}

interface UseFetchAllUsersResult {
  data: User[];
  isLoading: boolean;
  isError: boolean;
  error: any;
  refetch: () => Promise<void>;
}

/**
 * Custom hook to fetch all users across multiple pages
 * Automatically handles pagination by making multiple API calls
 * 
 * @param params - Query parameters (customerId, tenantId, textSearch)
 * @param enabled - Whether to automatically fetch on mount (default: true)
 * @returns Object with data, loading state, error state, and refetch function
 * 
 * @example
 * const { data: allUsers, isLoading, refetch } = useFetchAllUsers({
 *   customerId: device?.customerId,
 *   enabled: Boolean(device?.customerId)
 * });
 */
export function useFetchAllUsers(
  params: UseFetchAllUsersParams = {},
  enabled: boolean = true
): UseFetchAllUsersResult {
  const [trigger] = useLazyGetUsersQuery();
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<any>(null);

  const fetchAllUsers = useCallback(async () => {
    if (!enabled) {
      return;
    }

    setIsLoading(true);
    setIsError(false);
    setError(null);
    
    const users: User[] = [];
    let currentPage = 1;
    let hasMore = true;
    const pageSize = 100; // Maximum allowed by API

    try {
      while (hasMore) {
        const result = await trigger({
          ...params,
          page: currentPage,
          limit: pageSize,
        }).unwrap();

        if (result.users && result.users.length > 0) {
          users.push(...result.users);
        }

        hasMore = result.hasNext || false;
        currentPage++;

        // Safety check to prevent infinite loops
        if (currentPage > 1000) {
          console.warn('useFetchAllUsers: Exceeded maximum page count (1000), stopping pagination');
          break;
        }
      }

      setAllUsers(users);
      setIsLoading(false);
    } catch (err: any) {
      console.error('Error fetching all users:', err);
      setIsError(true);
      setError(err);
      setIsLoading(false);
      setAllUsers([]);
    }
  }, [trigger, params.customerId, params.tenantId, params.textSearch, enabled]);

  // Fetch on mount and when params change
  useEffect(() => {
    if (enabled) {
      fetchAllUsers();
    }
  }, [fetchAllUsers, enabled]);

  return {
    data: allUsers,
    isLoading,
    isError,
    error,
    refetch: fetchAllUsers,
  };
}
