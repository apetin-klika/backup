import {
  Paper,
  Box,
  Button,
  Chip,
  Collapse,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  type SelectChangeEvent,
  Grid,
  Alert,
} from '@mui/material';
import { 
  isDateRangeValid, 
  adjustEndDateToMaxRange, 
  adjustStartDateToMaxRange,
  MAX_DATE_RANGE_DAYS 
} from '../../../utils/dateRangeValidation';
import { DateRange as DateRangeIcon, Clear as ClearIcon, Check as CheckIcon } from '@mui/icons-material';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import dayjs, { Dayjs } from 'dayjs';
import { useCallback, useMemo, useState } from 'react';
import { useGetTimeseriesForDeviceQuery } from '../../../store/api/telemetryApi';
import { BarometricPressureChart } from './BarometricPressureChart';
import { BatteryVoltageSignalStrengthChart } from './BatteryVoltageSignalStrengthChart';
import { DepthsChart } from './DepthsChart';
import { TemperatureChart } from './TemperatureChart';
import { useTranslation } from 'react-i18next';
import './chart.css';
import { DEFAULT_CHART_TIME_RANGE, getDateRangePresets } from './constants';
import { RainfallIntensityChart } from './RainfallIntensityChart';
import { DateRangeProvider, useDateRange, type ChartPreset } from './DateRangeProvider';
import { useDeviceComparison } from './DeviceComparisonProvider';
import { DeviceComparisonSelector } from './DeviceComparisonSelector';
import type { DeviceSnapshot } from '../../devices/map/utils';
import { useDeviceAttribute } from '../../../hooks/useDeviceAttributes';
import { useMultiDeviceTimeseries } from '../../../hooks/useMultiDeviceTimeseries';
import { useChartUrlParams } from './useChartUrlParams';

interface DeviceSensorChartsProps {
  deviceId?: string;
  snapshot?: DeviceSnapshot;
  availableDevices?: DeviceSnapshot[];
}

const DeviceSensorChartsContent = ({ deviceId, snapshot, availableDevices = [] }: DeviceSensorChartsProps) => {
  const { t } = useTranslation();
  const { dateRange, setDateRange, selectedPreset, setSelectedPreset } = useDateRange();
  const { comparisonDeviceIds, setComparisonDevices } = useDeviceComparison();
  const [showCustomRange, setShowCustomRange] = useState<boolean>(false);
  const [pendingCustomRange, setPendingCustomRange] = useState<{ start: Dayjs; end: Dayjs } | null>(null);
  const [rangeError, setRangeError] = useState<string | null>(null);

  // URL state management for shareable chart configurations
  const { getActiveLinesFromUrl, updateActiveLinesInUrl } = useChartUrlParams({
    dateRange,
    selectedPreset,
    comparisonDeviceIds,
    onDateRangeChange: (start, end) => {
      setDateRange({ start, end });
      setSelectedPreset('');
      // Show custom range UI when restoring from URL
      setShowCustomRange(true);
      setPendingCustomRange({
        start: dayjs(start),
        end: dayjs(end),
      });
    },
    onPresetChange: (preset) => {
      setSelectedPreset(preset as ChartPreset);
      setDateRange(getDateRangePresets(preset));
      setShowCustomRange(false);
      setPendingCustomRange(null);
    },
    onComparisonDevicesChange: setComparisonDevices,
  });

  // Extract only the specific snapshot values we need to prevent unnecessary re-renders
  const snapshotModel = useMemo(() => snapshot?.model, [snapshot?.model]);
  const snapshotName = useMemo(() => snapshot?.name, [snapshot?.name]);

  // Fetch SHARED_SCOPE externalDevice attribute for conditional rendering
  const { value: externalDevice } = useDeviceAttribute<boolean>(deviceId, 'SHARED_SCOPE', 'externalDevice');

  const handleDateRangePreset = useCallback(
    (event: SelectChangeEvent<ChartPreset>) => {
      const { value } = event.target;
      setSelectedPreset(value);
      setShowCustomRange(false);
      setPendingCustomRange(null);
      setRangeError(null);
      if (value) {
        setDateRange(getDateRangePresets(value));
      }
    },
    [setDateRange, setSelectedPreset],
  );

  const handleCustomRangeToggle = useCallback(() => {
    setShowCustomRange(true);
    setSelectedPreset('');
    setPendingCustomRange({
      start: dayjs(dateRange.start),
      end: dayjs(dateRange.end),
    });
  }, [dateRange.end, dateRange.start, setSelectedPreset]);

  const handleClearCustomRange = useCallback(() => {
    setShowCustomRange(false);
    setPendingCustomRange(null);
    setRangeError(null);
    setSelectedPreset(DEFAULT_CHART_TIME_RANGE);
    setDateRange(getDateRangePresets(DEFAULT_CHART_TIME_RANGE));
  }, [setDateRange, setSelectedPreset]);

  const handleStartDateChange = useCallback(
    (newDate: Dayjs | null) => {
      if (newDate && newDate.isValid()) {
        setPendingCustomRange((prev) => {
          const currentEnd = prev ? prev.end : dayjs(dateRange.end);
          let adjustedEnd = newDate.isAfter(currentEnd) ? newDate : currentEnd;
          
          // Validate and adjust if range exceeds max
          if (!isDateRangeValid(newDate.toDate(), adjustedEnd.toDate())) {
            adjustedEnd = dayjs(adjustEndDateToMaxRange(newDate.toDate(), adjustedEnd.toDate()));
            setRangeError(t('common.dateRangeExceedsMax', { days: MAX_DATE_RANGE_DAYS }));
          } else {
            setRangeError(null);
          }
          
          return { start: newDate, end: adjustedEnd };
        });
        setSelectedPreset('');
        setShowCustomRange(true);
      }
    },
    [dateRange.end, setSelectedPreset, t],
  );

  const handleEndDateChange = useCallback(
    (newDate: Dayjs | null) => {
      if (newDate && newDate.isValid()) {
        setPendingCustomRange((prev) => {
          const currentStart = prev ? prev.start : dayjs(dateRange.start);
          let adjustedStart = newDate.isBefore(currentStart) ? newDate : currentStart;
          
          // Validate and adjust if range exceeds max
          if (!isDateRangeValid(adjustedStart.toDate(), newDate.toDate())) {
            adjustedStart = dayjs(adjustStartDateToMaxRange(adjustedStart.toDate(), newDate.toDate()));
            setRangeError(t('common.dateRangeExceedsMax', { days: MAX_DATE_RANGE_DAYS }));
          } else {
            setRangeError(null);
          }
          
          return { start: adjustedStart, end: newDate };
        });
        setSelectedPreset('');
        setShowCustomRange(true);
      }
    },
    [dateRange.start, setSelectedPreset, t],
  );

  const handleApplyCustomRange = useCallback(() => {
    if (pendingCustomRange) {
      setDateRange({
        start: pendingCustomRange.start.toDate(),
        end: pendingCustomRange.end.toDate(),
      });
      setPendingCustomRange(null);
    }
  }, [pendingCustomRange, setDateRange]);

  const presetOptions = useMemo(() => {
    return [
      { label: '10 ' + t('common.minutes'), value: '10_minutes' },
      { label: '30 ' + t('common.minutes'), value: '30_minutes' },
      { label: '1 ' + t('common.hour'), value: '1_hours' },
      { label: '2 ' + t('common.hours'), value: '2_hours' },
      { label: '5 ' + t('common.hours'), value: '5_hours' },
      { label: '10 ' + t('common.hours'), value: '10_hours' },
      { label: '12 ' + t('common.hours'), value: '12_hours' },
      { label: '1 ' + t('common.day'), value: '24_hours' },
      { label: '7 ' + t('common.days'), value: '7_days' },
      { label: '30 ' + t('common.days'), value: '30_days' },
    ];
  }, [t]);

  const hasPendingChanges = useMemo(() => {
    if (!pendingCustomRange) return false;
    return (
      pendingCustomRange.start.toDate().getTime() !== dateRange.start.getTime() ||
      pendingCustomRange.end.toDate().getTime() !== dateRange.end.getTime()
    );
  }, [pendingCustomRange, dateRange]);

  // Fetch timeseries for all devices (primary + comparison)
  const allDeviceIds = useMemo(
    () => (deviceId ? [deviceId, ...comparisonDeviceIds] : []),
    [deviceId, comparisonDeviceIds],
  );

  const {
    data: multiDeviceTimeseries,
    isLoading: multiDeviceLoading,
  } = useMultiDeviceTimeseries({
    deviceIds: allDeviceIds,
    dateRange,
    keys: ['h2oTemp', 'depth1', 'baro', 'battery', 'rssi', 'depthInd', 'NAVD88D1', 'rainfall', 'intensity', 'tips'],
  });

  // Calculate buffered query range to extend data beyond visible chart boundaries
  const queryRange = useMemo(() => {
    const startTs = dateRange.start.valueOf();
    const endTs = dateRange.end.valueOf();
    const rangeMs = endTs - startTs;
    const bufferMs = Math.round(rangeMs * 0.04); // 4% buffer on each side
    return {
      startTs: startTs - bufferMs,
      endTs: endTs + bufferMs,
    };
  }, [dateRange.start, dateRange.end]);

  // Also fetch primary device data for backward compatibility
  const {
    data: timeseries,
    isLoading,
    isFetching,
  } = useGetTimeseriesForDeviceQuery(
    {
      deviceId,
      startTs: queryRange.startTs,
      endTs: queryRange.endTs,
      keys: ['h2oTemp', 'depth1', 'baro', 'battery', 'rssi', 'depthInd', 'NAVD88D1', 'rainfall', 'intensity', 'tips'],
    },
    { skip: !deviceId },
  );

  const loading = isLoading || isFetching || multiDeviceLoading;

  // Get device names for comparison - memoize based on stable deps
  const deviceNames = useMemo(() => {
    const names: Record<string, string> = {};
    if (deviceId && snapshotName) {
      names[deviceId] = snapshotName;
    }
    comparisonDeviceIds.forEach((id) => {
      const device = availableDevices.find((d) => d.id === id);
      if (device) {
        names[id] = device.name;
      }
    });
    return names;
  }, [deviceId, snapshotName, comparisonDeviceIds, availableDevices]);

  // const timeseries = mockGetTimeseriesForDevice({
  //   keys: [
  //     'h2oTemp',
  //     'depth1',
  //     'baro',
  //     'battery',
  //     'rssi',
  //     'ffi1',
  //     'drInd',
  //     'depthInd',
  //     'NAVD88D1',
  //     'rainfall',
  //     'intensity',
  //     'tips',
  //   ],
  //   startTs: dateRange.start.valueOf(),
  //   endTs: dateRange.end.valueOf(),
  // });

  // const loading = false;

  const displayRange = useMemo(() => {
    if (pendingCustomRange) {
      return pendingCustomRange;
    }
    return {
      start: dayjs(dateRange.start),
      end: dayjs(dateRange.end),
    };
  }, [pendingCustomRange, dateRange]);

  const chartConfigs = useMemo(
    () => [
      {
        key: 'depths',
        component: (
          <DepthsChart
            data={timeseries}
            isLoading={loading}
            multiDeviceData={multiDeviceTimeseries}
            deviceNames={deviceNames}
            initialActiveLines={getActiveLinesFromUrl('depths')}
            onActiveLinesChange={(lines) => updateActiveLinesInUrl('depths', lines)}
          />
        ),
        label: t('pages.dashboards.sensorData.depths'),
      },
      {
        key: 'temperature',
        component: (
          <TemperatureChart
            data={timeseries}
            isLoading={loading}
            multiDeviceData={multiDeviceTimeseries}
            deviceNames={deviceNames}
            initialActiveLines={getActiveLinesFromUrl('temperature')}
            onActiveLinesChange={(lines) => updateActiveLinesInUrl('temperature', lines)}
          />
        ),
        label: t('pages.dashboards.temperature'),
      },
      {
        key: 'battery',
        component: (
          <BatteryVoltageSignalStrengthChart
            data={timeseries}
            isLoading={loading}
            multiDeviceData={multiDeviceTimeseries}
            deviceNames={deviceNames}
            initialActiveLines={getActiveLinesFromUrl('battery')}
            onActiveLinesChange={(lines) => updateActiveLinesInUrl('battery', lines)}
          />
        ),
        label: t('pages.dashboards.sensorData.batteryVoltageSignalStrength'),
      },
      {
        key: 'barometric',
        component: (
          <BarometricPressureChart
            data={timeseries}
            isLoading={loading}
            multiDeviceData={multiDeviceTimeseries}
            deviceNames={deviceNames}
            initialActiveLines={getActiveLinesFromUrl('barometric')}
            onActiveLinesChange={(lines) => updateActiveLinesInUrl('barometric', lines)}
          />
        ),
        label: t('pages.dashboards.sensorData.barometricPressure'),
      },
      // Conditionally render Rainfall chart based on:
      // 1. Model 2 devices, OR
      // 2. Model 0 devices with externalDevice=true (SHARED_SCOPE attribute)
      // 3. Model 3 devices with externalDevice=true (SHARED_SCOPE attribute)
      ...(snapshotModel === '2' ||
      (snapshotModel === '3' && externalDevice === true) ||
      (snapshotModel === '0' && externalDevice === true)
        ? [
            {
              key: 'rainfall',
              component: (
                <RainfallIntensityChart
                  data={timeseries}
                  isLoading={loading}
                  multiDeviceData={multiDeviceTimeseries}
                  deviceNames={deviceNames}
                  initialActiveLines={getActiveLinesFromUrl('rainfall')}
                  onActiveLinesChange={(lines) => updateActiveLinesInUrl('rainfall', lines)}
                />
              ),
              label: t('pages.dashboards.rainfall'),
            },
          ]
        : []),
    ],
    [timeseries, loading, t, snapshotModel, externalDevice, multiDeviceTimeseries, deviceNames, getActiveLinesFromUrl, updateActiveLinesInUrl],
  );

  return (
    <>
      <Paper
        sx={{ p: 3, mb: 1, display: 'flex', alignItems: 'center', flexDirection: { xs: 'column', md: 'row' }, gap: 2 }}
      >
        {/* Date Range Presets */}
        <Box sx={{ mb: 0, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <Collapse in={!showCustomRange} timeout={300} unmountOnExit>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel id="last-time-label">{t('common.last')}</InputLabel>
                <Select
                  labelId="last-time-label"
                  value={selectedPreset}
                  onChange={handleDateRangePreset}
                  label={t('common.last')}
                  MenuProps={{ PaperProps: { style: { maxHeight: 400 } } }}
                >
                  {presetOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {selectedPreset && (
                <Button
                  variant="outlined"
                  size="small"
                  onClick={handleCustomRangeToggle}
                  startIcon={<DateRangeIcon />}
                  sx={{
                    borderStyle: 'dashed',
                    '&:hover': {
                      borderStyle: 'solid',
                    },
                  }}
                >
                  {t('pages.auditLogs.customRange')}
                </Button>
              )}
            </Box>
          </Collapse>

          <Collapse in={showCustomRange} timeout={300} unmountOnExit>
            <Chip
              label={t('pages.auditLogs.customRangeActive')}
              size="small"
              color="primary"
              variant="filled"
              icon={<DateRangeIcon />}
              onDelete={handleClearCustomRange}
              deleteIcon={<ClearIcon />}
              sx={{ p: 2 }}
            />
          </Collapse>
        </Box>

        <Collapse in={showCustomRange} timeout={300} unmountOnExit>
          <Box>
            {/* Error Alert */}
            {rangeError && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                {rangeError}
              </Alert>
            )}
            
            <Box
              sx={{
                display: 'grid',
                
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr) auto' },
                gap: 2,
                alignItems: 'end',
              }}
            >
              <DateTimePicker
                label={t('pages.auditLogs.startDate')}
                value={displayRange.start}
                onChange={handleStartDateChange}
                maxDateTime={displayRange.end}
                slotProps={{
                  textField: {
                    size: 'small',
                    fullWidth: true,
                  },
                }}
              />
              <DateTimePicker
                label={t('pages.auditLogs.endDate')}
                value={displayRange.end}
                onChange={handleEndDateChange}
                minDateTime={displayRange.start}
                slotProps={{
                  textField: {
                    size: 'small',
                    fullWidth: true,
                  },
                }}
              />

              <Button
                variant="contained"
                size="small"
                onClick={handleApplyCustomRange}
                disabled={!hasPendingChanges}
                sx={{
                  minWidth: 'auto',
                  height: '40px', // Match TextField small size height
                  px: 1.5,
                  gridColumn: { xs: '1 / -1', sm: 'auto' },
                  justifySelf: { xs: 'center', sm: 'start' },
                }}
              >
                <CheckIcon fontSize="small" />
              </Button>
            </Box>
          </Box>
        </Collapse>
      </Paper>

      {/* Device Comparison Selector */}
      {availableDevices.length > 1 && (
        
          <DeviceComparisonSelector availableDevices={availableDevices} />
    
      )}

      <Grid container spacing={1} sx={{ mb: 1 }}>
        {chartConfigs.map((chart) => (
          <Grid key={chart.key} size={{ xs: 12, lg: 6 }}>
            <Paper variant="outlined" sx={{ p: 0, height: '100%' }}>
              {chart.component}
            </Paper>
          </Grid>
        ))}
      </Grid>
    </>
  );
};

export const DeviceSensorCharts = (props: DeviceSensorChartsProps) => {
  const { deviceId } = props;
  
  if (!deviceId) return null;

  return (
    <DateRangeProvider>
      <DeviceSensorChartsContent {...props} />
    </DateRangeProvider>
  );
};
