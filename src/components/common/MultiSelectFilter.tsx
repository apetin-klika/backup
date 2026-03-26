import React from 'react';
import {
  Box,
  Chip,
  FormControl,
  InputLabel,
  Select,
  OutlinedInput,
  MenuItem,
  type SelectChangeEvent,
} from '@mui/material';

interface MultiSelectFilterProps {
  label: string;
  value: string[];
  options: readonly string[];
  onChange: (value: string[]) => void;
  getOptionLabel?: (option: string) => string;
}

export const MultiSelectFilter: React.FC<MultiSelectFilterProps> = ({
  label,
  value,
  options,
  onChange,
  getOptionLabel = (option) => option,
}) => {
  const handleChange = (event: SelectChangeEvent<string[]>) => {
    const val = event.target.value;
    onChange(typeof val === 'string' ? val.split(',') : val);
  };

  return (
    <FormControl size="small">
      <InputLabel sx={{ color: 'rgba(0, 0, 0, 0.38)' }}>{label}</InputLabel>
      <Select<string[]>
        multiple
        value={value}
        onChange={handleChange}
        input={<OutlinedInput label={label} />}
        renderValue={(selected) => (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {selected.map((v) => (
              <Chip key={v} label={getOptionLabel(v)} size="small" />
            ))}
          </Box>
        )}
      >
        {options.map((option) => (
          <MenuItem key={option} value={option}>
            {getOptionLabel(option)}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};
