import {
  TableHead,
  TableRow,
  TableCell,
  Checkbox,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { DataTableHeadProps, ColumnDefinition } from './types';

/**
 * Generic data table head component with configurable columns and optional checkbox selection.
 * Provides internationalized headers and consistent styling across all entity tables.
 * 
 * @template T The entity type for type-safe column definitions
 */
export function DataTableHead<T = any>({
  columns,
  showCheckbox,
  numSelected,
  rowCount,
  onSelectAllClick,
  showActions = true,
  actionsLabel,
  selectAllAriaLabel,
  getColumnLabel,
}: DataTableHeadProps<T>) {
  const { t } = useTranslation();

  const numSelectedSafe = numSelected ?? 0;

  // Default labels
  const defaultActionsLabel = actionsLabel || t('common.actions');
  const defaultSelectAllAriaLabel = selectAllAriaLabel || t('common.selectAll');

  /**
   * Get the display label for a column.
   * Priority: column.label > getColumnLabel callback > column.id
   */
  const getHeaderLabel = (column: ColumnDefinition<T>): string => {
    if (column.label) {
      return column.label;
    }
    
    if (getColumnLabel) {
      return getColumnLabel(String(column.id));
    }
    
    // Fallback to the column id as string
    return String(column.id);
  };

  /**
   * Determine the alignment for a column.
   * Priority: explicit align > numeric right-alignment > left default
   */
  const getColumnAlign = (column: ColumnDefinition<T>): 'left' | 'center' | 'right' => {
    if (column.align) {
      return column.align;
    }
    return column.numeric ? 'right' : 'left';
  };

  return (
    <TableHead>
      <TableRow>
        {/* Selection checkbox column */}
        {showCheckbox && (
          <TableCell padding="checkbox">
            <Checkbox
              color="primary"
              indeterminate={numSelectedSafe > 0 && numSelectedSafe < rowCount}
              checked={rowCount > 0 && numSelectedSafe === rowCount}
              onChange={onSelectAllClick}
              inputProps={{
                'aria-label': defaultSelectAllAriaLabel,
              }}
            />
          </TableCell>
        )}
        
        {/* Data columns */}
        {columns.map((column) => (
          <TableCell
            key={String(column.id)}
            align={getColumnAlign(column)}
            padding={column.disablePadding ? 'none' : 'normal'}
            style={column.cellStyle}
          >
            {getHeaderLabel(column)}
          </TableCell>
        ))}
        
        {/* Actions column */}
        {showActions && (
          <TableCell 
            align="right"
            sx={{ 
              width: '1%',
              whiteSpace: 'nowrap',
            }}
          >
            {defaultActionsLabel}
          </TableCell>
        )}
      </TableRow>
    </TableHead>
  );
}