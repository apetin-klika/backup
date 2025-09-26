import { Paper, Box } from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import dayjs, { Dayjs } from 'dayjs';
import { useState } from 'react';
import { useGetTimeseriesForDeviceQuery } from '../../../store/api/telemetryApi';
import { BarometricPressureChart } from './BarometricPressureChart';
import { BatteryVoltageSignalStrengthChart } from './BatteryVoltageSignalStrengthChart';
import { DepthsChart } from './DepthsChart';
import { TemperatureChart } from './TemperatureChart';

interface DeviceSensorChartsProps {
  deviceId?: string;
}

export const DeviceSensorCharts = ({ deviceId }: DeviceSensorChartsProps) => {
  const [startDate, setStartDate] = useState<Dayjs>(dayjs().subtract(24, 'hour'));
  const [endDate, setEndDate] = useState<Dayjs>(dayjs());

  const {
    data: timeseries,
    isLoading,
    isFetching,
  } = useGetTimeseriesForDeviceQuery(
    {
      deviceId,
      startTs: startDate.valueOf(),
      endTs: endDate.valueOf(),
      keys: ['h2oTemp', 'depth1', 'baro', 'battery', 'rssi', 'ffi1', 'drInd', 'depthInd', 'NAVD88D1'],
    },
    { skip: !deviceId },
  );

  const loading = isLoading || isFetching;

  return (
    <>
      <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 }, mb: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2 }}>
          <DateTimePicker
            label="Start Date"
            value={startDate}
            onChange={(date) => date && setStartDate(date)}
            maxDateTime={endDate}
            slotProps={{ textField: { size: 'small' } }}
          />
          <DateTimePicker
            label="End Date"
            value={endDate}
            onChange={(date) => date && setEndDate(date)}
            minDateTime={startDate}
            slotProps={{ textField: { size: 'small' } }}
          />
        </Box>
        <TemperatureChart data={timeseries} isLoading={loading} />
      </Paper>
      <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 }, mb: 2 }}>
        <BarometricPressureChart data={timeseries} isLoading={loading} />
      </Paper>
      <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 }, mb: 2 }}>
        <BatteryVoltageSignalStrengthChart data={timeseries} isLoading={loading} />
      </Paper>
      <Paper variant="outlined" sx={{ p: { xs: 0, sm: 2 }, mb: 2 }}>
        <DepthsChart data={timeseries} isLoading={loading} />
      </Paper>
    </>
  );
};
