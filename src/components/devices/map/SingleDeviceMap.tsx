import React, { useEffect } from 'react';
import { Popup, Tooltip } from 'react-leaflet';
import { useMap } from 'react-leaflet';
import { type DeviceSnapshot } from './utils';
import { DeviceDashboardLink, DeviceMarker, DevicePopup, DeviceStatusIcon, DeviceTooltip } from './components';
import { L } from '../../../utils/leafletConfig';
import { MapContainer } from '../../common';
import { type DeviceConfiguration } from '../../../types/device';
import { parseFloatMetric } from '../../../utils/parseFloatMetric';

interface SingleDeviceMapProps {
  item: DeviceSnapshot;
  deviceType: string;
  deviceData?: DeviceConfiguration;
  isLoading?: boolean;
}

const SingleDeviceMapContainer = (props: SingleDeviceMapProps) => {
  return (
    <MapContainer data={[props.item]} isLoading={props.isLoading}>
      <SingleDeviceMap {...props} />
    </MapContainer>
  );
};

const SingleDeviceMap: React.FC<SingleDeviceMapProps> = ({ item, deviceData, deviceType }) => {
  const map = useMap();

  useEffect(() => {
    if (item) {
      const lat = parseFloatMetric(item.lat);
      const lon = parseFloatMetric(item.lon);
      if (lat != null && lon != null) {
        const bounds = L.latLngBounds([[lat, lon]]);
        map.fitBounds(bounds, { maxZoom: 10 });
      }
    }
  }, [item, map]);

  return (
    <>
      <DeviceMarker key={item.id} item={item}>
        <Tooltip direction="top" className="device-label" offset={[0, -10]} opacity={1} permanent interactive>
          <DeviceTooltip name={item.label || item.name}>
            {item.type === 'LWC' || item.type === 'HWWS' ? (
              <DeviceStatusIcon deviceData={deviceData} type={deviceType} />
            ) : null}
          </DeviceTooltip>
        </Tooltip>

        <Popup>
          <DevicePopup telemetryItem={item}>
            <DeviceDashboardLink deviceId={item.id} deviceType={deviceType} />
          </DevicePopup>
        </Popup>
      </DeviceMarker>
    </>
  );
};

export default SingleDeviceMapContainer;
