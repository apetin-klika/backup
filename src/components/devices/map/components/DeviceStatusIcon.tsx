import { Box } from '@mui/material';
import { isHWWSDeviceConfiguration, isLWCDeviceConfiguration, type DeviceConfiguration } from '../../../../types/device';

export const DeviceStatusIcon = ({ deviceData, type }: { deviceData?: DeviceConfiguration; type: string }) => {
  if (!deviceData) return null;

  let deviceEnabled = false;

  if (isHWWSDeviceConfiguration(deviceData, type)) {
    deviceEnabled = deviceData.sirenEnabled;
  }

  if (isLWCDeviceConfiguration(deviceData, type)) {
    deviceEnabled = deviceData.lightsEnabled;
  }

  return (
    <Box
      sx={{
        width: 6,
        height: 6,
        marginRight: '5px',
        borderRadius: '50%',
        bgcolor: deviceEnabled ? '#4caf50' : '#e0e0e0',
      }}
    />
  );
};
