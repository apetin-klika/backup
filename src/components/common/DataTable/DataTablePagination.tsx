import { TablePagination, type TablePaginationProps } from '@mui/material';
import { useTranslation } from 'react-i18next';

export const DataTablePagination: React.FC<TablePaginationProps> = (props) => {
  const { t } = useTranslation();

  return (
    <TablePagination
      {...props}
      labelRowsPerPage={t('pagination.rowsPerPage')}
      labelDisplayedRows={({ from, to, count }) =>
        t('pagination.displayedRows', { from, to, count: count !== -1 ? count : to })
      }
    />
  );
};
