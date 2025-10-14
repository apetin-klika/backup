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

// Available export fields
const EXPORT_FIELDS = [
  'Depth',
  'Rise Rate Indicator',
  'Drop Rate Indicator',
  'Depth Alert Indicator',
  'Latitude',
  'Longitude',
  'Elevation',
  'Water Temp.',
  'Baro. Press.',
  'Battery Level',
  'RSSI',
  'Sampling Mode',
  'Reporting Mode',
  'Calib. Value',
  'MSL Offset',
  'MSL Depth',
  'Image File',
  'Gateway Type',
  'Calibration Type',
  'Depth Det. Image Enable',
  'Depth Alert Level 1',
  'Depth Alert Level 2',
  'Depth Alert Level 3',
  'Depth Det. Holdoff',
  'Depth Hold Hours',
  'Drop Rate Image Enable',
  'Drop Rate Enable',
  'Rise Rate Threshold',
  'Rise Rate Trigger Enable',
  'Rise Rate Image Enable',
  'GPS Sync',
  'High Res. Imaging Enable',
  'Image Hold Enable',
  'Image Hold End Hour',
  'Image Hold Start Hour',
  'IP Address',
  'Port',
  'Previous Command',
  'Protocol',
  'Tips',
  'Rainfall',
  'Intensity',
] as const;

interface ExportDevicesModalProps {
  open: boolean;
  onClose: () => void;
  selectedDeviceIds: readonly string[];
  onExport: (params: ExportDevicesParams) => void;
}

export interface ExportDevicesParams {
  deviceIds: readonly string[];
  dateRange: DateRange;
  fields: string[];
}

export const ExportDevicesModal: React.FC<ExportDevicesModalProps> = ({
  open,
  onClose,
  selectedDeviceIds,
  onExport,
}) => {
  const { t } = useTranslation();

  // Initialize with last 24 hours
  const [dateRange, setDateRange] = useState<DateRange>(() => DATE_RANGE_PRESETS.last24Hours());
  
  // Initialize with all fields selected
  const [selectedFields, setSelectedFields] = useState<Set<string>>(new Set(EXPORT_FIELDS));

  const handleFieldToggle = useCallback((field: string) => {
    setSelectedFields((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(field)) {
        newSet.delete(field);
      } else {
        newSet.add(field);
      }
      return newSet;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    setSelectedFields(new Set(EXPORT_FIELDS));
  }, []);

  const handleDeselectAll = useCallback(() => {
    setSelectedFields(new Set());
  }, []);

  const allFieldsSelected = useMemo(() => {
    return selectedFields.size === EXPORT_FIELDS.length;
  }, [selectedFields]);

  const noFieldsSelected = useMemo(() => {
    return selectedFields.size === 0;
  }, [selectedFields]);

  const handleExport = useCallback(() => {
    onExport({
      deviceIds: selectedDeviceIds,
      dateRange,
      fields: Array.from(selectedFields),
    });
    onClose();
  }, [selectedDeviceIds, dateRange, selectedFields, onExport, onClose]);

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
                label={t('modals.exportDevices.fieldsSelected', { count: selectedFields.size })}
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
                  key={field}
                  control={
                    <Checkbox
                      checked={selectedFields.has(field)}
                      onChange={() => handleFieldToggle(field)}
                      size="small"
                    />
                  }
                  label={field}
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
