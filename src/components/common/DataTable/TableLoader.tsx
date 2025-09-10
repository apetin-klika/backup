import React from 'react';
import { useTranslation } from 'react-i18next';
import { TableRow, TableCell, Box, CircularProgress, Typography } from '@mui/material';

export interface TableLoaderProps {
  /** Indicates if the table is currently loading data */
  isLoading: boolean;
  /** Number of columns the loader should span */
  colSpan: number;
  /** Indicates if there is any data to display (affects styling) */
  hasAnyDataToDisplay: boolean;
  /** Custom text to display when there is no data */
  noDataText?: string;
  /** Indicates if there was an error during loading */
  isLoadingError: boolean;
  /** Error message to display when loading fails */
  loadingErrorText?: string;
  /** Custom loading text (overrides default) */
  loadingText?: string;
  /** Size of the CircularProgress spinner */
  size?: number;
  /** Data to disiplay when not loading */
  children: React.ReactNode;
}

/**
 * Reusable table loading component that displays a spinner and optional text
 * in a table row that spans all columns.
 */
export const TableLoader: React.FC<TableLoaderProps> = ({
  isLoading,
  colSpan,
  hasAnyDataToDisplay,
  noDataText,
  isLoadingError,
  loadingErrorText,
  loadingText,
  size = 40,
  children,
}) => {
  const { t } = useTranslation();

  const loadingTextInt = loadingText || t('common.loading');
  const loadingErrorTextInt = loadingErrorText || t('common.loadError');
  const noDataTextInt = noDataText || t('common.noData');

  const loaderContent = (
    <TableRow>
      <TableCell colSpan={colSpan} align="center" sx={{ py: 4 }}>
        <Box display="flex" flexDirection="column" alignItems="center" gap={2}>
          <CircularProgress size={size} />
          <Typography variant="body2" color="text.secondary">
            {loadingTextInt}
          </Typography>
        </Box>
      </TableCell>
    </TableRow>
  );

  const errorContent = (
    <TableRow>
      <TableCell colSpan={colSpan} align="center">
        <Typography color="error">{loadingErrorTextInt}</Typography>
      </TableCell>
    </TableRow>
  );

  const emptyDataContent = (
    <TableRow>
      <TableCell colSpan={colSpan} align="center" sx={{ py: 4 }}>
        <Typography color="text.secondary">{noDataTextInt}</Typography>
      </TableCell>
    </TableRow>
  );

  return isLoading ? (
    loaderContent
  ) : isLoadingError ? (
    errorContent
  ) : hasAnyDataToDisplay ? (
    <>{children}</>
  ) : (
    emptyDataContent
  );
};
