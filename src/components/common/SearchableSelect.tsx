import { Autocomplete, TextField } from '@mui/material';
import type { AutocompleteProps } from '@mui/material';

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
  value: T | null;
  onChange: (value: T | null) => void;
  label: string;
  placeholder?: string;
  noOptionsText?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  getOptionLabel?: (option: T) => string;
  sx?: AutocompleteProps<T, false, false, false>['sx'];
  fullWidth?: boolean;
  error?: boolean;
  helperText?: string;
}

export function SearchableSelect<T extends SearchableOption>({
  options,
  value,
  onChange,
  label,
  placeholder,
  noOptionsText = 'No options available',
  disabled = false,
  autoFocus = false,
  getOptionLabel,
  sx,
  fullWidth = true,
  error = false,
  helperText,
}: SearchableSelectProps<T>) {
  const defaultGetOptionLabel = (option: T) => option.label || `Item ${option.id}`;

  return (
    <Autocomplete
      fullWidth={fullWidth}
      options={options}
      getOptionLabel={getOptionLabel || defaultGetOptionLabel}
      value={value}
      onChange={(_, newValue) => onChange(newValue)}
      disabled={disabled}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          variant="outlined"
          placeholder={placeholder}
          autoFocus={autoFocus}
          error={error}
          helperText={helperText}
        />
      )}
      noOptionsText={noOptionsText}
      sx={sx}
      autoHighlight
      isOptionEqualToValue={(option, value) => option.id === value.id}
    />
  );
}
