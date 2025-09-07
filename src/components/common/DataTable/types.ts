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
  entityName: string;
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