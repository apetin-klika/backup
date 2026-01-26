import React, { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { LayerGroup, LayersControl, Popup, Tooltip } from 'react-leaflet';
import { useMap } from 'react-leaflet';
import { type DeviceSnapshot } from './utils';
import { useNavigate, useParams } from 'react-router-dom';
import { DeviceTooltip } from './DeviceTooltip';
import { DevicePopup } from './DevicePopup';
import { DeviceMarker } from './DeviceMarker';
import { L } from '../../../utils/leafletConfig';
import { createComparisonClusterMarker } from './createComparisonClusterMarker';
import { MapContainer } from '../../common';
import { DeviceStatusIcon } from './DeviceStatusIcon';

interface DeviceMapProps {
  data: DeviceSnapshot[];
  isLoading?: boolean;
  selectedDeviceId?: string;
  comparisonDeviceIds?: string[];
  onComparisonDeviceToggle?: (deviceIds: string[]) => void;
  canAddMoreDevices?: boolean;
}

const DeviceMapContainer = (props: DeviceMapProps) => {
  return (
    <MapContainer data={props.data} isLoading={props.isLoading}>
      <DeviceMap {...props} />
    </MapContainer>
  );
};

const DeviceMap: React.FC<DeviceMapProps> = ({
  data,
  selectedDeviceId,
  comparisonDeviceIds,
  onComparisonDeviceToggle,
  canAddMoreDevices,
}) => {
  const map = useMap();
  const navigate = useNavigate();
  const { id: dashboardId } = useParams<{ id: string; deviceId: string }>();
  const initialized = useRef(false);

  // plugin Leaflet.MarkerCluster.LayerSupport
  // to support layers inside marker clusters
  const markers = useRef(
    L.markerClusterGroup.layerSupport({
      singleAddRemoveBufferDuration: 0,
      iconCreateFunction: (cluster) =>
        createComparisonClusterMarker(cluster, selectedDeviceId, comparisonDeviceIds ?? []),
      maxClusterRadius: 80,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
    }),
  );

  useEffect(() => {
    if (data && data.length > 0) {
      const validCoords = data
        .map((item) => [Number(item.lat), Number(item.lon)] as [number, number])
        .filter(([lat, lon]) => !isNaN(lat) && !isNaN(lon));

      if (validCoords.length > 0) {
        const bounds = L.latLngBounds(validCoords);
        map.fitBounds(bounds);
      }
    }
  }, [data, map]);

  useEffect(() => {
    // plugin Leaflet.MarkerCluster.LayerSupport
    // to support layers inside marker clusters
    if (map && !initialized.current) {
      initialized.current = true;
      const groups: L.LayerGroup[] = [];
      map.eachLayer((layer: unknown) => {
        if (layer instanceof L.LayerGroup) {
          groups.push(layer);
        }
      });

      markers.current.addTo(map);
      markers.current.checkIn(groups);

      groups.forEach((group) => {
        group.addTo(map);
      });
    }
  }, [map]);

  // Group data by type for LayersControl
  const groupedData = useMemo(() => {
    const groups = data.reduce(
      (acc, item) => {
        const lat = Number(item.lat);
        const lon = Number(item.lon);
        if (isNaN(lat) || isNaN(lon)) {
          return acc;
        }
        if (!acc[item.type]) {
          acc[item.type] = [];
        }
        acc[item.type].push(item);
        return acc;
      },
      {} as Record<string, DeviceSnapshot[]>,
    );

    return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0]));
  }, [data]);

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

  return (
    <>
      <LayersControl position="topright" collapsed={false}>
        {groupedData.map(([type, items]) => (
          <LayersControl.Overlay key={type} name={type} checked={true}>
            <LayerGroup>
              {items.map((item, idx) => (
                <DeviceMarker
                  key={item.id}
                  item={item}
                  isSelected={selectedDeviceId === item.id}
                  isComparison={comparisonDeviceIds?.includes(item.id) || false}
                  comparisonIndex={idx}
                >
                  <Tooltip direction="top" className="device-label" offset={[0, -10]} opacity={1} permanent interactive>
                    <DeviceTooltip name={item.label || item.name}>
                      {item.type === 'LWC' || item.type === 'HWWS' ? (
                        <DeviceStatusIcon deviceData={item.deviceData} type={item.type} />
                      ) : null}
                    </DeviceTooltip>
                  </Tooltip>

                  <Popup>
                    <DevicePopup
                      telemetryItem={item}
                      dashboardId={dashboardId}
                      navigate={navigate}
                      isSelected={selectedDeviceId === item.id}
                      isComparison={comparisonDeviceIds?.includes(item.id) || false}
                      canAddToComparison={canAddMoreDevices || false}
                      onComparisonToggle={() => handleComparisonToggle(item)}
                    />
                  </Popup>
                </DeviceMarker>
              ))}
            </LayerGroup>
          </LayersControl.Overlay>
        ))}
      </LayersControl>
    </>
  );
};

export default memo(DeviceMapContainer);
