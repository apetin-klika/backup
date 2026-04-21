import React from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import {
  TextField,
  MenuItem,
  Box,
  Typography,
  FormControlLabel,
  Switch,
  CircularProgress,
  FormGroup,
  Checkbox,
  FormControl,
  FormLabel,
  Tooltip,
  IconButton,
} from '@mui/material';
import { InfoOutlined as InfoIcon } from '@mui/icons-material';
import { Controller } from 'react-hook-form';
import type { Control, FieldPath, FieldValues } from 'react-hook-form';
import { SearchableSelect } from './SearchableSelect';
import type { SearchableOption } from './SearchableSelect';

interface BaseFieldProps {
  name: string;
  label: string;
  control: Control<any>;
  error?: boolean;
  helperText?: React.ReactNode;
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

interface CheckboxGroupFieldProps extends BaseFieldProps {
  options: Array<{ value: string; label: string; disabled?: boolean }>;
}

interface SearchableSelectFieldProps extends BaseFieldProps {
  options: Array<{ value: string; label: string; disabled?: boolean }>;
  emptyOptionLabel?: string;
  placeholder?: string;
  multiple?: boolean;
}

interface ReadonlyFieldProps {
  label: string;
  value: string;
  sx?: SxProps<Theme>;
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

export const FormSearchableSelectField = <T extends FieldValues>({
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
  placeholder,
  multiple,
}: SearchableSelectFieldProps & {
  name: FieldPath<T>;
  control: Control<T>;
}) => (
  <Controller
    name={name}
    control={control}
    render={({ field, fieldState }) => {
      // Convert options to SearchableOption format
      const searchableOptions: SearchableOption[] = options.map((opt) => ({
        id: opt.value,
        label: opt.label,
      }));

      // Add empty option if emptyOptionLabel is provided
      const allOptions = emptyOptionLabel
        ? [{ id: '', label: emptyOptionLabel }, ...searchableOptions]
        : searchableOptions;

      const commonProps = {
        options: allOptions,
        label,
        required,
        autoFocus: false,
        placeholder,
        disabled,
        fullWidth,
        error: error || fieldState.invalid,
        helperText: error || fieldState.error ? fieldState.error?.message || helperText : helperText,
      };

      // Find the current value in options
      if (multiple) {
        const currentValues = Array.isArray(field.value)
          ? allOptions.filter((opt) => field.value.includes(opt.id))
          : [];

        return (
          <SearchableSelect
            {...commonProps}
            value={currentValues}
            onChange={(newValues) => field.onChange((newValues as SearchableOption[] | null)?.map((val) => val.id))}
            multiple={true}
          />
        );
      }

      const currentValue = allOptions.find((opt) => opt.id === field.value) || null;

      return (
        <SearchableSelect
          {...commonProps}
          value={currentValue}
          onChange={(newValue) => field.onChange((newValue as SearchableOption | null)?.id || '')}
          multiple={false}
        />
      );
    }}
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

export const FormCheckboxGroupField = <T extends FieldValues>({
  name,
  label,
  control,
  options,
  disabled,
  helperText,
  required,
}: CheckboxGroupFieldProps & {
  name: FieldPath<T>;
  control: Control<T>;
}) => (
  <Controller
    name={name}
    control={control}
    render={({ field, fieldState }) => {
      const selectedValues = (field.value || []) as string[];

      const handleChange = (optionValue: string) => {
        const newValue = selectedValues.includes(optionValue)
          ? selectedValues.filter((v: string) => v !== optionValue)
          : [...selectedValues, optionValue];
        field.onChange(newValue);
      };

      return (
        <Box sx={{ position: 'relative', width: '100%' }}>
          <FormControl
            component="fieldset"
            error={fieldState.invalid}
            disabled={disabled}
            fullWidth
            sx={{
              border: '1px solid',
              borderColor: fieldState.invalid ? 'error.main' : 'rgba(0, 0, 0, 0.23)',
              borderRadius: 1,
              padding: '8px 8px 8px 16px',
              minHeight: '56px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              '&:hover': {
                borderColor: fieldState.invalid ? 'error.main' : 'rgba(0, 0, 0, 0.87)',
              },
              '&:focus-within': {
                borderColor: fieldState.invalid ? 'error.main' : 'primary.main',
                borderWidth: '2px',
                padding: '7px 7px 7px 15px', // Adjust padding -1px to compensate for thicker border
              },
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                top: -9,
                left: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                backgroundColor: 'background.paper',
                paddingX: 0.5,
              }}
            >
              <FormLabel
                component="legend"
                required={required}
                sx={{
                  fontSize: '0.75rem',
                  lineHeight: 1,
                  color: fieldState.invalid ? 'error.main' : 'rgba(0, 0, 0, 0.6)',
                  position: 'relative',
                  padding: 0,
                  '&.Mui-focused': {
                    color: fieldState.invalid ? 'error.main' : 'primary.main',
                  },
                }}
              >
                {label}
              </FormLabel>
              {helperText && (
                <Tooltip title={helperText} arrow placement="top">
                  <IconButton
                    size="small"
                    sx={{
                      padding: 0,
                      width: 16,
                      height: 16,
                      color: 'rgba(0, 0, 0, 0.54)',
                      '&:hover': {
                        color: 'primary.main',
                        backgroundColor: 'transparent',
                      },
                    }}
                  >
                    <InfoIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
            <FormGroup row sx={{ gap: 1 }}>
              {options.map((option) => (
                <FormControlLabel
                  key={option.value}
                  control={
                    <Checkbox
                      checked={selectedValues.includes(option.value)}
                      onChange={() => handleChange(option.value)}
                      disabled={disabled || option.disabled}
                      size="small"
                    />
                  }
                  label={option.label}
                  sx={{
                    marginRight: 1,
                    '& .MuiTypography-root': {
                      fontSize: '0.875rem',
                    },
                  }}
                />
              ))}
            </FormGroup>
          </FormControl>
        </Box>
      );
    }}
  />
);

interface FormSectionProps {
  title?: string;
  children: React.ReactNode;
  columns?: 1 | 2 | 3;
  spacing?: number;
}

export const ReadonlyField: React.FC<ReadonlyFieldProps> = ({ label, value, sx }) => (
  <Box
    sx={[
      {
        height: '100%',
        display: 'flex',
        alignItems: 'center',
      },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  >
    <Typography variant="body2">
      {label}: <strong>{value}</strong>
    </Typography>
  </Box>
);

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
