import type { SxProps } from '@mui/material';
import type { Theme } from '@mui/system';

export interface FilterOption {
  id: string;
  title: string;
}

export interface FilterDefinition {
  id: string;
  label: string;
  placeholder?: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}

export interface ActionDefinition {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  tooltip?: string;
  color?: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
  variant?: 'text' | 'outlined' | 'contained';
  disabled?: boolean;
  loading?: boolean;
}

export interface DataTableToolbarProps {
  searchPlaceholder: string;
  addButtonLabel?: string;
  deleteSelectedLabel?: string;
  selectedLabel?: string;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  numSelected?: number;
  onDeleteSelected?: () => void;
  onAdd?: () => void;
  filters?: FilterDefinition[];
  actions?: ActionDefinition[];
  showAddButton?: boolean;
  showDeleteButton?: boolean;
  showSearch?: boolean;
  searchBarSx?: SxProps<Theme>;
  onExportSelected?: () => void;
  exportSelectedLabel?: string;
  ref?: React.Ref<HTMLDivElement>;
}

// Column configuration for DataTableHead
export interface ColumnDefinition<T = any> {
  id: keyof T | string;
  numeric: boolean;
  disablePadding: boolean;
  label?: string; // Optional override for the label
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  cellStyle?: React.CSSProperties; // Custom styles for table cells
}

// Props for DataTableHead component
export interface DataTableHeadProps<T = any> {
  columns: ColumnDefinition<T>[];
  showCheckbox: boolean;
  numSelected?: number;
  rowCount: number;
  onSelectAllClick?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  showActions?: boolean;
  actionsLabel?: string;
  selectAllAriaLabel?: string;
  getColumnLabel?: (columnId: string) => string;
  // Sorting props
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (columnId: string) => void;
}

// Props for DataTableBody component
export interface DataTableBodyProps<T = any> {
  /** Array of data items to display */
  data: T[];
  /** Column definitions for rendering */
  columns: ColumnDefinition<T>[];
  /** Whether to show checkboxes for selection */
  showCheckbox: boolean;
  /** Array of selected item IDs */
  selected: readonly string[];
  /** Callback when a row is clicked for selection */
  onRowClick?: (event: React.MouseEvent<unknown>, item: T) => void;
  /** Callback when a checkbox is clicked */
  onCheckboxClick?: (event: React.MouseEvent<unknown>, id: string) => void;
  /** Callback when the row menu button is clicked */
  onRowMenuClick?: (event: React.MouseEvent<HTMLElement>, id: string) => void;
  /** Function to get the unique ID from an item */
  getItemId: (item: T) => string;
  /** Function to render a cell value for a given column */
  renderCell: (item: T, column: ColumnDefinition<T>) => React.ReactNode;
  /** Whether to show the actions column */
  showActions?: boolean;
  /** Loading state */
  isLoading: boolean;
  /** Error state */
  isError: boolean;
  /** Custom loading text */
  loadingText?: string;
  /** Custom error text */
  errorText?: string;
  /** Custom no data text */
  noDataText?: string;
  /** Number of columns for loader span calculation */
  totalColumns?: number;
}

// Props for TableLoader component
export interface TableLoaderProps {
  /** Number of columns the loader should span */
  colSpan: number;
  /** Whether to show loading text below the spinner */
  showText?: boolean;
  /** Custom loading text (overrides default) */
  loadingText?: string;
  /** Size of the CircularProgress spinner */
  size?: number;
}
