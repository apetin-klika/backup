import React, { useState, useMemo, useCallback } from 'react';
import {
  Box,
  Typography,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Button,
  Divider,
  Chip,
  Alert,
} from '@mui/material';
import { SelectAll as SelectAllIcon, Clear as ClearIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { BaseModal } from '../common/BaseModal';
import { DateRangeFilter, type DateRange } from '../common/DateRangeFilter/DateRangeFilter';
import { useCreateExportJobMutation } from '../../store/api';
import { useNotification } from '../../hooks/useNotification';
import { useApiErrorNotification } from '../../hooks/useApiErrorNotification';

// Date range presets - same as in DateRangeFilter
const DATE_RANGE_PRESETS = {
  last24Hours: () => {
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    return { start, end };
  },
  last7Days: () => {
    const end = new Date();
    const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
    return { start, end };
  },
  last30Days: () => {
    const end = new Date();
    const start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { start, end };
  },
};

// Metric field definition - maps UI labels to backend metric keys
interface MetricField {
  label: string;
  key: string;
}

// Available export fields - matching backend metricDefinitions.ts
// Note: 'timestamp', 'IMEI', and 'NI' (Node ID) are always included by backend, so we don't show them in UI
const EXPORT_FIELDS: MetricField[] = [
  { label: 'Depth Reading', key: 'depth1' },
  { label: 'Flash Flood Indicator', key: 'ffi1' },
  { label: 'Drop Rate Indicator', key: 'drInd' },
  { label: 'Depth Indicator', key: 'depthInd' },
  { label: 'Latitude', key: 'lat' },
  { label: 'Longitude', key: 'lon' },
  { label: 'Elevation', key: 'elev' },
  { label: 'Water Temperature', key: 'h2oTemp' },
  { label: 'Barometric Pressure', key: 'baro' },
  { label: 'Battery Level', key: 'battery' },
  { label: 'RSSI', key: 'rssi' },
  { label: 'Sample Mode', key: 'samp' },
  { label: 'Reporting Mode', key: 'mode' },
  { label: 'Calibration Value', key: 'calibration' },
  { label: 'MSL Offset', key: 'NAVD88O' },
  { label: 'MSL Depth', key: 'NAVD88D1' },
  { label: 'Image Filename', key: 'pict' },
  { label: 'Gateway Type', key: 'gatewayType' },
  { label: 'Calibration Type', key: 'calType' },
  { label: 'Depth Detection Image Enable', key: 'dDetImgEnable' },
  { label: 'Depth Alert Level 1', key: 'depthDet1' },
  { label: 'Depth Alert Level 2', key: 'depthDet2' },
  { label: 'Depth Alert Level 3', key: 'depthDet3' },
  { label: 'Depth Alert Holdoff', key: 'depthHoldEnable' },
  { label: 'Depth Hold Hours', key: 'depthHoldHours' },
  { label: 'Drop Rate Imaging', key: 'dRateImgEnable' },
  { label: 'Drop Rate Enable', key: 'dRenable' },
  { label: 'Flash Flood Threshold', key: 'ffThreshold' },
  { label: 'Flash Flood Enable', key: 'ffEnable' },
  { label: 'Flash Flood Image Enable', key: 'ffImgEnable' },
  { label: 'GPS Sync', key: 'gpsSync' },
  { label: 'High Resolution Imaging', key: 'hResImgEnable' },
  { label: 'Image Hold Enable', key: 'imgHoldEnable' },
  { label: 'Image Hold End Hour', key: 'imgHoldEnd' },
  { label: 'Image Hold Start Hour', key: 'imgHoldStart' },
  { label: 'IP Address', key: 'ipAddress' },
  { label: 'Port Number', key: 'port' },
  { label: 'Previous Command', key: 'pCommand' },
  { label: 'Protocol Version', key: 'protocol' },
  { label: 'Tips', key: 'tips' },
  { label: 'Rainfall', key: 'rainfall' },
  { label: 'Intensity', key: 'intensity' },
];

interface ExportDevicesModalProps {
  open: boolean;
  onClose: () => void;
  selectedDeviceIds: readonly string[];
}

export const ExportDevicesModal: React.FC<ExportDevicesModalProps> = ({
  open,
  onClose,
  selectedDeviceIds,
}) => {
  const { t } = useTranslation();
  const { showSuccess } = useNotification();
  const { handleError } = useApiErrorNotification();
  const [createExportJob, { isLoading }] = useCreateExportJobMutation();

  // Initialize with last 24 hours
  const [dateRange, setDateRange] = useState<DateRange>(() => DATE_RANGE_PRESETS.last24Hours());
  
  // Initialize with all fields selected (store keys, not full objects)
  const [selectedFieldKeys, setSelectedFieldKeys] = useState<Set<string>>(
    () => new Set(EXPORT_FIELDS.map(f => f.key))
  );

  const handleFieldToggle = useCallback((key: string) => {
    setSelectedFieldKeys((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(key)) {
        newSet.delete(key);
      } else {
        newSet.add(key);
      }
      return newSet;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    setSelectedFieldKeys(new Set(EXPORT_FIELDS.map(f => f.key)));
  }, []);

  const handleDeselectAll = useCallback(() => {
    setSelectedFieldKeys(new Set());
  }, []);

  const allFieldsSelected = useMemo(() => {
    return selectedFieldKeys.size === EXPORT_FIELDS.length;
  }, [selectedFieldKeys]);

  const noFieldsSelected = useMemo(() => {
    return selectedFieldKeys.size === 0;
  }, [selectedFieldKeys]);

  const handleExport = useCallback(async () => {
    try {
      // Always include IMEI and NI (Node ID) in the export
      const metricKeys = Array.from(selectedFieldKeys);
      if (!metricKeys.includes('IMEI')) {
        metricKeys.push('IMEI');
      }
      if (!metricKeys.includes('NI')) {
        metricKeys.push('NI');
      }
      
      await createExportJob({
        deviceIds: [...selectedDeviceIds],
        startDate: dateRange.start.toISOString(),
        endDate: dateRange.end.toISOString(),
        metricKeys,
      }).unwrap();

      showSuccess(t('modals.exportDevices.exportScheduled'));
      onClose();
    } catch (error) {
      handleError(error, t('modals.exportDevices.exportError'));
    }
  }, [selectedDeviceIds, dateRange, selectedFieldKeys, createExportJob, showSuccess, t, onClose, handleError]);

  const handleCancel = useCallback(() => {
    onClose();
  }, [onClose]);

  return (
    <BaseModal
      open={open}
      onClose={onClose}
      title={t('modals.exportDevices.title')}
      maxWidth="md"
      fullWidth
      onCancel={handleCancel}
      onConfirm={handleExport}
      confirmText={t('modals.exportDevices.export')}
      confirmDisabled={noFieldsSelected}
      isLoading={isLoading}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {/* Selected devices info */}
        <Alert severity="info" sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography variant="body2">
            {t('modals.exportDevices.selectedDevicesInfo', { count: selectedDeviceIds.length })}
          </Typography>
        </Alert>

        {/* Date Range Filter */}
        <DateRangeFilter
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          translationPrefix="modals.exportDevices"
          requireApply={false}
          maxRangeDays={30}
        />

        <Divider />

        {/* Field Selection */}
        <Box>
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between',
              alignItems: { xs: 'stretch', sm: 'center' },
              gap: 2,
              mb: 2,
            }}
          >
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                alignItems: { xs: 'flex-start', sm: 'center' },
                gap: 1,
              }}
            >
              <Typography variant="h6">{t('modals.exportDevices.selectFields')}</Typography>
              <Chip
                label={t('modals.exportDevices.fieldsSelected', { count: selectedFieldKeys.size })}
                size="small"
                color={noFieldsSelected ? 'error' : 'primary'}
                variant="outlined"
                sx={{ alignSelf: { xs: 'flex-start', sm: 'auto' } }}
              />
            </Box>
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                gap: 1,
              }}
            >
              <Button
                size="small"
                variant="outlined"
                onClick={handleSelectAll}
                disabled={allFieldsSelected}
                startIcon={<SelectAllIcon />}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                {t('modals.exportDevices.selectAll')}
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={handleDeselectAll}
                disabled={noFieldsSelected}
                startIcon={<ClearIcon />}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                {t('modals.exportDevices.deselectAll')}
              </Button>
            </Box>
          </Box>

          {/* Field checkboxes in a scrollable container */}
          <Box
            sx={{
              maxHeight: { xs: 'none', sm: '300px' },
              overflowY: { xs: 'visible', sm: 'auto' },
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1,
              p: 2,
              bgcolor: 'background.paper',
            }}
          >
            <FormGroup>
              {EXPORT_FIELDS.map((field) => (
                <FormControlLabel
                  key={field.key}
                  control={
                    <Checkbox
                      checked={selectedFieldKeys.has(field.key)}
                      onChange={() => handleFieldToggle(field.key)}
                      size="small"
                    />
                  }
                  label={field.label}
                />
              ))}
            </FormGroup>
          </Box>
        </Box>

        {/* Warning if no fields selected */}
        {noFieldsSelected && (
          <Alert severity="warning">{t('modals.exportDevices.noFieldsWarning')}</Alert>
        )}
      </Box>
    </BaseModal>
  );
};
