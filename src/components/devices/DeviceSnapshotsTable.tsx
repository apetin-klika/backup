import React, { useState, useMemo } from 'react';
import { Paper, TableContainer, TablePagination } from '@mui/material';
import { DataTableToolbar, DataTableHead, DataTableBody } from '../../components/common/DataTable';
import type { DeviceSnapshot } from './map/utils';
import { deviceTelemetryColumns } from '../common/DataTable/columnConfigs';
import { createTelemetryCellRenderer } from '../common/DataTable/cellRenderers';

interface DeviceSnapshotsTableProps {
  data: DeviceSnapshot[];
}

export const DeviceSnapshotsTable: React.FC<DeviceSnapshotsTableProps> = ({ data }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const filteredDevices = useMemo(
    () => data.filter((d) => d.name?.toLowerCase().includes(searchTerm.toLowerCase())),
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

  const renderDeviceSnapshotCell = useMemo(() => createTelemetryCellRenderer(), []);

  return (
    <Paper>
      <DataTableToolbar
        searchPlaceholder="Search by device name"
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        showAddButton={false}
      />
      <TableContainer>
        <table style={{ width: '100%' }}>
          <DataTableHead
            columns={deviceTelemetryColumns}
            rowCount={paginatedDevices.length}
            showCheckbox={false}
            showActions={false}
            getColumnLabel={(col) => col}
          />
          <DataTableBody
            data={paginatedDevices}
            columns={deviceTelemetryColumns}
            showCheckbox={false}
            getItemId={(device) => device.id}
            renderCell={renderDeviceSnapshotCell}
            showActions={false}
            isLoading={false}
            isError={false}
            noDataText="No devices found"
          />
        </table>
      </TableContainer>
      <TablePagination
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
