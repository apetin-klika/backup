import { useCallback, useEffect, useMemo } from 'react';
import { useMap } from 'react-leaflet';
import { useParams } from 'react-router-dom';

const MAP_NAVIGATION_STORAGE_KEY = 'mapNavigation';

interface MapNavigationState {
  zoom: number;
  bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
}

const getStoredMapNavigation = (dashboardId: string): MapNavigationState | null => {
  try {
    const stored = localStorage.getItem(`${MAP_NAVIGATION_STORAGE_KEY}_${dashboardId}`);
    if (!stored) return null;

    const parsed = JSON.parse(stored) as MapNavigationState;
    const { zoom, bounds } = parsed;

    if (
      typeof zoom !== 'number' ||
      Number.isNaN(zoom) ||
      !bounds ||
      [bounds.north, bounds.south, bounds.east, bounds.west].some((v) => typeof v !== 'number' || Number.isNaN(v))
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
};

const saveMapNavigation = (state: MapNavigationState, dashboardId: string): void => {
  localStorage.setItem(`${MAP_NAVIGATION_STORAGE_KEY}_${dashboardId}`, JSON.stringify(state));
};

export const clearMapNavigation = (): void => {
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (key && key.startsWith(MAP_NAVIGATION_STORAGE_KEY)) {
      window.localStorage.removeItem(key);
    }
  }
};

export const useMapNavigation = () => {
  const map = useMap();
  const { id: dashboardId, deviceId } = useParams<{ id: string; deviceId?: string }>();

  const currentMapNavigation = useMemo(() => (dashboardId ? getStoredMapNavigation(dashboardId) : null), [dashboardId]);

  const updateMapNavigation = useCallback(() => {
    if (map && dashboardId && !deviceId) {
      const zoom = map.getZoom();
      const bounds = map.getBounds();

      saveMapNavigation(
        {
          zoom,
          bounds: {
            north: bounds.getNorth(),
            south: bounds.getSouth(),
            east: bounds.getEast(),
            west: bounds.getWest(),
          },
        },
        dashboardId,
      );
    }
  }, [map, dashboardId, deviceId]);

  // Auto-save map navigation state on zoom/move changes
  useEffect(() => {
    if (!map) return;

    const handleMapChange = () => {
      updateMapNavigation();
    };

    map.on('moveend', handleMapChange);

    return () => {
      map.off('moveend', handleMapChange);
    };
  }, [map, updateMapNavigation]);

  return { mapNavigation: currentMapNavigation, updateMapNavigation };
};
