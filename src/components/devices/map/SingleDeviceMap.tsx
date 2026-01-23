import React, { useEffect } from 'react';
import { Popup, Tooltip } from 'react-leaflet';
import { useMap } from 'react-leaflet';
import { type DeviceSnapshot } from './utils';
import { useNavigate, useParams } from 'react-router-dom';
import { DeviceTooltip } from './DeviceTooltip';
import { DevicePopup } from './DevicePopup';
import { DeviceMarker } from './DeviceMarker';
import { L } from '../../../utils/leafletConfig';
import { MapContainer } from '../../common';
import { type DeviceData } from '../../../types/device';
import { DeviceStatusIcon } from './DeviceStatusIcon';

interface SingleDeviceMapProps {
  item: DeviceSnapshot;
  deviceType: string;
  deviceData?: DeviceData;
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
  const navigate = useNavigate();
  const { id: dashboardId } = useParams<{ id: string; deviceId: string }>();

  useEffect(() => {
    if (item) {
      const lat = Number(item.lat);
      const lon = Number(item.lon);
      if (!isNaN(lat) && !isNaN(lon)) {
        const bounds = L.latLngBounds([[lat, lon]]);
        map.fitBounds(bounds, { maxZoom: 10 });
      }
    }
  }, [item, map]);

  return (
    <>
      <DeviceMarker key={item.id} item={item}>
        <Tooltip direction="top" className="device-label" offset={[0, -10]} opacity={1} permanent interactive>
          <DeviceTooltip name={item.name}>
            {item.type === 'LWC' || item.type === 'HWWS' ? (
              <DeviceStatusIcon deviceData={deviceData} type={deviceType} />
            ) : null}
          </DeviceTooltip>
        </Tooltip>

        <Popup>
          <DevicePopup telemetryItem={item} dashboardId={dashboardId} navigate={navigate} />
        </Popup>
      </DeviceMarker>
    </>
  );
};

export default SingleDeviceMapContainer;
