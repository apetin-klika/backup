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
import { useGetLatestTelemetryForDeviceQuery, useGetDeviceByIdQuery } from '../store/api';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';
import { DataTableToolbar } from '../components/common/DataTable/DataTableToolbar';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { useBreakpoints } from '../hooks/useBreakpoints';
import {
  DataTableHead,
  DataTableBody,
  useTableColumnLabels,
  deviceLatestTelemetryColumns,
  createDeviceLatestTelemetryCellRenderer,
} from '../components/common/DataTable';
import type { DeviceTimeseries } from '../types/telemetry';

// Transform DeviceTimeseries to a more table-friendly format
interface TelemetryTableRow {
  key: string;
  value: string | null;
  timestamp: number;
  formattedTimestamp: string;
}

export const DeviceTelemetryPage: React.FC = () => {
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
    const saved = localStorage.getItem('deviceTelemetryPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [searchTerm, setSearchTerm] = useState('');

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
    data: telemetryData,
    error: telemetryError,
    isLoading: telemetryLoading,
  } = useGetLatestTelemetryForDeviceQuery({
    deviceId: deviceId!,
  }, {
    skip: !deviceId, // Skip query if deviceId is not available
    refetchOnMountOrArgChange: true,
  });

  // Transform telemetry data to table rows format
  const telemetryTableRows = useMemo(() => {
    if (!telemetryData) return [];
    
    return telemetryData.map((item: DeviceTimeseries): TelemetryTableRow => ({
      key: item.key,
      value: item.value,
      timestamp: item.ts,
      formattedTimestamp: new Date(item.ts).toLocaleString(),
    }));
  }, [telemetryData]);

  // Filter telemetry data based on search term (search by key)
  const filteredTelemetryRows = useMemo(() => {
    if (!searchTerm.trim()) return telemetryTableRows;
    
    return telemetryTableRows.filter((row) =>
      row.key.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [telemetryTableRows, searchTerm]);

  // Client-side pagination since API doesn't provide paginated telemetry
  const paginatedTelemetryRows = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredTelemetryRows.slice(start, start + rowsPerPage);
  }, [filteredTelemetryRows, page, rowsPerPage]);

  const totalElements = filteredTelemetryRows.length;

  // #region Event handlers

  const handleChangePage = useCallback((_event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    // Save to localStorage
    localStorage.setItem('deviceTelemetryPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  const handleSearchChange = useCallback((searchValue: string) => {
    setSearchTerm(searchValue);
    setPage(0); // Reset to first page when searching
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

  const showCheckbox = false; // Telemetry is read-only, no selection needed

  const { getDeviceLatestTelemetryColumnLabel } = useTableColumnLabels();
  const renderTelemetryCell = createDeviceLatestTelemetryCellRenderer(formatTimestamp, t);

  // If deviceId is not available, show error
  if (!deviceId) {
    return (
      <ErrorBoundary>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500, color: 'error.main' }}>
            {t('pages.deviceTelemetry.invalidDevice')}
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
              {t('pages.deviceTelemetry.title')}
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              {t('pages.deviceTelemetry.subtitle')}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Chip
              label={`${totalElements} ${t('pages.deviceTelemetry.telemetryKeys')}`}
              size="small"
              color="primary"
              variant="outlined"
            />
          </Box>
        </Box>

        <Paper sx={{ width: '100%', mb: 2 }}>
          <DataTableToolbar
            searchPlaceholder={t('pages.deviceTelemetry.searchPlaceholder')}
            searchTerm={searchTerm}
            onSearchChange={handleSearchChange}
            showAddButton={false}
            showSearch={true}
          />
          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead
                columns={deviceLatestTelemetryColumns}
                showCheckbox={showCheckbox}
                numSelected={0}
                rowCount={paginatedTelemetryRows.length}
                showActions={false}
                getColumnLabel={getDeviceLatestTelemetryColumnLabel}
              />
              <DataTableBody
                data={paginatedTelemetryRows}
                columns={deviceLatestTelemetryColumns}
                showCheckbox={showCheckbox}
                selected={[]}
                getItemId={(item) => item.key}
                renderCell={renderTelemetryCell}
                showActions={false}
                isLoading={telemetryLoading}
                isError={!!telemetryError}
                loadingText={t('common.loading')}
                errorText={t('pages.deviceTelemetry.loadError')}
                noDataText={t('pages.deviceTelemetry.noTelemetryFound')}
                totalColumns={deviceLatestTelemetryColumns.length + (showCheckbox ? 1 : 0)}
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