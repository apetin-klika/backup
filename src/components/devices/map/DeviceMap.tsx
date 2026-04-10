import React, { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { LayerGroup, LayersControl, Popup, Tooltip } from 'react-leaflet';
import { useMap } from 'react-leaflet';
import { type DeviceSnapshot } from './utils';
import {
  DeviceComparisonLink,
  DeviceDashboardLink,
  DeviceMarker,
  DevicePopup,
  DeviceStatusIcon,
  DeviceTooltip,
} from './components';
import { L } from '../../../utils/leafletConfig';
import { createComparisonClusterMarker } from './createComparisonClusterMarker';
import { MapContainer } from '../../common';
import { useMapNavigation, type MapNavigation } from './useMapNavigation';
import { useTranslation } from 'react-i18next';
import { DeviceConnectionLines } from './DeviceConnectionLines';
import { parseFloatMetric } from '../../../utils/parseFloatMetric';

interface DeviceMapProps {
  data: DeviceSnapshot[];
  isLoading?: boolean;
  selectedDeviceId?: string;
  comparisonDeviceIds?: string[];
  onComparisonDeviceToggle?: (deviceIds: string[]) => void;
  onMapNavigationChange?: (navigation: MapNavigation) => void;
  canAddMoreDevices?: boolean;
  deviceTypes?: string[];
}

const DeviceMapContainer = (props: DeviceMapProps) => {
  return (
    <MapContainer data={props.data} isLoading={props.isLoading} zoom={2}>
      <DeviceMap {...props} />
    </MapContainer>
  );
};

const DeviceMap: React.FC<DeviceMapProps> = ({
  data,
  selectedDeviceId,
  comparisonDeviceIds,
  onComparisonDeviceToggle,
  onMapNavigationChange,
  canAddMoreDevices,
  deviceTypes,
}) => {
  const { t, i18n } = useTranslation();
  const map = useMap();
  const { mapNavigation } = useMapNavigation({
    onChange: onMapNavigationChange,
  });
  // console.log('DeviceMap render', { mapNavigation });
  const markersRef = useRef<ReturnType<typeof L.markerClusterGroup.layerSupport> | null>(null);
  const groupsAddedRef = useRef<L.LayerGroup[]>([]);

  // Create marker cluster group once and add to the map
  useEffect(() => {
    if (!map || markersRef.current || groupsAddedRef.current.length === 0) return;

    markersRef.current = L.markerClusterGroup.layerSupport({
      singleAddRemoveBufferDuration: 0,
      iconCreateFunction: (cluster) =>
        createComparisonClusterMarker(cluster, selectedDeviceId, comparisonDeviceIds ?? []),
      maxClusterRadius: 10,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
    });

    markersRef.current.addTo(map);

    // Add existing groups to cluster layer
    groupsAddedRef.current.forEach((group) => {
      markersRef.current?.addLayer(group);
    });
  }, [map, selectedDeviceId, comparisonDeviceIds]);

  // useEffect(() => {
  //   if (!map || !markersRef.current || groupsAddedRef.current.length === 0) return;

  //   if (enableClustering) {
  //     markersRef.current.addTo(map);
  //     // Add groups to cluster layer
  //     groupsAddedRef.current.forEach((group) => {
  //       markersRef.current?.addLayer(group);
  //     });
  //   } else {
  //     // Remove groups from cluster layer
  //     groupsAddedRef.current.forEach((group) => {
  //       markersRef.current?.checkOut(group);
  //       group.addTo(map);
  //     });
  //   }
  // }, [enableClustering, map]);

  // Update cluster icons when comparison devices change
  useEffect(() => {
    if (markersRef.current && selectedDeviceId) {
      // Update the iconCreateFunction with new values
      (markersRef.current.options as L.MarkerClusterGroupOptions).iconCreateFunction = (cluster: L.MarkerCluster) =>
        createComparisonClusterMarker(cluster, selectedDeviceId, comparisonDeviceIds ?? []);
      // Refresh clusters to apply new icons
      markersRef.current.refreshClusters();
    }
  }, [selectedDeviceId, comparisonDeviceIds]);

  // Restore last saved map view (zoom + bounds) from URL params on mount
  useEffect(() => {
    if (!map) return;

    // If a device is explicitly selected, prefer focusing that device over restoring last view
    if (selectedDeviceId) return;

    if (!mapNavigation) return;

    const { zoom, center } = mapNavigation;
    map.setView([center.lat, center.lng], zoom);
  }, [mapNavigation, map, selectedDeviceId]);

  // Focus on selected device with fixed zoom, or fit all devices if none selected
  useEffect(() => {
    if (!data || data.length === 0) return;

    // If we've already restored a saved view and no device is explicitly selected,
    // keep user's last view
    if (!selectedDeviceId) {
      return;
    }

    // If a device is selected, center map on it with comfortable zoom
    if (selectedDeviceId) {
      const selectedDevice = data.find((d) => d.id === selectedDeviceId);
      if (selectedDevice) {
        const lat = parseFloatMetric(selectedDevice.lat);
        const lon = parseFloatMetric(selectedDevice.lon);
        if (lat != null && lon != null) {
          // Zoom level 11 shows roughly ~30km view
          map.setView([lat, lon], 11);
          return;
        }
      }
    }
  }, [data, map, selectedDeviceId]);

  useEffect(() => {
    if (!map) return;

    if (!selectedDeviceId && !mapNavigation) {
      const bounds = data
        .filter((d) => parseFloatMetric(d.lat) != null && parseFloatMetric(d.lon) != null)
        .map((d) => [parseFloatMetric(d.lat), parseFloatMetric(d.lon)]) as [number, number][];

      if (bounds.length > 0) {
        map.fitBounds(L.latLngBounds(bounds));
      }
    }
  }, [map, data, selectedDeviceId, mapNavigation]);

  const handleComparisonToggle = useCallback(
    (telemetryItem: DeviceSnapshot) => {
      if (telemetryItem.id !== selectedDeviceId && comparisonDeviceIds && onComparisonDeviceToggle) {
        const isComparison = comparisonDeviceIds.includes(telemetryItem.id);
        if (isComparison) {
          onComparisonDeviceToggle(comparisonDeviceIds.filter((id) => id !== telemetryItem.id));
        } else if (canAddMoreDevices) {
          onComparisonDeviceToggle([...comparisonDeviceIds, telemetryItem.id]);
        }
      }
    },
    [selectedDeviceId, comparisonDeviceIds, onComparisonDeviceToggle, canAddMoreDevices],
  );

  const groupedData = useMemo(() => {
    const groups = data.reduce(
      (acc, item) => {
        const lat = parseFloatMetric(item.lat);
        const lon = parseFloatMetric(item.lon);
        if (lat == null || lon == null) {
          return acc;
        }
        if (!acc.has(item.type)) {
          acc.set(item.type, []);
        }
        acc.get(item.type)?.push(item);
        return acc;
      },
      new Map<string, DeviceSnapshot[]>(deviceTypes?.map((type) => [type, []]) ?? []),
    );
    return groups;
  }, [data, deviceTypes]);

  return (
    <>
      <LayersControl key={i18n.language} position="topright" collapsed={false}>
        <LayersControl.Overlay name={t('pages.dashboards.connections')} checked={true}>
          <LayerGroup>
            <DeviceConnectionLines data={data} />
          </LayerGroup>
        </LayersControl.Overlay>
        {Array.from(groupedData.entries()).map(([type, items]) => (
          <LayersControl.Overlay key={type} name={type} checked={true}>
            <LayerGroup
              ref={(group) => {
                if (group && !map.hasLayer(group)) {
                  groupsAddedRef.current.push(group as unknown as L.LayerGroup);
                }
              }}
            >
              {items.map((item) => {
                // Get correct comparison index from comparisonDeviceIds array
                const comparisonIndex = comparisonDeviceIds?.indexOf(item.id) ?? -1;

                return (
                  <DeviceMarker
                    key={item.id}
                    item={item}
                    isSelected={selectedDeviceId === item.id}
                    isComparison={comparisonIndex !== -1}
                    comparisonIndex={comparisonIndex}
                  >
                    <Tooltip
                      direction="top"
                      className="device-label"
                      offset={[0, -10]}
                      opacity={1}
                      interactive
                      permanent={true}
                    >
                      <DeviceTooltip name={item.label || item.name} isSelected={selectedDeviceId === item.id}>
                        {item.type === 'LWC' || item.type === 'HWWS' ? (
                          <DeviceStatusIcon deviceData={item.deviceData} type={item.type} />
                        ) : null}
                      </DeviceTooltip>
                    </Tooltip>

                    <Popup>
                      <DevicePopup telemetryItem={item}>
                        <DeviceDashboardLink deviceId={item.id} deviceType={item.type} />
                        {item.type !== 'LWC' && item.type !== 'HWWS' && (
                          <DeviceComparisonLink
                            isSelected={selectedDeviceId === item.id}
                            isComparison={comparisonIndex !== -1}
                            canAddToComparison={canAddMoreDevices || false}
                            onComparisonToggle={() => handleComparisonToggle(item)}
                          />
                        )}
                      </DevicePopup>
                    </Popup>
                  </DeviceMarker>
                );
              })}
            </LayerGroup>
          </LayersControl.Overlay>
        ))}
      </LayersControl>
    </>
  );
};

export default memo(DeviceMapContainer);
