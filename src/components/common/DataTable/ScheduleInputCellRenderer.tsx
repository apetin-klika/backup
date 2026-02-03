import React, { useMemo } from 'react';
import { Box, IconButton, Stack, Typography, Chip } from '@mui/material';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import dayjs, { Dayjs } from 'dayjs';

import { useTranslation } from 'react-i18next';

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

interface ScheduleInputCellProps {
  value: Record<string, string[]>;
  onChange: (newValue: Record<string, string[]>) => void;
}

const actionButtonsStyle = {
  color: 'grey.500',
  '&:hover': {
    backgroundColor: 'grey.100',
    color: 'primary.main',
  },
};

export const ScheduleInputCell: React.FC<ScheduleInputCellProps> = ({ value, onChange }) => {
  const { t } = useTranslation();
  const DAY_LABELS: Record<string, string> = useMemo(
    () => ({
      Mon: t('common.daysOfWeek.Mon'),
      Tue: t('common.daysOfWeek.Tue'),
      Wed: t('common.daysOfWeek.Wed'),
      Thu: t('common.daysOfWeek.Thu'),
      Fri: t('common.daysOfWeek.Fri'),
      Sat: t('common.daysOfWeek.Sat'),
      Sun: t('common.daysOfWeek.Sun'),
    }),
    [t],
  );

  const [editing, setEditing] = React.useState<{ day: string; idx: number } | null>(null);
  const [pickerValue, setPickerValue] = React.useState<Dayjs | null>(null);

  const handleAddTime = (day: string) => {
    setEditing({ day, idx: -1 });
    setPickerValue(dayjs('1970-01-01T12:00:00'));
  };

  const handleEditTime = (day: string, idx: number, time: string) => {
    setEditing({ day, idx });
    setPickerValue(dayjs(`1970-01-01T${time}:00`));
  };

  const handlePickerAccept = (newValue: Dayjs | null) => {
    if (!editing || !newValue) return;
    const { day, idx } = editing;
    const timeStr = newValue.format('HH:mm');
    const current = value[day] || [];
    let updated: string[];
    if (idx === -1) {
      // Add
      updated = [...current, timeStr].sort();
    } else {
      // Edit
      updated = [...current];
      updated[idx] = timeStr;
      updated = Array.from(new Set(updated)).sort();
    }

    onChange({ ...value, [day]: updated });
  };

  const handleRemoveTime = (day: string, idx: number) => {
    const current = value[day] || [];
    const updated = current.filter((_, i) => i !== idx);
    onChange({ ...value, [day]: updated });
  };

  return (
    <Stack spacing={1} sx={{ maxWidth: 400 }}>
      {DAYS.map((day) => (
        <React.Fragment key={day}>
          <Box sx={{ display: 'flex', alignItems: 'start', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="body2" sx={{ minWidth: 70 }}>
                {DAY_LABELS[day]}
              </Typography>
              <IconButton size="small" onClick={() => handleAddTime(day)} aria-label="Add time" color="primary">
                <AddIcon fontSize="small" />
              </IconButton>
            </Box>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {(value[day] || []).map((time, idx) => (
                <Chip
                  key={time + idx}
                  label={time}
                  onDelete={() => {}}
                  deleteIcon={
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <IconButton
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditTime(day, idx, time);
                        }}
                        size="small"
                        sx={{
                          ...actionButtonsStyle,
                          mr: 0.5,
                        }}
                        title={t('common.edit')}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveTime(day, idx);
                        }}
                        size="small"
                        sx={{
                          ...actionButtonsStyle,
                        }}
                        title={t('common.delete')}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  }
                  sx={{ mr: 0.5, mb: 0.5 }}
                />
              ))}
            </Stack>
          </Box>
          {editing && editing.day === day && (
            <TimePicker
              open
              ampm={false}
              defaultValue={pickerValue}
              onAccept={handlePickerAccept}
              onClose={() => {
                setEditing(null);
                setPickerValue(null);
              }}
              slotProps={{ textField: { size: 'small', sx: { width: 120 } }, actionBar: {} }}
            />
          )}
        </React.Fragment>
      ))}
    </Stack>
  );
};
