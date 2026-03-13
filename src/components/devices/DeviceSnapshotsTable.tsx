import React, { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { Paper, Table, TableContainer } from '@mui/material';
import { DataTableToolbar, DataTableHead, DataTableBody } from '../../components/common/DataTable';
import type { DeviceSnapshot } from './map/utils';
import { deviceTelemetryColumns, useTableColumnLabels } from '../common/DataTable/columnConfigs';
import { createTelemetryCellRenderer } from '../common/DataTable/cellRenderers';
import { DataTablePagination } from '../common/DataTable/DataTablePagination';
import type { ColumnDefinition } from '../common/DataTable/types';
import { openLinkInNewTab } from '../../utils/mouseEvent';
import { createMapNavigationParamString, type MapNavigation } from './map/useMapNavigation';
import { parseFloatMetric } from '../../utils/parseFloatMetric';

interface DeviceSnapshotsTableProps {
  data: DeviceSnapshot[];
  isLoading?: boolean;
  mapNavigationRef?: React.RefObject<MapNavigation | null>;
}

export const DeviceSnapshotsTable: React.FC<DeviceSnapshotsTableProps> = ({
  data,
  isLoading = false,
  mapNavigationRef,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id: dashboardId } = useParams<{ id: string }>();
  const { getDeviceSnapshotsColumnLabel } = useTableColumnLabels();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const filteredDevices = useMemo(
    () =>
      data?.filter((d) => {
        const term = searchTerm.toLowerCase();
        return (
          d.label?.toLowerCase().includes(term) ||
          d.name?.toLowerCase().includes(term) ||
          d.type?.toLowerCase().includes(term)
        );
      }) || [],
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

  const handleLocateDeviceClick = useCallback(
    (snapshot: DeviceSnapshot) => {
      const lat = parseFloatMetric(snapshot.lat);
      const lon = parseFloatMetric(snapshot.lon);
      const zoom = 18;

      if (lat == null || lon == null) {
        return;
      }

      const params = new URLSearchParams();
      params.set('lat', lat.toString());
      params.set('lng', lon.toString());
      params.set('zoom', zoom.toString());

      navigate(`/dashboards/${dashboardId}?${params.toString()}`);
    },
    [navigate, dashboardId],
  );

  const renderDeviceSnapshotCell = useMemo(
    () => createTelemetryCellRenderer(t, handleLocateDeviceClick),
    [t, handleLocateDeviceClick],
  );

  const renderCell = useCallback(
    (snapshot: DeviceSnapshot, column: ColumnDefinition<DeviceSnapshot>) => {
      return renderDeviceSnapshotCell(snapshot, column);
    },
    [renderDeviceSnapshotCell],
  );

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<Element>, snapshot: DeviceSnapshot) => {
      if (snapshot.type && snapshot.id) {
        if (openLinkInNewTab(_event)) {
          window.open(`/dashboards/${dashboardId}/devices/${snapshot.id}`);
        } else {
          _event.preventDefault();
          const paramString = mapNavigationRef?.current ? createMapNavigationParamString(mapNavigationRef.current) : '';
          navigate(`/dashboards/${dashboardId}/devices/${snapshot.id}${paramString}`);
        }
      }
    },
    [dashboardId, navigate, mapNavigationRef],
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
            renderCell={renderCell}
            showActions={false}
            isLoading={isLoading}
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
