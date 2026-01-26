import { Box } from '@mui/material';
import { isHWWSDeviceData, isLWCDeviceData, type DeviceData } from '../../../../types/device';

export const DeviceStatusIcon = ({ deviceData, type }: { deviceData?: DeviceData; type: string }) => {
  if (!deviceData) return null;

  let deviceEnabled = false;

  if (isHWWSDeviceData(deviceData, type)) {
    deviceEnabled = deviceData.sirenEnabled;
  }

  if (isLWCDeviceData(deviceData, type)) {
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
