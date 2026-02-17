import { useCallback, useEffect, useMemo } from 'react';
import { useMap } from 'react-leaflet';
import { useSearchParams } from 'react-router-dom';

export const useMapNavigation = () => {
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

  const getMapNavigationSearchParams = useCallback(() => {
    const currentNavigation = getCurrentMapNavigation();
    if (!currentNavigation) return '';

    const { zoom, center } = currentNavigation;
    const params = new URLSearchParams();
    params.set('zoom', zoom.toString());
    params.set('lat', center.lat.toString());
    params.set('lng', center.lng.toString());

    return `?${params.toString()}`;
  }, [getCurrentMapNavigation]);

  const updateMapNavigation = useCallback(() => {
    if (map) {
      const zoom = map.getZoom();
      const center = map.getCenter();

      const newUrl = new URL(window.location.href);
      newUrl.searchParams.set('zoom', zoom.toString());
      newUrl.searchParams.set('lat', center.lat.toString());
      newUrl.searchParams.set('lng', center.lng.toString());

      window.history.replaceState(null, '', newUrl.toString());
    }
  }, [map]);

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
    getMapNavigationSearchParams,
  };
};
