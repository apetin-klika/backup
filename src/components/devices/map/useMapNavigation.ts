import { useCallback, useMemo } from 'react';
import { useMap } from 'react-leaflet';
import { useSearchParams } from 'react-router-dom';

export const useMapNavigation = () => {
  const map = useMap();
  const [searchParams] = useSearchParams();

  const currentMapNavigation = useMemo(() => {
    const zoom = searchParams.get('zoom');
    const north = searchParams.get('north');
    const south = searchParams.get('south');
    const east = searchParams.get('east');
    const west = searchParams.get('west');

    if (!zoom || !north || !south || !east || !west) return null;

    const parsedZoom = parseFloat(zoom);
    const parsedNorth = parseFloat(decodeURIComponent(north));
    const parsedSouth = parseFloat(decodeURIComponent(south));
    const parsedEast = parseFloat(decodeURIComponent(east));
    const parsedWest = parseFloat(decodeURIComponent(west));

    if (
      [parsedZoom, parsedNorth, parsedSouth, parsedEast, parsedWest].some(
        (v) => typeof v !== 'number' || Number.isNaN(v),
      )
    ) {
      return null;
    }

    return {
      zoom: parsedZoom,
      bounds: {
        north: parsedNorth,
        south: parsedSouth,
        east: parsedEast,
        west: parsedWest,
      },
    };
  }, [searchParams]);

  const updateMapNavigation = useCallback(() => {
    if (map) {
      const zoom = map.getZoom();
      const bounds = map.getBounds();

      const newUrl = new URL(window.location.href);
      newUrl.searchParams.set('zoom', zoom.toString());
      newUrl.searchParams.set('north', encodeURIComponent(JSON.stringify(bounds.getNorth())));
      newUrl.searchParams.set('south', encodeURIComponent(JSON.stringify(bounds.getSouth())));
      newUrl.searchParams.set('east', encodeURIComponent(JSON.stringify(bounds.getEast())));
      newUrl.searchParams.set('west', encodeURIComponent(JSON.stringify(bounds.getWest())));

      window.history.replaceState(null, '', newUrl.toString());
    }
  }, [map]);

  return { mapNavigation: currentMapNavigation, updateMapNavigation };
};
