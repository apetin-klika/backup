import React from 'react';
import { TextField, MenuItem, Box, Typography, FormControlLabel, Switch, CircularProgress } from '@mui/material';
import { Controller } from 'react-hook-form';
import type { Control, FieldPath, FieldValues } from 'react-hook-form';

interface BaseFieldProps {
  name: string;
  label: string;
  control: Control<any>;
  error?: boolean;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
}

interface TextFieldProps extends BaseFieldProps {
  type?: 'text' | 'email' | 'password' | 'number';
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
}

interface SelectFieldProps extends BaseFieldProps {
  options: Array<{ value: string; label: string; disabled?: boolean }>;
  emptyOptionLabel?: string;
  multiple?: boolean;
}

interface SwitchFieldProps extends Omit<BaseFieldProps, 'fullWidth'> {
  color?: 'primary' | 'secondary' | 'default' | 'info' | 'success' | 'warning' | 'error';
}

export const FormTextField = <T extends FieldValues>({
  name,
  label,
  control,
  error,
  helperText,
  required,
  disabled,
  fullWidth = true,
  type = 'text',
  multiline,
  rows,
  placeholder,
}: TextFieldProps & {
  name: FieldPath<T>;
  control: Control<T>;
}) => (
  <Controller
    name={name}
    control={control}
    render={({ field, fieldState }) => (
      <TextField
        {...field}
        label={label}
        type={type}
        multiline={multiline}
        rows={rows}
        placeholder={placeholder}
        fullWidth={fullWidth}
        variant="outlined"
        required={required}
        disabled={disabled}
        error={error || fieldState.invalid}
        helperText={error || fieldState.error ? fieldState.error?.message || helperText : helperText}
      />
    )}
  />
);

export const FormSelectField = <T extends FieldValues>({
  name,
  label,
  control,
  error,
  helperText,
  required,
  disabled,
  fullWidth = true,
  options,
  emptyOptionLabel,
  loading,
  multiple,
}: SelectFieldProps & {
  name: FieldPath<T>;
  control: Control<T>;
  loading?: boolean;
}) => (
  <Controller
    name={name}
    control={control}
    render={({ field, fieldState }) => (
      <TextField
        {...field}
        select
        label={label}
        fullWidth={fullWidth}
        variant="outlined"
        required={required}
        disabled={disabled}
        error={error || fieldState.invalid}
        helperText={error || fieldState.error ? fieldState.error?.message || helperText : helperText}
        slotProps={{
          input: {
            endAdornment: <>{loading ? <CircularProgress color="inherit" size={20} /> : null}</>,
          },
          select: {
            multiple,
          },
        }}
      >
        {emptyOptionLabel && (
          <MenuItem value="">
            <em>{emptyOptionLabel}</em>
          </MenuItem>
        )}
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
    )}
  />
);

export const FormSwitchField = <T extends FieldValues>({
  name,
  label,
  control,
  disabled,
  color = 'primary',
}: SwitchFieldProps & {
  name: FieldPath<T>;
  control: Control<T>;
}) => (
  <Controller
    name={name}
    control={control}
    render={({ field }) => (
      <FormControlLabel
        control={<Switch {...field} checked={field.value || false} disabled={disabled} color={color} />}
        label={label}
      />
    )}
  />
);

interface FormSectionProps {
  title?: string;
  children: React.ReactNode;
  columns?: 1 | 2 | 3;
  spacing?: number;
}

export const FormSection: React.FC<FormSectionProps> = ({ title, children, columns = 2, spacing = 2 }) => {
  const gridColumns = {
    1: '1fr',
    2: { xs: '1fr', sm: '1fr 1fr' },
    3: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
  };

  return (
    <Box sx={{ mb: 3 }}>
      {title && (
        <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
          {title}
        </Typography>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: gridColumns[columns], gap: spacing }}>{children}</Box>
    </Box>
  );
};
