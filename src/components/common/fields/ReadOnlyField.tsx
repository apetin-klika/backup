import React from 'react';
import { Typography, TextField, Box, Chip } from '@mui/material';
import { useTranslation } from 'react-i18next';

export type FieldVariant = 'outlined' | 'minimal';
export type FieldType = 'text' | 'chip';

interface ReadOnlyFieldProps {
  label?: string;
  value: string;
  multiline?: boolean;
  variant?: FieldVariant;
  type?: FieldType;
  rows?: number;
  sx?: object;
}

export const ReadOnlyField: React.FC<ReadOnlyFieldProps> = ({
  label,
  value,
  multiline = false,
  variant = 'outlined',
  type = 'text',
  sx,
}) => {
  const { t } = useTranslation();
  const displayValue = value || t('common.notSpecified');
  const isEmpty = value == undefined;

  if (type === 'chip') {
    return (
      <Box sx={{ mb: 2 }}>
        {label && (
          <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1 }}>
            {label}
          </Typography>
        )}
        <Chip
          label={displayValue}
          variant={'outlined'}
          color={'default'}
          sx={{
            textTransform: 'capitalize',
            backgroundColor: 'grey.100',
            color: 'grey.600',
            borderColor: 'grey.300',
            '&:hover': {
              backgroundColor: 'grey.100',
              cursor: 'default',
            },
            ...sx,
          }}
        />
      </Box>
    );
  }

  if (variant === 'minimal') {
    return (
      <Box sx={{ mb: 1 }}>
        {label && (
          <Typography
            variant="caption"
            component="label"
            sx={{
              display: 'block',
              color: 'text.secondary',
              fontWeight: 500,
              mb: 0.5,
              fontSize: '0.75rem',
            }}
          >
            {label}
          </Typography>
        )}
        <Typography
          variant="body2"
          sx={{
            color: isEmpty ? 'text.disabled' : 'grey.600',
            fontStyle: isEmpty ? 'italic' : 'normal',
            minHeight: multiline ? '4rem' : 'auto',
            p: 1.5,
            border: '1px solid',
            borderColor: 'grey.300',
            borderRadius: 1,
            backgroundColor: 'grey.100',
            whiteSpace: multiline ? 'pre-wrap' : 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            cursor: 'default',
            userSelect: 'text',
            ...sx,
          }}
        >
          {displayValue}
        </Typography>
      </Box>
    );
  }

  // Default outlined variant using TextField
  return (
    <TextField
      label={label}
      value={displayValue}
      fullWidth
      multiline={multiline}
      rows={multiline ? 3 : undefined}
      variant="outlined"
      InputProps={{
        readOnly: true,
        sx: isEmpty ? { fontStyle: 'italic', color: 'text.disabled' } : undefined,
      }}
      sx={{ mb: multiline ? 0 : 1, ...sx }}
    />
  );
};
