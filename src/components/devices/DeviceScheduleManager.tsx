import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DeviceSnapshot, DeviceWithSchedule } from './map/utils';
import { useGetDevicesQuery, useUpdateDeviceMutation } from '../../store/api/devicesApi';
import { Paper, TableContainer, Table, Zoom, Fab, CircularProgress } from '@mui/material';
import { t } from 'i18next';
import {
  DataTableToolbar,
  DataTableHead,
  deviceImageScheduleColumns,
  DataTableBody,
  useTableColumnLabels,
} from '../common/DataTable';
import { DataTablePagination } from '../common/DataTable/DataTablePagination';
import { createImageScheduleCellRenderer } from '../common/DataTable/cellRenderers';
import type { DeviceImageSchedule } from '../../types/device';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

interface DeviceScheduleManagerProps {
  snapshots: DeviceSnapshot[];
  telemetryDataLoading?: boolean;
  deviceProfileId?: string;
  customerIds?: string[];
}

const DeviceScheduleManager = ({
  snapshots,
  telemetryDataLoading = false,
  deviceProfileId,
  customerIds,
}: DeviceScheduleManagerProps) => {
  const [devices, setDevices] = useState<DeviceWithSchedule[]>([]);
  const [saveInProgress, setSaveInProgress] = useState(false);

  const toolbarRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const [fabPosition, setFabPosition] = useState({ left: 0, width: 0 });
  const [toolbarInView, setToolbarInView] = useState(true);
  // Pagination and search state
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

  // Debounce search term to avoid too many API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    const observer = new window.IntersectionObserver(([entry]) => setToolbarInView(entry.isIntersecting), {
      threshold: 0.1,
    });
    if (toolbarRef.current) observer.observe(toolbarRef.current);
    return () => {
      if (toolbarRef.current) observer.unobserve(toolbarRef.current);
    };
  }, []);

  useEffect(() => {
    function updateFabPosition() {
      if (tableContainerRef.current) {
        const rect = tableContainerRef.current.getBoundingClientRect();
        setFabPosition({ left: rect.left, width: rect.width });
      }
    }
    updateFabPosition();
    window.addEventListener('resize', updateFabPosition);
    window.addEventListener('scroll', updateFabPosition, true);
    return () => {
      window.removeEventListener('resize', updateFabPosition);
      window.removeEventListener('scroll', updateFabPosition, true);
    };
  }, []);

  const { getDeviceImageScheduleColumnLabel } = useTableColumnLabels();

  const {
    data: devicesData,
    error: devicesError,
    isLoading: devicesLoading,
  } = useGetDevicesQuery({
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    type: 'AWARE',
    deviceProfileId,
    customerIds,
    textSearch: debouncedSearchTerm || undefined,
  });

  const totalElements = devicesData?.totalElements || 0;

  const isLoading = devicesLoading || telemetryDataLoading;

  const [updateDevice] = useUpdateDeviceMutation();

  useEffect(() => {
    setPage(0);
  }, [debouncedSearchTerm]);

  useEffect(() => {
    if (devicesData?.devices && snapshots.length > 0) {
      setDevices(
        devicesData.devices.map((d) => {
          const snapshot = snapshots.find((s) => s.id === d.id);
          return {
            ...d,
            imei: snapshot?.IMEI,
            nodeId: snapshot?.NI,
            scheduleEnabled: d.imageSchedule?.enabled || false,
            imgHoldEnable: snapshot?.imgHoldEnable,
            imgHoldStart: snapshot?.imgHoldStart,
            imgHoldEnd: snapshot?.imgHoldEnd,
            schedule: d.imageSchedule?.schedule || {},
          };
        }) || [],
      );
    }
  }, [devicesData?.devices, snapshots]);

  const handleChangePage = (_: unknown, newPage: number) => setPage(newPage);
  const handleChangeRowsPerPage = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  };

  const updateDeviceInput = useCallback((deviceId: string, field: string, value: Record<string, string[]>) => {
    const scheduleEnabled = Object.keys(value).some((day) => value[day] && value[day].length > 0);
    setDevices((prevDevices) =>
      prevDevices.map((device) =>
        device.id === deviceId
          ? {
              ...device,
              [field]: value,
              scheduleEnabled,
            }
          : device,
      ),
    );
  }, []);

  const toggleDeviceEnabled = useCallback((deviceId: string) => {
    setDevices((prevDevices) =>
      prevDevices.map((device) =>
        device.id === deviceId ? { ...device, scheduleEnabled: !device.scheduleEnabled } : device,
      ),
    );
  }, []);

  const saveSchedule = useCallback(
    async (device: DeviceWithSchedule) => {
      try {
        const scheduleData = { enabled: device.scheduleEnabled, schedule: device.schedule } as DeviceImageSchedule;

        return updateDevice({ id: device.id, name: device.name, imageSchedule: scheduleData });
      } catch (err) {
        console.error('Error saving schedule:', err);
        return false;
      }
    },
    [updateDevice],
  );

  const handleSaveAll = useCallback(async () => {
    setSaveInProgress(true);
    try {
      await Promise.all(devices.map((device) => saveSchedule(device)));
    } catch (err) {
      console.error('Error saving schedules:', err);
    } finally {
      setSaveInProgress(false);
    }
  }, [devices, saveSchedule]);

  const renderDeviceImageScheduleCell = useMemo(
    () => createImageScheduleCellRenderer(toggleDeviceEnabled, updateDeviceInput),
    [toggleDeviceEnabled, updateDeviceInput],
  );

  const saveAllDisabled = devices.length === 0 || saveInProgress;

  return (
    <Paper>
      <LocalizationProvider
        dateAdapter={AdapterDayjs}
        localeText={{ okButtonLabel: t('common.save'), cancelButtonLabel: t('common.cancel') }}
      >
        <DataTableToolbar
          ref={toolbarRef}
          searchPlaceholder={t('pages.devices.searchDevices')}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          showAddButton={false}
          searchBarSx={{ width: '50%' }}
          actions={[
            {
              id: 'save-all',
              label: t('pages.dashboards.saveImageSchedule'),
              onClick: handleSaveAll,
              icon: '',
              disabled: saveAllDisabled,
              loading: saveInProgress,
              variant: 'contained',
            },
          ]}
        />
        <TableContainer ref={tableContainerRef}>
          <Table style={{ width: '100%' }} size="small">
            <DataTableHead<DeviceWithSchedule>
              columns={deviceImageScheduleColumns}
              rowCount={devices.length}
              showCheckbox={false}
              showActions={false}
              getColumnLabel={getDeviceImageScheduleColumnLabel}
            />
            <DataTableBody<DeviceWithSchedule>
              data={devices}
              columns={deviceImageScheduleColumns}
              showCheckbox={false}
              getItemId={(device) => device.id}
              renderCell={renderDeviceImageScheduleCell}
              showActions={false}
              isLoading={isLoading}
              isError={!!devicesError}
              noDataText={t('pages.devices.noDevicesFound')}
              rowHover={false}
            />
          </Table>
        </TableContainer>
        <DataTablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={totalElements}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />
        <Zoom in={!toolbarInView}>
          <Fab
            color="primary"
            variant="extended"
            size="medium"
            aria-label="save"
            onClick={handleSaveAll}
            disabled={saveAllDisabled}
            sx={{
              position: 'fixed',
              top: 80,
              left: fabPosition.left + fabPosition.width / 2,
              transform: 'translateX(-50%) !important',
              zIndex: 1300,
            }}
          >
            {saveInProgress ? <CircularProgress size={24} /> : t('pages.dashboards.saveImageSchedule')}
          </Fab>
        </Zoom>
      </LocalizationProvider>
    </Paper>
  );
};

export default DeviceScheduleManager;
