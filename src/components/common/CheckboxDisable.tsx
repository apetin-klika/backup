import React from 'react';
import { Checkbox, FormControlLabel } from '@mui/material';
import { Controller } from 'react-hook-form';
import type { Control, ControllerRenderProps, FieldPath, FieldValues } from 'react-hook-form';
import type { SxProps, Theme } from '@mui/material/styles';

interface CheckboxDisableProps<T extends FieldValues> {
  name: FieldPath<T>;
  control: Control<T>;
  label: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>, field: ControllerRenderProps<T, FieldPath<T>>) => void;
  onChangeAddon?: (e: React.ChangeEvent<HTMLInputElement>, field: ControllerRenderProps<T, FieldPath<T>>) => void;
  sx?: SxProps<Theme>;
}

export const CheckboxDisable = <T extends FieldValues>({
  name,
  control,
  label,
  onChange,
  onChangeAddon,
  sx,
}: CheckboxDisableProps<T>) => (
  <Controller
    name={name}
    control={control}
    render={({ field }) => (
      <FormControlLabel
        control={
          <Checkbox
            checked={Boolean(field.value)}
            onChange={(e) => {
              if (onChange) {
                onChange(e, field);
              } else {
                field.onChange(e.target.checked);
              }

              if (onChangeAddon) {
                onChangeAddon(e, field);
              }
            }}
            size="small"
          />
        }
        label={label}
        sx={sx ?? { mt: 1, whiteSpace: 'nowrap' }}
      />
    )}
  />
);