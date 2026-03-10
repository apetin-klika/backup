import { Autocomplete, TextField } from '@mui/material';
import type {
  AutocompleteFreeSoloValueMapping,
  AutocompleteProps,
  AutocompleteValue,
  SxProps,
  Theme,
} from '@mui/material';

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

interface SearchableSelectProps<
  T extends SearchableOption,
  Multiple extends boolean = false,
  DisableClearable extends boolean = false,
  FreeSolo extends boolean = false,
> {
  options: AutocompleteProps<T, Multiple, DisableClearable, FreeSolo>['options'];
  value: AutocompleteValue<T, Multiple, DisableClearable, FreeSolo>;
  onChange: (value: AutocompleteValue<T, Multiple, DisableClearable, FreeSolo>) => void;
  label: string;
  required?: boolean;
  placeholder?: string;
  noOptionsText?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  getOptionLabel?: AutocompleteProps<T, Multiple, DisableClearable, FreeSolo>['getOptionLabel'];
  sx?: AutocompleteProps<T, Multiple, DisableClearable, FreeSolo>['sx'];
  fullWidth?: boolean;
  error?: boolean;
  helperText?: React.ReactNode;
  variant?: 'default' | 'compact';
  multiple?: AutocompleteProps<T, Multiple, DisableClearable, FreeSolo>['multiple'];
}

export function SearchableSelect<
  T extends SearchableOption,
  Multiple extends boolean = false,
  DisableClearable extends boolean = false,
  FreeSolo extends boolean = false,
>({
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
  multiple = false as AutocompleteProps<T, Multiple, DisableClearable, FreeSolo>['multiple'],
}: SearchableSelectProps<T, Multiple, DisableClearable, FreeSolo>) {
  const defaultGetOptionLabel = (option: T | AutocompleteFreeSoloValueMapping<FreeSolo>): string => {
    if (typeof option === 'string') {
      return option;
    }
    if (option && typeof option === 'object' && 'label' in option && 'id' in option) {
      return (option as T).label || `Item ${(option as T).id}`;
    }
    return '';
  };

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
    <Autocomplete<T, Multiple, DisableClearable, FreeSolo>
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
