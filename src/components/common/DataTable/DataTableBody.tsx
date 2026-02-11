import React from 'react';
import { TableBody, TableRow, TableCell, Checkbox, IconButton } from '@mui/material';
import { MoreVert as MoreVertIcon } from '@mui/icons-material';
import { TableLoader } from './TableLoader';
import type { ColumnDefinition } from './types';

export interface DataTableBodyProps<T = unknown> {
  /** Array of data items to display */
  data: T[];
  /** Column definitions for rendering */
  columns: ColumnDefinition<T>[];
  /** Whether to show checkboxes for selection */
  showCheckbox: boolean;
  /** Array of selected item IDs */
  selected?: readonly string[];
  /** Callback when a row is clicked for selection */
  onRowClick?: (event: React.MouseEvent<Element>, item: T) => void;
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
  rowHover?: boolean;
}

/**
 * Generic data table body component that handles:
 * - Loading, error, and empty states via TableLoader
 * - Row rendering with selection checkboxes
 * - Action menu integration
 * - Cell rendering via render function
 */
export function DataTableBody<T = unknown>({
  data,
  columns,
  showCheckbox,
  selected = [],
  onRowClick,
  onCheckboxClick,
  onRowMenuClick,
  getItemId,
  renderCell,
  showActions = true,
  isLoading,
  isError,
  loadingText,
  errorText,
  noDataText,
  totalColumns,
  rowHover = true,
}: DataTableBodyProps<T>) {
  // Disable actions menu when multiple items are selected (bulk operations should be used instead)
  const areActionsDisabled = selected.length >= 1;

  // Calculate total columns for loader span
  const colSpan = totalColumns || columns.length + (showCheckbox ? 1 : 0) + (showActions ? 1 : 0);

  // Check if an item is selected
  const isSelected = (id: string): boolean => selected.indexOf(id) !== -1;

  return (
    <TableBody>
      <TableLoader
        isLoading={isLoading}
        isLoadingError={isError}
        hasAnyDataToDisplay={data.length > 0}
        colSpan={colSpan}
        loadingText={loadingText}
        loadingErrorText={errorText}
        noDataText={noDataText}
      >
        {data.map((item, index) => {
          const itemId = getItemId(item);
          const isItemSelected = isSelected(itemId);
          const labelId = `enhanced-table-checkbox-${index}`;

          return (
            <TableRow
              hover={rowHover}
              role="checkbox"
              aria-checked={isItemSelected}
              tabIndex={-1}
              key={itemId}
              selected={isItemSelected}
              sx={{ cursor: onRowClick ? 'pointer' : 'default' }}
              onClick={onRowClick ? (event) => onRowClick(event, item) : undefined}
              // handle middle click for opening in new tab if onRowClick is provided
              onAuxClick={onRowClick ? (event) => onRowClick(event, item) : undefined}
            >
              {/* Selection checkbox */}
              {showCheckbox && (
                <TableCell padding="checkbox" onClick={(event) => event.stopPropagation()}>
                  <Checkbox
                    color="primary"
                    checked={isItemSelected}
                    inputProps={{
                      'aria-labelledby': labelId,
                    }}
                    onClick={
                      onCheckboxClick
                        ? (event) => {
                            event.stopPropagation();
                            onCheckboxClick(event, itemId);
                          }
                        : undefined
                    }
                  />
                </TableCell>
              )}

              {/* Data columns */}
              {columns.map((column) => (
                <TableCell
                  key={String(column.id)}
                  component={column.id === columns[0]?.id ? 'th' : 'td'}
                  id={column.id === columns[0]?.id ? labelId : undefined}
                  scope={column.id === columns[0]?.id ? 'row' : undefined}
                  align={column.align || (column.numeric ? 'right' : 'left')}
                  padding={column.disablePadding ? 'none' : 'normal'}
                  style={column.cellStyle}
                >
                  {renderCell(item, column)}
                </TableCell>
              ))}

              {/* Actions column */}
              {showActions && onRowMenuClick && (
                <TableCell
                  align="right"
                  onClick={(event) => event.stopPropagation()}
                  sx={{
                    width: '1%',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <IconButton
                    size="small"
                    disabled={areActionsDisabled}
                    onClick={(event) => {
                      event.stopPropagation();
                      onRowMenuClick(event, itemId);
                    }}
                  >
                    <MoreVertIcon />
                  </IconButton>
                </TableCell>
              )}
            </TableRow>
          );
        })}
      </TableLoader>
    </TableBody>
  );
}
