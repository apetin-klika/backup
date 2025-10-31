import { Autocomplete, TextField } from '@mui/material';
import type { AutocompleteProps, SxProps, Theme } from '@mui/material';

/**
 * A reusable searchable dropdown component with type-ahead filtering.
 *
 * @example
 * ```tsx
 * interface Customer extends SearchableOption {
 *   name: string;
 * }
 *
 * const [selected, setSelected] = useState<Customer | null>(null);
 *
 * <SearchableSelect
 *   options={customers}
 *   value={selected}
 *   onChange={setSelected}
 *   label="Select Customer"
 *   placeholder="Type to search..."
 *   getOptionLabel={(option) => option.name}
 * />
 * ```
 */

export interface SearchableOption {
  id: string;
  label: string;
}

interface SearchableSelectProps<T extends SearchableOption> {
  options: T[];
  value: T | T[] | null;
  onChange: (value: T | T[] | null) => void;
  label: string;
  required?: boolean;
  placeholder?: string;
  noOptionsText?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  getOptionLabel?: (option: T) => string;
  sx?: AutocompleteProps<T, false, false, false>['sx'];
  fullWidth?: boolean;
  error?: boolean;
  helperText?: string;
  variant?: 'default' | 'compact';
  multiple?: boolean;
}

export function SearchableSelect<T extends SearchableOption>({
  options,
  value,
  onChange,
  label,
  required,
  placeholder,
  noOptionsText = 'No options available',
  disabled = false,
  autoFocus = false,
  getOptionLabel,
  sx,
  fullWidth = true,
  error = false,
  helperText,
  variant = 'default',
  multiple = false,
}: SearchableSelectProps<T>) {
  const defaultGetOptionLabel = (option: T) => option.label || `Item ${option.id}`;

  // Compact variant styles for toolbar usage
  const compactStyles: SxProps<Theme> =
    variant === 'compact'
      ? {
          '& .MuiInputBase-root': {
            height: '40px',
          },
          '& .MuiAutocomplete-input': {
            padding: '0 !important',
            ml: '8px',
          },
          '&  .MuiInputLabel-formControl': {
            top: '-7px',
            color: 'text.disabled',
          },
          '& .MuiInputLabel-shrink': {
            transform: 'translate(14px, -1px) scale(0.75)',
          },
        }
      : {};

  return (
    <Autocomplete
      fullWidth={fullWidth}
      options={options}
      getOptionLabel={getOptionLabel || defaultGetOptionLabel}
      value={value}
      onChange={(_, newValue) => onChange(newValue)}
      disabled={disabled}
      multiple={multiple}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          required={required}
          variant="outlined"
          placeholder={placeholder}
          autoFocus={autoFocus}
          error={error}
          helperText={helperText}
        />
      )}
      noOptionsText={noOptionsText}
      sx={{ ...compactStyles, ...sx }}
      autoHighlight
      isOptionEqualToValue={(option, value) => option.id === value.id}
    />
  );
}
