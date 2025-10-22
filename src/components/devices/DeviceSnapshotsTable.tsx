import React, { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { Paper, Table, TableContainer } from '@mui/material';
import { DataTableToolbar, DataTableHead, DataTableBody } from '../../components/common/DataTable';
import type { DeviceSnapshot } from './map/utils';
import { deviceTelemetryColumns, useTableColumnLabels } from '../common/DataTable/columnConfigs';
import { createTelemetryCellRenderer } from '../common/DataTable/cellRenderers';
import { DataTablePagination } from '../common/DataTable/DataTablePagination';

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
      <TableContainer sx={{ maxHeight: 500 }}>
        <Table style={{ width: '100%' }}>
          <DataTableHead<DeviceSnapshot>
            columns={deviceTelemetryColumns}
            rowCount={paginatedDevices.length}
            showCheckbox={false}
            showActions={false}
            getColumnLabel={getDeviceSnapshotsColumnLabel}
          />
          <DataTableBody<DeviceSnapshot>
            data={paginatedDevices}
            columns={deviceTelemetryColumns}
            showCheckbox={false}
            getItemId={(device) => device.id}
            renderCell={renderDeviceSnapshotCell}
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
