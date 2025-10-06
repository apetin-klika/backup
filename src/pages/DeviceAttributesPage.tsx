import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  TableContainer,
  Table,
  Chip,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { useGetAttributesForDeviceQuery, useGetDeviceByIdQuery } from '../store/api';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';
import { DataTableToolbar } from '../components/common/DataTable/DataTableToolbar';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { useBreakpoints } from '../hooks/useBreakpoints';
import {
  DataTableHead,
  DataTableBody,
  useTableColumnLabels,
  deviceAttributesColumns,
  createDeviceAttributesCellRenderer,
  type AttributeTableRow,
} from '../components/common/DataTable';
import type { AttributeScope, DeviceAttribute } from '../types/telemetry';

// Transform DeviceAttribute to a more table-friendly format
interface AttributeTableRowImpl extends AttributeTableRow {
  key: string;
  value: string | number | boolean | object | null;
  timestamp: number;
  formattedTimestamp: string;
}

export const DeviceAttributesPage: React.FC = () => {
  const { t } = useTranslation();
  const { deviceId } = useParams<{ deviceId: string }>();
  const breadcrumbContext = useBreadcrumb();
  const { isMobile } = useBreakpoints();
  
  // Fetch device information for breadcrumb
  const { data: device } = useGetDeviceByIdQuery(deviceId!, {
    skip: !deviceId,
  });

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('deviceAttributesPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [scopeFilter, setScopeFilter] = useState<AttributeScope | ''>('');

  // Set up breadcrumb for device
  useEffect(() => {
    if (device && deviceId && breadcrumbContext) {
      breadcrumbContext.setEntity({
        id: deviceId,
        name: device.name,
        type: 'device',
      });
    }

    return () => {
      if (deviceId && breadcrumbContext) {
        breadcrumbContext.removeEntity(deviceId);
      }
    };
  }, [device?.name, deviceId]);

  const {
    data: attributesData,
    error: attributesError,
    isLoading: attributesLoading,
  } = useGetAttributesForDeviceQuery({
    deviceId: deviceId!,
    scope: scopeFilter || undefined,
  }, {
    skip: !deviceId, // Skip query if deviceId is not available
    refetchOnMountOrArgChange: true,
  });

  // Transform attributes data to table rows format
  const attributeTableRows = useMemo(() => {
    if (!attributesData) return [];
    
    return attributesData.map((item: DeviceAttribute): AttributeTableRowImpl => ({
      key: item.key,
      // Preserve the original value type - let the cell renderer handle formatting
      value: item.value,
      timestamp: item.lastUpdateTs,
      formattedTimestamp: new Date(item.lastUpdateTs).toLocaleString(),
    }));
  }, [attributesData]);

  // Filter attributes data based on search term (search by key)
  const filteredAttributeRows = useMemo(() => {
    if (!searchTerm.trim()) return attributeTableRows;
    
    return attributeTableRows.filter((row: AttributeTableRowImpl) =>
      row.key.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [attributeTableRows, searchTerm]);

  // Client-side pagination since API doesn't provide paginated attributes
  const paginatedAttributeRows = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredAttributeRows.slice(start, start + rowsPerPage);
  }, [filteredAttributeRows, page, rowsPerPage]);

  const totalElements = filteredAttributeRows.length;

  // #region Event handlers

  const handleChangePage = useCallback((_event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    // Save to localStorage
    localStorage.setItem('deviceAttributesPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  const handleSearchChange = useCallback((searchValue: string) => {
    setSearchTerm(searchValue);
    setPage(0); // Reset to first page when searching
  }, []);

  const handleScopeChange = useCallback((value: string) => {
    setScopeFilter(value as AttributeScope | '');
    setPage(0); // Reset to first page when changing scope
  }, []);

  // #endregion Event handlers

  const formatTimestamp = useCallback(
    (timestamp: number) => {
      try {
        return new Date(timestamp).toLocaleString();
      } catch (error) {
        return t('common.unknown');
      }
    },
    [t],
  );

  const showCheckbox = false; // Attributes are read-only, no selection needed

  const { getDeviceAttributesColumnLabel } = useTableColumnLabels();
  const renderAttributeCell = createDeviceAttributesCellRenderer(formatTimestamp, t);

  // If deviceId is not available, show error
  if (!deviceId) {
    return (
      <ErrorBoundary>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500, color: 'error.main' }}>
            {t('pages.deviceAttributes.invalidDevice')}
          </Typography>
        </Box>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <Box>
        <Box sx={{ 
          display: 'flex', 
          flexDirection: isMobile ? 'column' : 'row',
          justifyContent: 'space-between', 
          alignItems: isMobile ? 'flex-start' : 'center', 
          mb: 2,
          gap: isMobile ? 2 : 0,
        }}>
          <Box>
            <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
              {t('pages.deviceAttributes.title')}
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              {t('pages.deviceAttributes.subtitle')}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Chip
              label={`${totalElements} ${t('pages.deviceAttributes.attributeKeys')}`}
              size="small"
              color="primary"
              variant="outlined"
            />
          </Box>
        </Box>

        <Paper sx={{ width: '100%', mb: 2 }}>
          <DataTableToolbar
            searchPlaceholder={t('pages.deviceAttributes.searchPlaceholder')}
            searchTerm={searchTerm}
            onSearchChange={handleSearchChange}
            showAddButton={false}
            showSearch={true}
            filters={[
              {
                id: 'scope',
                label: t('pages.deviceAttributes.scope'),
                placeholder: t('pages.deviceAttributes.allScopes'),
                value: scopeFilter,
                options: [
                  { id: '', title: t('pages.deviceAttributes.allScopes') },
                  { id: 'CLIENT_SCOPE', title: t('pages.deviceAttributes.clientScope') },
                  { id: 'SERVER_SCOPE', title: t('pages.deviceAttributes.serverScope') },
                  { id: 'SHARED_SCOPE', title: t('pages.deviceAttributes.sharedScope') },
                ],
                onChange: handleScopeChange,
              },
            ]}
          />
          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead
                columns={deviceAttributesColumns}
                showCheckbox={showCheckbox}
                numSelected={0}
                rowCount={paginatedAttributeRows.length}
                showActions={false}
                getColumnLabel={getDeviceAttributesColumnLabel}
              />
              <DataTableBody
                data={paginatedAttributeRows}
                columns={deviceAttributesColumns}
                showCheckbox={showCheckbox}
                selected={[]}
                getItemId={(item) => item.key}
                renderCell={renderAttributeCell}
                showActions={false}
                isLoading={attributesLoading}
                isError={!!attributesError}
                loadingText={t('common.loading')}
                errorText={t('pages.deviceAttributes.loadError')}
                noDataText={t('pages.deviceAttributes.noAttributesFound')}
                totalColumns={deviceAttributesColumns.length + (showCheckbox ? 1 : 0)}
              />
            </Table>
          </TableContainer>
          <DataTablePagination
            rowsPerPageOptions={[5, 10, 25, 50, 100]}
            component="div"
            count={totalElements}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>
      </Box>
    </ErrorBoundary>
  );
};
