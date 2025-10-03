/**
 * Pagination helper utilities for fetching all pages of data from paginated API endpoints
 * 
 * This module provides utilities to automatically fetch all pages from APIs that
 * use pagination (limit + page + hasNext pattern). The maximum page size is 100.
 * 
 * @example Creating a custom hook for any entity
 * ```typescript
 * // In hooks/useFetchAllDevices.ts
 * import { useState, useEffect, useCallback } from 'react';
 * import { useLazyGetDevicesQuery } from '../store/api';
 * import type { Device } from '../types/device';
 * 
 * export function useFetchAllDevices(params = {}, enabled = true) {
 *   const [trigger] = useLazyGetDevicesQuery();
 *   const [allDevices, setAllDevices] = useState<Device[]>([]);
 *   const [isLoading, setIsLoading] = useState(false);
 *   const [isError, setIsError] = useState(false);
 * 
 *   const fetchAllDevices = useCallback(async () => {
 *     if (!enabled) return;
 *     
 *     setIsLoading(true);
 *     const devices: Device[] = [];
 *     let currentPage = 1;
 *     let hasMore = true;
 * 
 *     try {
 *       while (hasMore) {
 *         const result = await trigger({
 *           ...params,
 *           page: currentPage,
 *           limit: 100, // Max page size
 *         }).unwrap();
 * 
 *         if (result.devices) {
 *           devices.push(...result.devices);
 *         }
 *         hasMore = result.hasNext || false;
 *         currentPage++;
 *       }
 *       setAllDevices(devices);
 *     } catch (err) {
 *       setIsError(true);
 *     } finally {
 *       setIsLoading(false);
 *     }
 *   }, [trigger, params, enabled]);
 * 
 *   useEffect(() => {
 *     if (enabled) fetchAllDevices();
 *   }, [fetchAllDevices, enabled]);
 * 
 *   return { data: allDevices, isLoading, isError, refetch: fetchAllDevices };
 * }
 * ```
 */

interface PaginatedResponse<T> {
  data?: T[];
  users?: T[];
  devices?: T[];
  customers?: T[];
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

interface FetchPageParams {
  page: number;
  limit: number;
  [key: string]: any;
}

/**
 * Fetches all pages of data from a paginated API endpoint
 * 
 * @param fetchFunction - The API query function that returns paginated data
 * @param params - Base parameters for the query (excluding page/limit)
 * @param pageSize - Number of items per page (default: 100)
 * @returns Promise<T[]> - Array of all items across all pages
 * 
 * @example
 * const allUsers = await fetchAllPages(
 *   (params) => dispatch(userApi.endpoints.getUsers.initiate(params)).unwrap(),
 *   { customerId: 'customer-123' }
 * );
 */
export async function fetchAllPages<T>(
  fetchFunction: (params: FetchPageParams) => Promise<PaginatedResponse<T>>,
  params: Record<string, any> = {},
  pageSize: number = 100
): Promise<T[]> {
  const allItems: T[] = [];
  let currentPage = 1;
  let hasMore = true;

  while (hasMore) {
    try {
      const response = await fetchFunction({
        ...params,
        page: currentPage,
        limit: pageSize,
      });

      // Extract data from various possible response formats
      const items = response.data || response.users || response.devices || response.customers || [];
      allItems.push(...items);

      // Check if there are more pages
      hasMore = response.hasNext || false;
      currentPage++;

      // Safety check to prevent infinite loops
      if (currentPage > 1000) {
        console.warn('fetchAllPages: Exceeded maximum page count (1000), stopping pagination');
        break;
      }
    } catch (error) {
      console.error('Error fetching page:', currentPage, error);
      throw error;
    }
  }

  return allItems;
}

/**
 * Hook-friendly version that fetches all pages with loading state
 * Useful when you need to fetch all data within a component
 * 
 * @example
 * const { data: allUsers, isLoading, error } = useFetchAllPages(
 *   async (params) => {
 *     const result = await dispatch(userApi.endpoints.getUsers.initiate(params));
 *     return result.data;
 *   },
 *   { customerId: 'customer-123' },
 *   [customerId] // dependencies
 * );
 */
export function useFetchAllPagesCallback<T>(
  fetchFunction: (params: FetchPageParams) => Promise<PaginatedResponse<T>>,
  params: Record<string, any> = {},
  pageSize: number = 100
): () => Promise<T[]> {
  return async () => {
    return fetchAllPages(fetchFunction, params, pageSize);
  };
}
