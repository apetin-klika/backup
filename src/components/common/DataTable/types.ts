export interface FilterOption {
  id: string;
  title: string;
}

export interface FilterDefinition {
  id: string;
  label: string;
  placeholder: string;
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
}

export interface DataTableToolbarConfig {
  searchPlaceholder: string;
  addButtonLabel: string;
  deleteSelectedLabel: string;
  selectedLabel: string;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  numSelected: number;
  onDeleteSelected: () => void;
  onAdd: () => void;
  filters?: FilterDefinition[];
  actions?: ActionDefinition[];
  showAddButton?: boolean;
}

export interface DataTableToolbarProps extends DataTableToolbarConfig {}

// Column configuration for DataTableHead
export interface ColumnDefinition<T = any> {
  id: keyof T | string;
  numeric: boolean;
  disablePadding: boolean;
  label?: string; // Optional override for the label
  width?: string | number;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
}

// Props for DataTableHead component
export interface DataTableHeadProps<T = any> {
  columns: ColumnDefinition<T>[];
  showCheckbox: boolean;
  numSelected: number;
  rowCount: number;
  onSelectAllClick: (event: React.ChangeEvent<HTMLInputElement>) => void;
  showActions?: boolean;
  actionsLabel?: string;
  selectAllAriaLabel?: string;
  getColumnLabel?: (columnId: string) => string;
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