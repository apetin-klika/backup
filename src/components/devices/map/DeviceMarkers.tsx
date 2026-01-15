import { useEffect } from 'react';
import { L } from '../../../utils/leafletConfig';
import 'leaflet.markercluster';
import 'leaflet.markercluster.layersupport';
import { type DeviceSnapshot } from './utils';
import { DevicePopup } from './DevicePopup';
import { createRoot } from 'react-dom/client';
import deviceIconUrl from './device_icon.png';
import sirenIconUrl from './siren_icon.png';
import lightsIconUrl from './lights_icon.png';
import { DeviceTooltip } from './DeviceTooltip';
import { type NavigateFunction } from 'react-router-dom';
import { createComparisonClusterMarker } from './createComparisonClusterMarker';
import type { DeviceType } from '../../../types/device';

const deviceIcon = new L.Icon({
  iconUrl: deviceIconUrl,
  iconSize: [33, 50],
});

const sirenIcon = new L.Icon({
  iconUrl: sirenIconUrl,
  iconSize: [33, 40],
});

const lightsIcon = new L.Icon({
  iconUrl: lightsIconUrl,
  iconSize: [33, 40],
});

const selectedDeviceIcon = new L.Icon({
  iconUrl: deviceIconUrl,
  iconSize: [45, 68],
  className: 'selected-device-icon',
});

const EMPTY_COMPARISON_DEVICE_IDS: string[] = [];

// Create comparison icons for each index
const createComparisonIcon = (index: number) =>
  new L.Icon({
    iconUrl: deviceIconUrl,
    iconSize: [38, 57],
    className: `comparison-device-icon-${index}`,
  });

const getMarkerIconByType = (type: DeviceType) => {
  switch (type) {
    case 'HWWS':
      return sirenIcon;
    case 'LWC':
      return lightsIcon;
    default:
      return deviceIcon;
  }
};

// const layerGroups: Record<DeviceType, L.LayerGroup> | null = {
//   HWWS: L.layerGroup(),
//   LWC: L.layerGroup(),
//   AWARE: L.layerGroup(),
//   ALERT2: L.layerGroup(),
// };

export function DeviceMarkers({
  data,
  map,
  navigate,
  dashboardId,
  selectedDeviceId,
  comparisonDeviceIds,
  onComparisonDeviceToggle,
  canAddMoreDevices = true,
}: {
  data: DeviceSnapshot[];
  map: L.Map;
  dashboardId?: string;
  navigate?: NavigateFunction;
  selectedDeviceId?: string;
  comparisonDeviceIds?: string[];
  onComparisonDeviceToggle?: (deviceIds: string[]) => void;
  canAddMoreDevices?: boolean;
}) {
  //   const layerGroups = useRef<Record<DeviceType, L.LayerGroup>>({
  //     HWWS: L.layerGroup(),
  //     LWC: L.layerGroup(),
  //     AWARE: L.layerGroup(),
  //     ALERT2: L.layerGroup(),
  //   });
  //   const layerControl = useRef<L.Control.Layers | null>(null);

  useEffect(() => {
    console.log('Rendering DeviceMarkers with data:', data);
    const comparisonIds = comparisonDeviceIds ?? EMPTY_COMPARISON_DEVICE_IDS;

    const markers = L.markerClusterGroup({
      iconCreateFunction: (cluster) => createComparisonClusterMarker(cluster, selectedDeviceId, comparisonIds),
      maxClusterRadius: 80,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
    });

    data.forEach((telemetryItem) => {
      const latitude = telemetryItem?.lat ? Number(telemetryItem.lat) : undefined;
      const longitude = telemetryItem?.lon ? Number(telemetryItem.lon) : undefined;

      if (latitude && longitude) {
        const isSelected = selectedDeviceId === telemetryItem.id;
        const comparisonIndex = comparisonIds.indexOf(telemetryItem.id);
        const isComparison = comparisonIndex !== -1;

        // Determine icon based on selection state
        let markerIcon = getMarkerIconByType(telemetryItem.type as DeviceType);
        let zOffset = 0;
        if (isSelected) {
          markerIcon = selectedDeviceIcon;
          zOffset = 1000;
        } else if (isComparison) {
          markerIcon = createComparisonIcon(comparisonIndex);
          zOffset = 500;
        }

        const marker = L.marker([latitude, longitude], {
          icon: markerIcon,
          zIndexOffset: zOffset,
          // Store device ID for cluster categorization
          deviceId: telemetryItem.id,
          type: telemetryItem.type,
        } as any);

        // Handler for comparison toggle
        const handleComparisonToggle = () => {
          if (telemetryItem.id !== selectedDeviceId && onComparisonDeviceToggle) {
            if (isComparison) {
              onComparisonDeviceToggle(comparisonIds.filter((id) => id !== telemetryItem.id));
            } else if (canAddMoreDevices) {
              onComparisonDeviceToggle([...comparisonIds, telemetryItem.id]);
            }
          }
        };

        const popupNode = document.createElement('div');
        const popupRoot = createRoot(popupNode);
        popupRoot.render(
          <DevicePopup
            telemetryItem={telemetryItem}
            dashboardId={dashboardId}
            navigate={navigate}
            isSelected={isSelected}
            isComparison={isComparison}
            canAddToComparison={canAddMoreDevices}
            onComparisonToggle={onComparisonDeviceToggle ? handleComparisonToggle : undefined}
          />,
        );
        marker.bindPopup(popupNode, { maxWidth: 350 });

        const tooltipNode = document.createElement('div');
        const tooltipRoot = createRoot(tooltipNode);
        tooltipRoot.render(<DeviceTooltip name={telemetryItem.name} />);

        const tooltip = marker.bindTooltip(tooltipNode, {
          permanent: true,
          direction: 'top',
          offset: [0, -10],
          className: 'device-label',
          interactive: true,
        });

        // Open popup on marker click
        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
        });

        tooltip.on('add', () => {
          const tooltipElement = tooltip.getElement();
          if (tooltipElement) {
            tooltipElement.style.cursor = 'pointer';
            tooltipElement.style.pointerEvents = 'auto';
            tooltipElement.addEventListener('click', (e) => {
              e.stopPropagation();
              e.preventDefault();
              marker.openPopup();
            });
          }
        });
        // if (layerGroups.current) {
        //   const deviceType = telemetryItem.type;
        //   layerGroups.current[deviceType as DeviceType].addLayer(marker);
        // }
        markers.addLayer(marker);
      }
    });
    // if (layerGroups.current) {
    //   if (layerControl.current) {
    //     map.removeControl(layerControl.current);
    //   }

    //   markers.addTo(map);
    //   markers.checkIn(Object.values(layerGroups.current));
    //   layerGroups.current.AWARE.addTo(map);
    //   layerControl.current = L.control.layers(undefined, layerGroups.current).addTo(map);
    // }

    markers.addTo(map);

    if (markers.getLayers().length > 0) {
      map.fitBounds(markers.getBounds());
    }
  }, [map, data, selectedDeviceId, comparisonDeviceIds, onComparisonDeviceToggle, canAddMoreDevices]);

  return null;
}
