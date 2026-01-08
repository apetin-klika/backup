import React, { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { Box, IconButton, Paper, Table, TableContainer, Tooltip } from '@mui/material';
import { Lightbulb as LightbulbIcon, VolumeUp as VolumeUpIcon } from '@mui/icons-material';
import { DataTableToolbar, DataTableHead, DataTableBody } from '../../components/common/DataTable';
import type { DeviceSnapshot } from './map/utils';
import { deviceTelemetryColumns, useTableColumnLabels } from '../common/DataTable/columnConfigs';
import { createTelemetryCellRenderer } from '../common/DataTable/cellRenderers';
import { DataTablePagination } from '../common/DataTable/DataTablePagination';
import type { ColumnDefinition } from '../common/DataTable/types';

interface DeviceSnapshotsTableProps {
  data: DeviceSnapshot[];
}

export const DeviceSnapshotsTable: React.FC<DeviceSnapshotsTableProps> = ({ data }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id: dashboardId } = useParams<{ id: string }>();
  const { getDeviceSnapshotsColumnLabel } = useTableColumnLabels();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const columns = useMemo<ColumnDefinition<DeviceSnapshot>[]>(
    () => [
      ...deviceTelemetryColumns,
      {
        id: 'dashboards',
        numeric: false,
        disablePadding: false,
        align: 'right',
        cellStyle: { width: '1%', whiteSpace: 'nowrap' },
      },
    ],
    [],
  );

  const filteredDevices = useMemo(
    () =>
      data.filter(
        (d) =>
          d.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (d.timestamp as string | undefined)?.toLowerCase().includes(searchTerm.toLowerCase()),
      ),
    [data, searchTerm],
  );

  const paginatedDevices = useMemo(
    () => filteredDevices.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filteredDevices, page, rowsPerPage],
  );

  const handleChangePage = (_: unknown, newPage: number) => setPage(newPage);
  const handleChangeRowsPerPage = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  };

  const renderDeviceSnapshotCell = useMemo(() => createTelemetryCellRenderer(t), [t]);

  const renderCell = useCallback(
    (snapshot: DeviceSnapshot, column: ColumnDefinition<DeviceSnapshot>) => {
      if (column.id !== 'dashboards') return renderDeviceSnapshotCell(snapshot, column);

      const disabled = !snapshot.id || !dashboardId;

      return (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
          <Tooltip title={t('pages.devices.siren.goToSirenDashboard')}>
            <span>
              <IconButton
                size="small"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!snapshot.id || !dashboardId) return;
                  navigate(`/dashboards/${dashboardId}/devices/${snapshot.id}/siren`);
                }}
              >
                <VolumeUpIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={t('pages.devices.crossingLights.goToLightsDashboard')}>
            <span>
              <IconButton
                size="small"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!snapshot.id || !dashboardId) return;
                  navigate(`/dashboards/${dashboardId}/devices/${snapshot.id}/crossing-lights`);
                }}
              >
                <LightbulbIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      );
    },
    [dashboardId, navigate, renderDeviceSnapshotCell],
  );

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<unknown>, snapshot: DeviceSnapshot) => {
      if (snapshot.id) {
        navigate(`/dashboards/${dashboardId}/devices/${snapshot.id}`);
      }
    },
    [dashboardId, navigate],
  );

  return (
    <Paper>
      <DataTableToolbar
        searchPlaceholder={t('pages.devices.searchDevices')}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        showAddButton={false}
        searchBarSx={{ width: '100%' }}
      />
      <TableContainer>
        <Table style={{ width: '100%' }} size="medium">
          <DataTableHead<DeviceSnapshot>
            columns={columns}
            rowCount={paginatedDevices.length}
            showCheckbox={false}
            showActions={false}
            getColumnLabel={getDeviceSnapshotsColumnLabel}
          />
          <DataTableBody<DeviceSnapshot>
            data={paginatedDevices}
            columns={columns}
            showCheckbox={false}
            getItemId={(device) => device.id}
            renderCell={renderCell}
            showActions={false}
            isLoading={false}
            isError={false}
            noDataText={t('pages.devices.noDevicesFound')}
            onRowClick={handleRowClick}
          />
        </Table>
      </TableContainer>
      <DataTablePagination
        rowsPerPageOptions={[5, 10, 25]}
        component="div"
        count={filteredDevices.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
      />
    </Paper>
  );
};

export default DeviceSnapshotsTable;
