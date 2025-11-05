import { useMemo } from 'react';
import { useGetAttributesForDeviceQuery } from '../store/api';
import type { AttributeScope } from '../types/telemetry';

interface UseDeviceAttributesOptions {
  deviceId?: string;
  scope?: AttributeScope;
  keys?: string[];
}

interface DeviceAttributesMap {
  [key: string]: string | number | boolean | object | null;
}

/**
 * Hook to fetch device attributes and provide them as a key-value map
 * @param options - Configuration options for fetching attributes
 * @returns Object containing attributes map, loading state, and error
 */
export const useDeviceAttributes = ({ deviceId, scope, keys }: UseDeviceAttributesOptions) => {
  const { data: attributesData, isLoading, error } = useGetAttributesForDeviceQuery(
    {
      deviceId: deviceId || '',
      scope,
      keys,
    },
    {
      skip: !deviceId,
      refetchOnMountOrArgChange: true,
    },
  );

  const attributesMap = useMemo(() => {
    if (!attributesData) return {};

    return attributesData.reduce((acc, attr) => {
      acc[attr.key] = attr.value;
      return acc;
    }, {} as DeviceAttributesMap);
  }, [attributesData]);

  return {
    attributes: attributesMap,
    attributesRaw: attributesData,
    isLoading,
    error,
  };
};

/**
 * Helper hook to get a specific attribute value with type safety
 */
export const useDeviceAttribute = <T = any>(
  deviceId: string | undefined,
  scope: AttributeScope,
  key: string,
): { value: T | undefined; isLoading: boolean } => {
  const { attributes, isLoading } = useDeviceAttributes({
    deviceId,
    scope,
    keys: [key],
  });

  return {
    value: attributes[key] as T | undefined,
    isLoading,
  };
};
