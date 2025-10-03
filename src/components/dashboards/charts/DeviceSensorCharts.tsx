import {
  Paper,
  Box,
  Button,
  Chip,
  Collapse,
  Typography,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  type SelectChangeEvent,
  Grid,
} from '@mui/material';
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
import { DEFAULT_CHART_TIME_RANGE } from './constants';
import { ChartPresetProvider } from './ChartPresetContext';
import { RainfallIntensityChart } from './RainfallIntensityChart';

const getDateRangePresets = (value: string) => {
  const [amount, unit] = value.split('_');
  const parsedAmount = parseInt(amount, 10);
  const parsedUnit = unit as 'seconds' | 'minutes' | 'hours' | 'days';

  const end = new Date();
  const start = new Date();

  switch (parsedUnit) {
    case 'seconds':
      start.setSeconds(end.getSeconds() - parsedAmount);
      break;
    case 'minutes':
      start.setMinutes(end.getMinutes() - parsedAmount);
      break;
    case 'hours':
      start.setHours(end.getHours() - parsedAmount);
      break;
    case 'days':
      start.setDate(end.getDate() - parsedAmount);
      break;
  }

  return { start, end };
};

interface DeviceSensorChartsProps {
  deviceId?: string;
}

export const DeviceSensorCharts = ({ deviceId }: DeviceSensorChartsProps) => {
  const { t } = useTranslation();

  const [dateRange, setDateRange] = useState(() => getDateRangePresets(DEFAULT_CHART_TIME_RANGE));
  const [selectedPreset, setSelectedPreset] = useState<string>(DEFAULT_CHART_TIME_RANGE);
  const [showCustomRange, setShowCustomRange] = useState<boolean>(false);
  const [pendingCustomRange, setPendingCustomRange] = useState<{ start: Dayjs; end: Dayjs } | null>(null);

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

  const handleDateRangePreset = useCallback((event: SelectChangeEvent<string>) => {
    const { value } = event.target;
    setSelectedPreset(value);
    setShowCustomRange(false);
    setPendingCustomRange(null);
    if (value) {
      setDateRange(getDateRangePresets(value));
    }
  }, []);

  const handleCustomRangeToggle = useCallback(() => {
    setShowCustomRange(true);
    setSelectedPreset('');
    setPendingCustomRange({
      start: dayjs(dateRange.start),
      end: dayjs(dateRange.end),
    });
  }, [dateRange]);

  const handleClearCustomRange = useCallback(() => {
    setShowCustomRange(false);
    setPendingCustomRange(null);
    setSelectedPreset(DEFAULT_CHART_TIME_RANGE);
    setDateRange(getDateRangePresets(DEFAULT_CHART_TIME_RANGE));
  }, []);

  const handleStartDateChange = useCallback(
    (newDate: Dayjs | null) => {
      if (newDate && newDate.isValid()) {
        setPendingCustomRange((prev) => {
          const currentEnd = prev ? prev.end : dayjs(dateRange.end);
          const adjustedEnd = newDate.isAfter(currentEnd) ? newDate : currentEnd;
          return { start: newDate, end: adjustedEnd };
        });
        setSelectedPreset('');
        setShowCustomRange(true);
      }
    },
    [dateRange.end],
  );

  const handleEndDateChange = useCallback(
    (newDate: Dayjs | null) => {
      if (newDate && newDate.isValid()) {
        setPendingCustomRange((prev) => {
          const currentStart = prev ? prev.start : dayjs(dateRange.start);
          const adjustedStart = newDate.isBefore(currentStart) ? newDate : currentStart;
          return { start: adjustedStart, end: newDate };
        });
        setSelectedPreset('');
        setShowCustomRange(true);
      }
    },
    [dateRange.start],
  );

  const handleApplyCustomRange = useCallback(() => {
    if (pendingCustomRange) {
      setDateRange({
        start: pendingCustomRange.start.toDate(),
        end: pendingCustomRange.end.toDate(),
      });
      setPendingCustomRange(null);
    }
  }, [pendingCustomRange]);

  const hasPendingChanges = useMemo(() => {
    if (!pendingCustomRange) return false;
    return (
      pendingCustomRange.start.toDate().getTime() !== dateRange.start.getTime() ||
      pendingCustomRange.end.toDate().getTime() !== dateRange.end.getTime()
    );
  }, [pendingCustomRange, dateRange]);

  const {
    data: timeseries,
    isLoading,
    isFetching,
  } = useGetTimeseriesForDeviceQuery(
    {
      deviceId,
      startTs: dateRange.start.valueOf(),
      endTs: dateRange.end.valueOf(),
      keys: ['h2oTemp', 'depth1', 'baro', 'battery', 'rssi', 'depthInd', 'NAVD88D1', 'rainfall', 'intensity', 'tips'],
    },
    { skip: !deviceId },
  );

  const loading = isLoading || isFetching;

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
        key: 'temperature',
        component: <TemperatureChart data={timeseries} isLoading={loading} />,
        label: t('pages.dashboards.temperature'),
      },
      {
        key: 'barometric',
        component: <BarometricPressureChart data={timeseries} isLoading={loading} />,
        label: t('pages.dashboards.sensorData.barometricPressure'),
      },
      {
        key: 'battery',
        component: <BatteryVoltageSignalStrengthChart data={timeseries} isLoading={loading} />,
        label: t('pages.dashboards.sensorData.batteryVoltageSignalStrength'),
      },
      {
        key: 'depths',
        component: <DepthsChart data={timeseries} isLoading={loading} />,
        label: t('pages.dashboards.sensorData.depths'),
      },
      {
        key: 'rainfall',
        component: <RainfallIntensityChart data={timeseries} isLoading={loading} />,
        label: t('pages.dashboards.rainfall'),
      },
    ],
    [timeseries, loading, t],
  );

  return (
    <>
      <Paper
        sx={{ p: 3, mb: 2, display: 'flex', alignItems: 'center', flexDirection: { xs: 'column', md: 'row' }, gap: 2 }}
      >
        <Typography variant="h6" sx={{ mb: 2 }}>
          {t('pages.auditLogs.dateRange')}
        </Typography>

        {/* Date Range Presets */}
        <Box sx={{ mb: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel id="last-time-label">{t('common.last')}</InputLabel>
            <Select
              labelId="last-time-label"
              value={selectedPreset}
              onChange={handleDateRangePreset}
              label={t('common.last')}
              MenuProps={{ PaperProps: { style: { maxHeight: 200 } } }}
            >
              {presetOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {selectedPreset && !showCustomRange && (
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

          {showCustomRange && (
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
          )}
        </Box>

        <Collapse in={showCustomRange} timeout={300}>
          <Box>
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
      <ChartPresetProvider selectedPreset={selectedPreset}>
        <Grid container spacing={2} sx={{ mb: 2 }}>
          {chartConfigs.map((chart) => (
            <Grid key={chart.key} size={{ xs: 12, lg: 6 }}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                {chart.component}
              </Paper>
            </Grid>
          ))}
        </Grid>
      </ChartPresetProvider>
    </>
  );
};
