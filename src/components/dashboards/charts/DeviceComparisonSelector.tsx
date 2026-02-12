import React, { useMemo } from 'react';
import { Autocomplete, TextField, Chip, Paper } from '@mui/material';
import { Clear as ClearIcon, CompareArrows as CompareIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useDeviceComparison } from './DeviceComparisonProvider';
import type { DeviceSnapshot } from '../../devices/map/utils';
import { DEVICE_COMPARISON_COLORS } from '../../../utils/chartUtils';

interface DeviceComparisonSelectorProps {
  availableDevices: DeviceSnapshot[];
}

export const DeviceComparisonSelector: React.FC<DeviceComparisonSelectorProps> = ({ availableDevices }) => {
  const { t } = useTranslation();
  const { primaryDeviceId, comparisonDeviceIds, addComparisonDevice, removeComparisonDevice, clearComparisonDevices, canAddMoreDevices, maxComparisonDevices } = useDeviceComparison();

  // Indicator device types that should not be available for comparison
  const INDICATOR_DEVICE_TYPES = ['HWWS', 'LWC'];

  // Filter out the primary device and indicator devices from selection options
  const selectableDevices = useMemo(
    () => availableDevices.filter(
      (device) => device.id !== primaryDeviceId && !INDICATOR_DEVICE_TYPES.includes(device.type)
    ),
    [availableDevices, primaryDeviceId],
  );

  // Get selected devices for autocomplete
  const selectedDevices = useMemo(
    () => selectableDevices.filter((device) => comparisonDeviceIds.includes(device.id)),
    [selectableDevices, comparisonDeviceIds],
  );

  const handleDeviceSelect = (_event: React.SyntheticEvent, newValue: DeviceSnapshot[]) => {
    // Find devices that were added
    const addedDevices = newValue.filter((device) => !comparisonDeviceIds.includes(device.id));
    
    // Find devices that were removed
    const removedDeviceIds = comparisonDeviceIds.filter(
      (id) => !newValue.find((device) => device.id === id),
    );

    // Add new devices
    addedDevices.forEach((device) => addComparisonDevice(device.id));

    // Remove deselected devices
    removedDeviceIds.forEach((id) => removeComparisonDevice(id));
  };

  const hasComparison = comparisonDeviceIds.length > 0;

  return (
    <Paper sx={{ p: 3, mb: 1, display: 'flex', alignItems: 'center', flexDirection: { xs: 'column', md: 'row' }, gap: 2 }}>
      {hasComparison && (
        <Chip
          label={t('pages.dashboards.clearComparison')}
          size="medium"
          color="primary"
          variant="filled"
          icon={<CompareIcon />}
          onDelete={clearComparisonDevices}
          deleteIcon={<ClearIcon />}
          sx={{ 
            p: 2,
            fontSize: '0.875rem',
            fontWeight: 500,
            '& .MuiChip-deleteIcon': {
              fontSize: '1.125rem'
            },
            width: 'fit-content',
            flexShrink: 0,
          }}
        />
      )}

      <Autocomplete
        key={comparisonDeviceIds.join(',')} // Force re-render when comparison devices change
        multiple
        size="small"
        options={selectableDevices}
        getOptionLabel={(option) => option.name}
        value={selectedDevices}
        onChange={handleDeviceSelect}
        disabled={!canAddMoreDevices && selectedDevices.length === 0}
        renderInput={(params) => (
          <TextField
            {...params}
            label={t('pages.dashboards.compareDevices', { max: maxComparisonDevices })}
            placeholder={canAddMoreDevices ? t('pages.dashboards.selectDevicesToCompare') : ''}
          />
        )}
        renderOption={(props, option) => (
          <li {...props} key={option.id}>
            {option.name}
          </li>
        )}
        renderValue={(value, getTagProps) =>
          value.map((option, index) => {
            // Get the index in comparisonDeviceIds to determine color (offset by 1 since primary is index 0)
            const comparisonIndex = comparisonDeviceIds.indexOf(option.id);
            const colorIndex = comparisonIndex + 1; // Offset by 1 since primary device is at index 0
            const chipColor = DEVICE_COMPARISON_COLORS[colorIndex] || DEVICE_COMPARISON_COLORS[1];
            
            return (
              <Chip
                {...getTagProps({ index })}
                key={option.id}
                label={option.name}
                size="small"
                icon={<CompareIcon />}
                sx={{
                  backgroundColor: chipColor,
                  color: '#fff',
                  '& .MuiChip-icon': {
                    color: '#fff',
                  },
                  '& .MuiChip-deleteIcon': {
                    color: 'rgba(255, 255, 255, 0.7)',
                    '&:hover': {
                      color: '#fff',
                    },
                  },
                }}
              />
            );
          })
        }
        sx={{ minWidth: 280, flexGrow: 1 }}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        noOptionsText={t('pages.dashboards.noDevicesAvailable')}
      />
    </Paper>
  );
};
