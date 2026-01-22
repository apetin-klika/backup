import React, { useState, useCallback, useMemo } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  ButtonGroup,
  Chip,
  Collapse,
  Alert,
} from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { 
  DateRange as DateRangeIcon, 
  Clear as ClearIcon, 
  Check as CheckIcon 
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import dayjs, { Dayjs } from 'dayjs';
import { 
  isDateRangeValid, 
  adjustEndDateToMaxRange, 
  adjustStartDateToMaxRange,
} from '../../../utils/dateRangeValidation';

// Date range presets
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

export interface DateRange {
  start: Date;
  end: Date;
}

export interface DateRangeFilterProps {
  dateRange: DateRange;
  onDateRangeChange: (dateRange: DateRange) => void;
  translationPrefix?: string;
  className?: string;
  sx?: any;
  /**
   * If true, shows an "Apply" button for custom ranges and requires explicit confirmation.
   * If false, changes are applied immediately as user interacts with date pickers.
   * @default true
   */
  requireApply?: boolean;
  /**
   * Maximum allowed date range in days. If undefined, no limit is applied.
   * Only telemetry-related pages should set this (e.g., Device Dashboard charts).
   * @default undefined (no limit)
   */
  maxRangeDays?: number;
}

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  dateRange,
  onDateRangeChange,
  translationPrefix = 'common',
  className,
  sx,
  requireApply = true,
  maxRangeDays,
}) => {
  const { t } = useTranslation();
  
  const [selectedPreset, setSelectedPreset] = useState<string>('last24Hours');
  const [showCustomRange, setShowCustomRange] = useState<boolean>(false);
  
  // Add state for pending custom range changes using dayjs
  // Only used when requireApply is true
  const [pendingCustomRange, setPendingCustomRange] = useState<{ start: Dayjs; end: Dayjs } | null>(null);
  
  // Track if current range exceeds max allowed
  const [rangeError, setRangeError] = useState<string | null>(null);

  const handleDateRangePreset = useCallback((preset: string) => {
    setSelectedPreset(preset);
    setShowCustomRange(false);
    setPendingCustomRange(null); // Clear any pending changes
    setRangeError(null); // Clear any errors
    if (preset in DATE_RANGE_PRESETS) {
      const newRange = DATE_RANGE_PRESETS[preset as keyof typeof DATE_RANGE_PRESETS]();
      onDateRangeChange(newRange);
    }
  }, [onDateRangeChange]);

  const handleCustomRangeToggle = useCallback(() => {
    setShowCustomRange(true);
    setSelectedPreset('');
    // Initialize pending range with current applied range (convert Date to Dayjs)
    // Only needed when requireApply is true
    if (requireApply) {
      setPendingCustomRange({
        start: dayjs(dateRange.start),
        end: dayjs(dateRange.end)
      });
    }
  }, [dateRange, requireApply]);

  const handleClearCustomRange = useCallback(() => {
    setShowCustomRange(false);
    setPendingCustomRange(null); // Clear any pending changes
    setRangeError(null); // Clear any errors
    // Reset to last 24 hours default
    setSelectedPreset('last24Hours');
    const defaultRange = DATE_RANGE_PRESETS.last24Hours();
    onDateRangeChange(defaultRange);
  }, [onDateRangeChange]);

  const handleStartDateChange = useCallback((newDate: Dayjs | null) => {
    if (newDate && newDate.isValid()) {
      if (requireApply) {
        // Deferred mode: Store in pending state
        setPendingCustomRange(prev => {
          const currentEnd = prev ? prev.end : dayjs(dateRange.end);
          // If new start date is after end date, adjust end date to be same as start date
          let adjustedEnd = newDate.isAfter(currentEnd) ? newDate : currentEnd;
          
          // Validate and adjust if range exceeds max (only if maxRangeDays is set)
          if (maxRangeDays !== undefined && !isDateRangeValid(newDate.toDate(), adjustedEnd.toDate(), maxRangeDays)) {
            adjustedEnd = dayjs(adjustEndDateToMaxRange(newDate.toDate(), adjustedEnd.toDate(), maxRangeDays));
            setRangeError(t(`${translationPrefix}.dateRangeExceedsMax`, { days: maxRangeDays }));
          } else {
            setRangeError(null);
          }
          
          return { start: newDate, end: adjustedEnd };
        });
      } else {
        // Auto-apply mode: Apply immediately
        const currentEnd = dayjs(dateRange.end);
        let adjustedEnd = newDate.isAfter(currentEnd) ? newDate : currentEnd;
        
        // Validate and adjust if range exceeds max (only if maxRangeDays is set)
        if (maxRangeDays !== undefined && !isDateRangeValid(newDate.toDate(), adjustedEnd.toDate(), maxRangeDays)) {
          adjustedEnd = dayjs(adjustEndDateToMaxRange(newDate.toDate(), adjustedEnd.toDate(), maxRangeDays));
          setRangeError(t(`${translationPrefix}.dateRangeExceedsMax`, { days: maxRangeDays }));
        } else {
          setRangeError(null);
        }
        
        onDateRangeChange({
          start: newDate.toDate(),
          end: adjustedEnd.toDate()
        });
      }
      setSelectedPreset('');
      setShowCustomRange(true);
    }
  }, [dateRange.end, maxRangeDays, onDateRangeChange, requireApply, t, translationPrefix]);

  const handleEndDateChange = useCallback((newDate: Dayjs | null) => {
    if (newDate && newDate.isValid()) {
      if (requireApply) {
        // Deferred mode: Store in pending state
        setPendingCustomRange(prev => {
          const currentStart = prev ? prev.start : dayjs(dateRange.start);
          // If new end date is before start date, adjust start date to be same as end date
          let adjustedStart = newDate.isBefore(currentStart) ? newDate : currentStart;
          
          // Validate and adjust if range exceeds max (only if maxRangeDays is set)
          if (maxRangeDays !== undefined && !isDateRangeValid(adjustedStart.toDate(), newDate.toDate(), maxRangeDays)) {
            adjustedStart = dayjs(adjustStartDateToMaxRange(adjustedStart.toDate(), newDate.toDate(), maxRangeDays));
            setRangeError(t(`${translationPrefix}.dateRangeExceedsMax`, { days: maxRangeDays }));
          } else {
            setRangeError(null);
          }
          
          return { start: adjustedStart, end: newDate };
        });
      } else {
        // Auto-apply mode: Apply immediately
        const currentStart = dayjs(dateRange.start);
        let adjustedStart = newDate.isBefore(currentStart) ? newDate : currentStart;
        
        // Validate and adjust if range exceeds max (only if maxRangeDays is set)
        if (maxRangeDays !== undefined && !isDateRangeValid(adjustedStart.toDate(), newDate.toDate(), maxRangeDays)) {
          adjustedStart = dayjs(adjustStartDateToMaxRange(adjustedStart.toDate(), newDate.toDate(), maxRangeDays));
          setRangeError(t(`${translationPrefix}.dateRangeExceedsMax`, { days: maxRangeDays }));
        } else {
          setRangeError(null);
        }
        
        onDateRangeChange({
          start: adjustedStart.toDate(),
          end: newDate.toDate()
        });
      }
      setSelectedPreset('');
      setShowCustomRange(true);
    }
  }, [dateRange.start, maxRangeDays, onDateRangeChange, requireApply, t, translationPrefix]);

  const handleApplyCustomRange = useCallback(() => {
    if (pendingCustomRange) {
      onDateRangeChange({
        start: pendingCustomRange.start.toDate(),
        end: pendingCustomRange.end.toDate()
      });
      setPendingCustomRange(null);
    }
  }, [pendingCustomRange, onDateRangeChange]);

  // Check if there are pending changes
  // Only relevant when requireApply is true
  const hasPendingChanges = useMemo(() => {
    if (!requireApply) return false;
    if (!pendingCustomRange) return false;
    return pendingCustomRange.start.toDate().getTime() !== dateRange.start.getTime() || 
           pendingCustomRange.end.toDate().getTime() !== dateRange.end.getTime();
  }, [pendingCustomRange, dateRange, requireApply]);

  // Get display range for inputs (pending if available, otherwise current)
  const displayRange = useMemo(() => {
    if (requireApply && pendingCustomRange) {
      return pendingCustomRange;
    }
    return {
      start: dayjs(dateRange.start),
      end: dayjs(dateRange.end)
    };
  }, [pendingCustomRange, dateRange, requireApply]);

  return (
    <Paper sx={{ p: 3, mb: 2, ...sx }} className={className}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        {t(`${translationPrefix}.dateRange`)}
      </Typography>
      
      {/* Date Range Presets */}
      <Box sx={{ mb: 1, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <ButtonGroup variant="outlined" size="small">
          <Button
            variant={selectedPreset === 'last24Hours' ? 'contained' : 'outlined'}
            onClick={() => handleDateRangePreset('last24Hours')}
          >
            {t(`${translationPrefix}.last24Hours`)}
          </Button>
          <Button
            variant={selectedPreset === 'last7Days' ? 'contained' : 'outlined'}
            onClick={() => handleDateRangePreset('last7Days')}
          >
            {t(`${translationPrefix}.last7Days`)}
          </Button>
          <Button
            variant={selectedPreset === 'last30Days' ? 'contained' : 'outlined'}
            onClick={() => handleDateRangePreset('last30Days')}
          >
            {t(`${translationPrefix}.last30Days`)}
          </Button>
        </ButtonGroup>
        
        {/* Custom Range Button - only show when a preset is selected */}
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
              }
            }}
          >
            {t(`${translationPrefix}.customRange`)}
          </Button>
        )}

        {/* Custom Range Active Indicator */}
        {showCustomRange && (
          <Chip 
            label={t(`${translationPrefix}.customRangeActive`)}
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

      {/* Custom Date Range Inputs - only show when in custom mode */}
      <Collapse in={showCustomRange} timeout={300}>
        <Box 
          sx={{ 
            p: 2,
            mt: 2,
            bgcolor: 'action.hover',
            borderRadius: 1,
            border: '1px dashed',
            borderColor: 'primary.main'
          }}
        >
          {/* Error Alert */}
          {rangeError && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {rangeError}
            </Alert>
          )}
          
          <Box
            sx={{ 
              display: 'grid', 
              gridTemplateColumns: { 
                xs: '1fr', 
                sm: requireApply ? 'repeat(2, 1fr) auto' : 'repeat(2, 1fr)' 
              }, 
              gap: 2,
              alignItems: 'end',
            }}
          >
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <DateTimePicker
                label={t(`${translationPrefix}.startDate`)}
                value={displayRange.start}
                onChange={handleStartDateChange}
                maxDateTime={displayRange.end}
                slotProps={{
                  textField: {
                    size: 'small',
                    fullWidth: true
                  }
                }}
              />
              <DateTimePicker
                label={t(`${translationPrefix}.endDate`)}
                value={displayRange.end}
                onChange={handleEndDateChange}
                minDateTime={displayRange.start}
                slotProps={{
                  textField: {
                    size: 'small',
                    fullWidth: true
                  }
                }}
              />
            </LocalizationProvider>
            
            {/* Apply button - only show when requireApply is true */}
            {requireApply && (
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
                  justifySelf: { xs: 'center', sm: 'start' }
                }}
              >
                <CheckIcon fontSize="small" />
              </Button>
            )}
          </Box>
        </Box>
      </Collapse>
    </Paper>
  );
};