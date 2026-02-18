import { useCallback, useEffect, useMemo } from 'react';
import { useMap } from 'react-leaflet';
import { useSearchParams } from 'react-router-dom';

export interface MapNavigation {
  zoom: number;
  center: {
    lat: number;
    lng: number;
  };
}

interface UseMapNavigationOptions {
  onChange?: (navigation: MapNavigation) => void;
}

export const createMapNavigationParamString = (navigation: MapNavigation) => {
  const params = new URLSearchParams();
  params.set('zoom', navigation.zoom.toString());
  params.set('lat', navigation.center.lat.toString());
  params.set('lng', navigation.center.lng.toString());

  return `?${params.toString()}`;
};

export const useMapNavigation = ({ onChange }: UseMapNavigationOptions) => {
  const map = useMap();
  const [searchParams] = useSearchParams();

  const currentMapNavigationFromUrl = useMemo(() => {
    const zoom = searchParams.get('zoom');
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');

    if (!zoom || !lat || !lng) return null;

    const parsedZoom = parseFloat(zoom);
    const parsedLat = parseFloat(decodeURIComponent(lat));
    const parsedLng = parseFloat(decodeURIComponent(lng));

    if ([parsedZoom, parsedLat, parsedLng].some((v) => typeof v !== 'number' || Number.isNaN(v))) {
      return null;
    }

    return {
      zoom: parsedZoom,
      center: {
        lat: parsedLat,
        lng: parsedLng,
      },
    };
  }, [searchParams]);

  const getCurrentMapNavigation = useCallback(() => {
    if (!map) return null;

    return {
      zoom: map.getZoom(),
      center: map.getCenter(),
    };
  }, [map]);

  const updateMapNavigation = useCallback(() => {
    if (map) {
      const zoom = map.getZoom();
      const center = map.getCenter();

      const newUrl = new URL(window.location.href);
      newUrl.searchParams.set('zoom', zoom.toString());
      newUrl.searchParams.set('lat', center.lat.toString());
      newUrl.searchParams.set('lng', center.lng.toString());

      if (onChange) {
        onChange({
          zoom,
          center: {
            lat: center.lat,
            lng: center.lng,
          },
        });
      }

      window.history.replaceState(null, '', newUrl.toString());
    }
  }, [map, onChange]);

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

  return {
    mapNavigation: currentMapNavigationFromUrl,
    updateMapNavigation,
    getCurrentMapNavigation,
  };
};
