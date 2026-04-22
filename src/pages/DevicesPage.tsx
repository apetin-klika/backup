import React, { useCallback, useState, useEffect, useMemo } from 'react';
import { Typography, Box, Paper, Table, TableContainer, Menu, MenuItem } from '@mui/material';
import {
  Visibility as ViewIcon,
  Dashboard as DashboardIcon,
  PersonAdd as AssignIcon,
  PersonRemove as UnassignIcon,
  Delete as DeleteIcon,
  Terminal as TerminalIcon,
  Notifications as NotificationsIcon,
  Analytics as AnalyticsIcon,
  Settings as SettingsIcon,
  Edit as EditIcon,
  Contacts as ContactsIcon,
  Public as PublicIcon,
  Lock as PrivateIcon,
  Link as LinkIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { DeviceDetailsModal } from '../components/devices/DeviceDetailsModal';
import { AddDeviceModal } from '../components/devices/AddDeviceModal';
import { AssignCustomerModal } from '../components/devices/AssignCustomerModal';
import { EditDeviceLabelModal } from '../components/devices/EditDeviceLabelModal';
import { ExportDevicesModal } from '../components/devices/ExportDevicesModal';
import { BulkCustomerAssignmentModal } from '../components/devices/BulkCustomerAssignmentModal';
import { BulkAssignCustomerModal } from '../components/devices/BulkAssignCustomerModal';
import { BulkUnassignCustomerModal } from '../components/devices/BulkUnassignCustomerModal';
import { ManageTriggersModal } from '../components/devices/ManageTriggersModal';
import { DashboardsListPreviewModal } from '../components/dashboards/DashboardsListPreviewModal';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  deviceColumns,
  useTableColumnLabels,
  createDeviceCellRenderer,
  type FilterDefinition,
} from '../components/common/DataTable';
import { useNotification } from '../hooks/useNotification';
import { useAppSelector } from '../store';
import {
  useDevicesWithCustomers,
  useDeleteDeviceMutation,
  useUpdateDeviceMutation,
  useUnassignDeviceFromCustomerMutation,
  useBatchUpdateDevicesMutation,
  useLazyGetCustomersForDropdownQuery,
  useLazyGetDeviceProfilesForDropdownQuery,
  useGetDeviceDashboardsQuery,
} from '../store/api';
import type { Device } from '../types/device';
import { canManageRelations } from '../types/device';
import { useRoleUtils } from '../hooks/useRole';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';

export const DevicesPage: React.FC = () => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { getDeviceColumnLabel } = useTableColumnLabels();
  const customers = useAppSelector((state) => state.customers.customers);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // Get role information early to prevent queries before role is determined
  const { isTenantAdmin, isCustomerUser, isCustomerManager, canManageCustomers, role, isAuthenticated } = useRoleUtils();

  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('devicesPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [customerFilter, setCustomerFilter] = useState(() => {
    // Initialize from URL parameters
    return searchParams.get('customerId') || '';
  });
  const [debouncedCustomerFilter, setDebouncedCustomerFilter] = useState(customerFilter);
  const [sortBy, setSortBy] = useState<'name' | 'createdTime'>(() => {
    const saved = localStorage.getItem('devicesPage-sortBy');
    return (saved === 'name' || saved === 'createdTime') ? saved : 'name';
  });
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>(() => {
    const saved = localStorage.getItem('devicesPage-sortOrder');
    return (saved === 'asc' || saved === 'desc') ? saved : 'asc';
  });
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deviceToDelete, setDeviceToDelete] = useState<Device | null>(null);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
  const [assignCustomerModalOpen, setAssignCustomerModalOpen] = useState(false);
  const [unassignConfirmOpen, setUnassignConfirmOpen] = useState(false);
  const [deviceToAssign, setDeviceToAssign] = useState<Device | null>(null);
  const [deviceToUnassign, setDeviceToUnassign] = useState<Device | null>(null);
  const [editLabelModalOpen, setEditLabelModalOpen] = useState(false);
  const [deviceToEditLabel, setDeviceToEditLabel] = useState<Device | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [bulkCustomerAssignmentModalOpen, setBulkCustomerAssignmentModalOpen] = useState(false);
  const [bulkAssignCustomerModalOpen, setBulkAssignCustomerModalOpen] = useState(false);
  const [bulkUnassignCustomerModalOpen, setBulkUnassignCustomerModalOpen] = useState(false);
  const [makePublicConfirmOpen, setMakePublicConfirmOpen] = useState(false);
  const [makePrivateConfirmOpen, setMakePrivateConfirmOpen] = useState(false);
  const [bulkMakePublicConfirmOpen, setBulkMakePublicConfirmOpen] = useState(false);
  const [bulkMakePrivateConfirmOpen, setBulkMakePrivateConfirmOpen] = useState(false);
  const [deviceForPublicAction, setDeviceForPublicAction] = useState<Device | null>(null);
  const [manageTriggersModalOpen, setManageTriggersModalOpen] = useState(false);
  const [deviceForTriggers, setDeviceForTriggers] = useState<Device | null>(null);
  const [dashboardDialogOpen, setDashboardDialogOpen] = useState(false);
  const [deviceForDashboard, setDeviceForDashboard] = useState<Device | null>(null);

  // Debounce search term to avoid too many API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Debounce customer filter to avoid too many API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCustomerFilter(customerFilter);
    }, 300);

    return () => clearTimeout(timer);
  }, [customerFilter]);

  // Update URL parameters when customer filter changes
  useEffect(() => {
    const newSearchParams = new URLSearchParams(searchParams);
    if (customerFilter) {
      newSearchParams.set('customerId', customerFilter);
    } else {
      newSearchParams.delete('customerId');
    }
    setSearchParams(newSearchParams, { replace: true });
  }, [customerFilter, searchParams, setSearchParams]);

  // Reset page when filters or sorting changes to avoid confusion
  useEffect(() => {
    setPage(0);
  }, [debouncedSearchTerm, debouncedCustomerFilter, sortBy, sortOrder]);

  const {
    data: devicesData,
    error: devicesError,
    isLoading: devicesLoading,
    refetch: refetchDevices,
  } = useDevicesWithCustomers({
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    textSearch: debouncedSearchTerm || undefined,
    customerId: debouncedCustomerFilter
      ? debouncedCustomerFilter === 'unassigned'
        ? null
        : debouncedCustomerFilter
      : undefined,
    sortBy: sortBy === 'createdTime' ? 'createdAt' : sortBy, // Map frontend column ID to backend field
    sortOrder,
  });

  // Extract devices and pagination info from API response
  const devices = devicesData?.devices || [];
  const totalElements = devicesData?.totalElements || 0;

  const [deleteDeviceMutation] = useDeleteDeviceMutation();
  const [updateDeviceMutation] = useUpdateDeviceMutation();
  const [unassignDeviceFromCustomer] = useUnassignDeviceFromCustomerMutation();
  const [batchUpdateDevices] = useBatchUpdateDevicesMutation();

  // Fetch device dashboards when dashboard dialog is opened
  const {
    data: deviceDashboards,
    isFetching: deviceDashboardsLoading,
    isError: deviceDashboardsError,
  } = useGetDeviceDashboardsQuery(deviceForDashboard?.id ?? '', {
    skip: !dashboardDialogOpen || !deviceForDashboard?.id,
  });

  useEffect(() => {
    if (dashboardDialogOpen && !deviceDashboardsLoading && deviceDashboardsError) {
      showError(t('pages.devices.dashboardLoadError'));
    }
  }, [dashboardDialogOpen, deviceDashboardsLoading, deviceDashboardsError, showError, t]);

  // Helper functions to get related data
  const getDeviceProfileName = useCallback(
    (device: Device & { deviceProfile?: { id: string; name: string; description: string | null } }) => {
      if (!device.deviceProfileId) return t('common.unknownProfile');

      // Use hydrated device profile data if available
      if (device.deviceProfile) {
        return device.deviceProfile.name || t('common.untitledProfile');
      } else {
        return t('common.unknownProfile');
      }
    },
    [t],
  );

  // Updated getCustomerName to use hydrated customer data (prioritize title over name)
  const getCustomerTitle = useCallback(
    (device: Device & { customer?: { id: string; title: string; tenantId: string } }) => {
      if (!device.customerId) return null;

      // Use hydrated customer data if available
      if (device.customer) {
        return device.customer.title || t('common.untitledCustomer');
      }

      // Fallback to old method for backward compatibility (prioritize title over name)
      const customer = customers.find((customer) => customer.id === device.customerId);
      return customer ? customer.title || t('common.untitledCustomer') : t('common.untitledCustomer');
    },
    [customers, t],
  );

  // Pagination is now handled by the API, no need for client-side slicing
  const paginatedDevices = devices;

  // #region Event handlers
  const handleSelectAllClick = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.target.checked) {
        const newSelected = paginatedDevices.map((device) => device.id);
        setSelected(newSelected);
        return;
      }
      setSelected([]);
    },
    [paginatedDevices],
  );

  const handleClick = useCallback(
    (_event: React.MouseEvent<unknown>, id: string) => {
      const selectedIndex = selected.indexOf(id);
      let newSelected: readonly string[] = [];

      if (selectedIndex === -1) {
        newSelected = newSelected.concat(selected, id);
      } else if (selectedIndex === 0) {
        newSelected = newSelected.concat(selected.slice(1));
      } else if (selectedIndex === selected.length - 1) {
        newSelected = newSelected.concat(selected.slice(0, -1));
      } else if (selectedIndex > 0) {
        newSelected = newSelected.concat(selected.slice(0, selectedIndex), selected.slice(selectedIndex + 1));
      }
      setSelected(newSelected);
    },
    [selected],
  );

  const handleChangePage = useCallback((_event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    // Save to localStorage
    localStorage.setItem('devicesPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  const handleDeviceClick = useCallback((_event: React.MouseEvent<unknown>, device: Device) => {
    setSelectedDevice(device);
    setModalOpen(true);
  }, []);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setSelectedDevice(null);
  }, []);

  const handleDeleteSelected = useCallback(() => {
    setBulkDeleteConfirmOpen(true);
  }, []);

  const handleBulkDeleteConfirm = useCallback(async () => {
    try {
      // TODO: Implement bulk delete API endpoint
      // For now, delete one by one
      const deletedCount = selected.length;
      await Promise.all(selected.map((deviceId) => deleteDeviceMutation(deviceId).unwrap()));

      setSelected([]);
      showSuccess(t('pages.devices.devicesDeleted', { count: deletedCount }));
      setBulkDeleteConfirmOpen(false);
      refetchDevices();
    } catch (error) {
      console.error('Failed to delete devices:', error);
      showError(t('pages.devices.deleteError'));
    }
  }, [selected, showSuccess, showError, deleteDeviceMutation, t, refetchDevices]);

  const handleBulkDeleteCancel = useCallback(() => {
    setBulkDeleteConfirmOpen(false);
  }, []);

  const handleAddDevice = useCallback(() => {
    setAddModalOpen(true);
  }, []);

  const handleAddModalClose = useCallback(() => {
    setAddModalOpen(false);
  }, []);

  const handleCustomerFilterChange = useCallback((value: string) => {
    setCustomerFilter(value);
  }, []);

  const handleRowMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>, deviceId: string) => {
    event.stopPropagation();
    setRowMenuAnchor(event.currentTarget);
    setSelectedRowId(deviceId);
  }, []);

  const handleRowMenuClose = useCallback(() => {
    setRowMenuAnchor(null);
    setSelectedRowId(null);
  }, []);

  const handleViewDevice = useCallback(() => {
    if (selectedRowId) {
      const device = devices.find((d) => d.id === selectedRowId);
      if (device) {
        setSelectedDevice(device);
        setModalOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, devices, handleRowMenuClose]);

  const handleDeleteDevice = useCallback(() => {
    if (selectedRowId) {
      const device = devices.find((d) => d.id === selectedRowId);
      if (device) {
        setDeviceToDelete(device);
        setDeleteConfirmOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, devices, handleRowMenuClose]);

  const handleDeleteConfirm = useCallback(async () => {
    if (deviceToDelete) {
      try {
        await deleteDeviceMutation(deviceToDelete.id).unwrap();
        showSuccess(t('pages.devices.deviceDeleted', { name: deviceToDelete.name }));
        setDeviceToDelete(null);
        refetchDevices();
      } catch (error) {
        console.error('Failed to delete device:', error);
        showError(t('pages.devices.deleteError'));
      }
    }
    setDeleteConfirmOpen(false);
  }, [deviceToDelete, showSuccess, showError, deleteDeviceMutation, t, refetchDevices]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteConfirmOpen(false);
    setDeviceToDelete(null);
  }, []);

  const handleEditDeviceSave = useCallback(
    async (deviceData: {
      id: string;
      name: string;
      label?: string | null;
      type?: string | null;
      deviceProfileId?: string;
      customerId?: string | null;
      additionalInfo?: string | null;
      data?: any; // Device-specific data (network config for LWC/HWWS)
    }) => {
      try {
        // Convert the data to match SaveDeviceRequest interface (preserve null values for API)
        const updateData = {
          id: deviceData.id,
          name: deviceData.name,
          label: deviceData.label,
          type: deviceData.type,
          deviceProfileId: deviceData.deviceProfileId,
          customerId: deviceData.customerId,
          additionalInfo: deviceData.additionalInfo,
          ...(deviceData.data && { data: deviceData.data }), // Include data field if present
        };

        const result = await updateDeviceMutation(updateData).unwrap();
        showSuccess(t('pages.devices.deviceUpdated', { name: result.name }));

        // Update the selectedDevice state with the new data to refresh the details modal
        if (selectedDevice && selectedDevice.id === result.id) {
          setSelectedDevice(result);
        }

        refetchDevices();
      } catch (error) {
        console.error('Failed to update device:', error);
        showError(t('pages.devices.updateError'));
      }
    },
    [showSuccess, updateDeviceMutation, t, refetchDevices, showError, selectedDevice, setSelectedDevice],
  );

  const handleAssignCustomer = useCallback(() => {
    if (selectedRowId) {
      const device = devices.find((d) => d.id === selectedRowId);
      if (device) {
        setDeviceToAssign(device);
        setAssignCustomerModalOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, devices, handleRowMenuClose]);

  const handleUnassignCustomer = useCallback(() => {
    if (selectedRowId) {
      const device = devices.find((d) => d.id === selectedRowId);
      if (device) {
        setDeviceToUnassign(device);
        setUnassignConfirmOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, devices, handleRowMenuClose]);

  const handleAssignModalClose = useCallback(() => {
    setAssignCustomerModalOpen(false);
    setDeviceToAssign(null);
  }, []);

  const handleAssignModalSuccess = useCallback(() => {
    refetchDevices();
  }, [refetchDevices]);

  const handleUnassignConfirm = useCallback(async () => {
    if (deviceToUnassign) {
      try {
        await unassignDeviceFromCustomer(deviceToUnassign.id).unwrap();
        showSuccess(t('modals.unassignCustomer.success', { deviceName: deviceToUnassign.name }));
        setDeviceToUnassign(null);
        refetchDevices();
      } catch (error) {
        console.error('Failed to unassign device from customer:', error);
        showError(t('modals.unassignCustomer.error'));
      }
    }
    setUnassignConfirmOpen(false);
  }, [deviceToUnassign, showSuccess, showError, unassignDeviceFromCustomer, t, refetchDevices]);

  const handleUnassignCancel = useCallback(() => {
    setUnassignConfirmOpen(false);
    setDeviceToUnassign(null);
  }, []);

  const handleEditLabel = useCallback(() => {
    if (selectedRowId) {
      const device = devices.find((d) => d.id === selectedRowId);
      if (device) {
        setDeviceToEditLabel(device);
        setEditLabelModalOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, devices, handleRowMenuClose]);

  const handleEditLabelModalClose = useCallback(() => {
    setEditLabelModalOpen(false);
    setDeviceToEditLabel(null);
  }, []);

  const handleEditLabelSave = useCallback(
    async (deviceId: string, label: string | null) => {
      try {
        await updateDeviceMutation({ id: deviceId, label } as Parameters<typeof updateDeviceMutation>[0]).unwrap();
        showSuccess(t('pages.devices.labelUpdated'));
        refetchDevices();
      } catch (error) {
        console.error('Failed to update device label:', error);
        showError(t('pages.devices.updateError'));
      }
    },
    [updateDeviceMutation, showSuccess, showError, t, refetchDevices],
  );

  const handleShowCommands = useCallback(async () => {
    if (selectedRowId) {
      navigate(`/devices/${selectedRowId}/commands`);
    }
    handleRowMenuClose();
  }, [selectedRowId, navigate, handleRowMenuClose]);

  const handleShowAlarms = useCallback(async () => {
    if (selectedRowId) {
      navigate(`/devices/${selectedRowId}/alarms`);
    }
    handleRowMenuClose();
  }, [selectedRowId, navigate, handleRowMenuClose]);

  const handleShowTelemetry = useCallback(async () => {
    if (selectedRowId) {
      navigate(`/devices/${selectedRowId}/telemetry`);
    }
    handleRowMenuClose();
  }, [selectedRowId, navigate, handleRowMenuClose]);

  const handleShowAttributes = useCallback(async () => {
    if (selectedRowId) {
      navigate(`/devices/${selectedRowId}/attributes`);
    }
    handleRowMenuClose();
  }, [selectedRowId, navigate, handleRowMenuClose]);

  const handleOpenDashboardDialog = useCallback(() => {
    if (selectedRowId) {
      const device = devices.find((d) => d.id === selectedRowId);
      if (device) {
        setDeviceForDashboard(device);
        setDashboardDialogOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, devices, handleRowMenuClose]);

  const handleCloseDashboardDialog = useCallback(() => {
    setDashboardDialogOpen(false);
    setDeviceForDashboard(null);
  }, []);

  const handleDashboardSelect = useCallback(
    (dashboardId: string) => {
      if (!deviceForDashboard) {
        return;
      }

      navigate(`/dashboards/${dashboardId}/devices/${deviceForDashboard.id}`);
      handleCloseDashboardDialog();
    },
    [navigate, deviceForDashboard, handleCloseDashboardDialog],
  );

  const handleExportSelected = useCallback(() => {
    setExportModalOpen(true);
  }, []);

  const handleExportModalClose = useCallback(() => {
    setExportModalOpen(false);
  }, []);

  const handleSort = useCallback((columnId: string) => {
    // Map frontend column IDs to backend field names
    const columnIdMapped = columnId === 'createdTime' ? 'createdTime' : columnId;
    
    if (sortBy === columnIdMapped) {
      // Toggle sort order if clicking the same column
      const newSortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
      setSortOrder(newSortOrder);
      localStorage.setItem('devicesPage-sortOrder', newSortOrder);
    } else {
      // Change sort column and reset to ascending
      setSortBy(columnIdMapped as 'name' | 'createdTime');
      setSortOrder('asc');
      localStorage.setItem('devicesPage-sortBy', columnIdMapped);
      localStorage.setItem('devicesPage-sortOrder', 'asc');
    }
  }, [sortBy, sortOrder]);

  const handleBulkCustomerAssignment = useCallback(() => {
    setBulkCustomerAssignmentModalOpen(true);
  }, []);

  const handleBulkCustomerAssignmentClose = useCallback(() => {
    setBulkCustomerAssignmentModalOpen(false);
    setSelected([]);
  }, []);

  const handleOpenBulkAssignCustomer = useCallback(() => {
    setBulkAssignCustomerModalOpen(true);
  }, []);

  const handleBulkAssignCustomerClose = useCallback(() => {
    setBulkAssignCustomerModalOpen(false);
  }, []);

  const handleOpenBulkUnassignCustomer = useCallback(() => {
    setBulkUnassignCustomerModalOpen(true);
  }, []);

  const handleBulkUnassignCustomerClose = useCallback(() => {
    setBulkUnassignCustomerModalOpen(false);
  }, []);

  const handleBulkAssignSuccess = useCallback(() => {
    refetchDevices();
  }, [refetchDevices]);

  const handleBulkUnassignSuccess = useCallback(() => {
    refetchDevices();
  }, [refetchDevices]);

  const handleBulkMakePublic = useCallback(() => {
    setBulkMakePublicConfirmOpen(true);
  }, []);

  const handleBulkMakePublicConfirm = useCallback(async () => {
    try {
      const result = await batchUpdateDevices({ ids: Array.from(selected), public: true }).unwrap();
      showSuccess(t('pages.devices.bulkDevicesPublicSuccess', { count: parseInt(result.updatedCount, 10) }));
      setBulkMakePublicConfirmOpen(false);
      setSelected([]);
      refetchDevices();
    } catch (error) {
      console.error('Failed to make devices public:', error);
      showError(t('pages.devices.publicPrivateError'));
    }
  }, [selected, batchUpdateDevices, showSuccess, showError, t, refetchDevices]);

  const handleBulkMakePublicCancel = useCallback(() => {
    setBulkMakePublicConfirmOpen(false);
  }, []);

  const handleBulkMakePrivate = useCallback(() => {
    setBulkMakePrivateConfirmOpen(true);
  }, []);

  const handleBulkMakePrivateConfirm = useCallback(async () => {
    try {
      const result = await batchUpdateDevices({ ids: Array.from(selected), public: false }).unwrap();
      showSuccess(t('pages.devices.bulkDevicesPrivateSuccess', { count: parseInt(result.updatedCount, 10) }));
      setBulkMakePrivateConfirmOpen(false);
      setSelected([]);
      refetchDevices();
    } catch (error) {
      console.error('Failed to make devices private:', error);
      showError(t('pages.devices.publicPrivateError'));
    }
  }, [selected, batchUpdateDevices, showSuccess, showError, t, refetchDevices]);

  const handleBulkMakePrivateCancel = useCallback(() => {
    setBulkMakePrivateConfirmOpen(false);
  }, []);

  const handleMakeDevicePublic = useCallback(() => {
    if (selectedRowId) {
      const device = devices.find((d) => d.id === selectedRowId);
      if (device) {
        setDeviceForPublicAction(device);
        setMakePublicConfirmOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, devices, handleRowMenuClose]);

  const handleMakeDevicePrivate = useCallback(() => {
    if (selectedRowId) {
      const device = devices.find((d) => d.id === selectedRowId);
      if (device) {
        setDeviceForPublicAction(device);
        setMakePrivateConfirmOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, devices, handleRowMenuClose]);

  const handleMakePublicConfirm = useCallback(async () => {
    if (deviceForPublicAction) {
      try {
        await batchUpdateDevices({ ids: [deviceForPublicAction.id], public: true }).unwrap();
        showSuccess(t('pages.devices.devicePublicSuccess', { device: deviceForPublicAction.name }));
        setDeviceForPublicAction(null);
        refetchDevices();
      } catch (error) {
        console.error('Failed to make device public:', error);
        showError(t('pages.devices.publicPrivateError'));
      }
    }
    setMakePublicConfirmOpen(false);
  }, [deviceForPublicAction, batchUpdateDevices, showSuccess, showError, t, refetchDevices]);

  const handleMakePublicCancel = useCallback(() => {
    setMakePublicConfirmOpen(false);
    setDeviceForPublicAction(null);
  }, []);

  const handleMakePrivateConfirm = useCallback(async () => {
    if (deviceForPublicAction) {
      try {
        await batchUpdateDevices({ ids: [deviceForPublicAction.id], public: false }).unwrap();
        showSuccess(t('pages.devices.devicePrivateSuccess', { device: deviceForPublicAction.name }));
        setDeviceForPublicAction(null);
        refetchDevices();
      } catch (error) {
        console.error('Failed to make device private:', error);
        showError(t('pages.devices.publicPrivateError'));
      }
    }
    setMakePrivateConfirmOpen(false);
  }, [deviceForPublicAction, batchUpdateDevices, showSuccess, showError, t, refetchDevices]);

  const handleMakePrivateCancel = useCallback(() => {
    setMakePrivateConfirmOpen(false);
    setDeviceForPublicAction(null);
  }, []);

  const handleManageTriggers = useCallback(() => {
    if (selectedRowId) {
      const device = devices.find((d) => d.id === selectedRowId);
      if (device) {
        setDeviceForTriggers(device);
        setManageTriggersModalOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, devices, handleRowMenuClose]);

  const handleManageTriggersClose = useCallback(() => {
    setManageTriggersModalOpen(false);
    setDeviceForTriggers(null);
  }, []);

  const handleManageTriggersSuccess = useCallback(() => {
    refetchDevices();
  }, [refetchDevices]);

  // #endregion Event handlers

  const formatTimestamp = useCallback((timestamp: { seconds: number; nanoseconds: number }) => {
    return new Date(timestamp.seconds * 1000).toLocaleDateString();
  }, []);

  const showCheckbox = isTenantAdmin() || isCustomerManager() || isCustomerUser();

  // Determine if user can view column data
  // CUSTOMER_MANAGER and CUSTOMER_USER don't have access to these endpoints (403)
  const canViewAdditionalColumns = isTenantAdmin();

  // Fetch tenant customers and device profiles for TENANT_ADMIN users
  const [triggerGetCustomers, { data: tenantCustomers }] = useLazyGetCustomersForDropdownQuery();
  const [triggerGetDeviceProfiles, { data: availableDeviceProfiles }] = useLazyGetDeviceProfilesForDropdownQuery();

  // Manually trigger queries ONLY for TENANT_ADMIN role
  useEffect(() => {
    if (role === 'TENANT_ADMIN' && isAuthenticated) {
      triggerGetCustomers();
      triggerGetDeviceProfiles();
    }
  }, [role, isAuthenticated, triggerGetCustomers, triggerGetDeviceProfiles]);

  // Create dropdown data for customers
  // Use tenant customers API for TENANT_ADMIN, fallback to combined sources for others
  const availableCustomers = React.useMemo(() => {
    const customersMap = new Map<string, { id: string; title: string; label: string }>();

    // If user can manage customers and we have tenant customers data, use that
    if (canManageCustomers && tenantCustomers) {
      tenantCustomers.forEach((customer) => {
        customersMap.set(customer.id, {
          id: customer.id,
          title: customer.title,
          label: customer.title,
        });
      });
    }
    // Always add/override with hydrated customer data from current devices
    devices.forEach((device) => {
      if (device.customer) {
        customersMap.set(device.customer.id, {
          id: device.customer.id,
          title: device.customer.title,
          label: device.customer.title,
        });
      }
    });

    return Array.from(customersMap.values());
  }, [customers, devices, canManageCustomers, tenantCustomers]);

  // Available customers for filter dropdown (includes "Unassigned" option)
  const filterCustomerOptions = React.useMemo(() => {
    const baseOptions = [
      {
        id: 'null',
        title: t('common.unassigned'),
        label: t('common.unassigned'),
      },
    ];

    return [...baseOptions, ...availableCustomers];
  }, [availableCustomers, t]);

  // Customer filter definition for DataTableToolbar
  const customerFilterDef: FilterDefinition = {
    id: 'customer',
    label: t('common.filterByCustomer'),
    placeholder: t('common.allCustomers'),
    value: customerFilter,
    options: filterCustomerOptions,
    onChange: handleCustomerFilterChange,
  };

  // Determine if customer filter should be shown
  // Hide for CUSTOMER_USER and CUSTOMER_MANAGER as they can only see their own customer's devices
  const shouldShowCustomerFilter = isTenantAdmin();

  // Get the currently selected device for menu actions
  const currentSelectedDevice = useMemo(() => {
    if (!selectedRowId) return null;
    return devices.find((device) => device.id === selectedRowId) || null;
  }, [selectedRowId, devices]);

  // Create cell renderer for device table
  const renderDeviceCell = useMemo(
    () => createDeviceCellRenderer(getDeviceProfileName, getCustomerTitle, formatTimestamp, t),
    [getDeviceProfileName, getCustomerTitle, formatTimestamp, t],
  );

  // Filter columns based on user role
  // CUSTOMER_MANAGER and CUSTOMER_USER should not see Device Profile, Customer, Visibility, and Type columns
  // Additional Info column is hidden for all users
  const visibleDeviceColumns = useMemo(() => {
    // Always hide additionalInfo column
    const baseColumnsToHide = ['additionalInfo'];
    
    if (!canViewAdditionalColumns) {
      // Filter out 'deviceProfile', 'customer', and 'type' columns
      // Note: 'visibility' is allowed for both TENANT_ADMIN and CUSTOMER_MANAGER
      const columnsToHide = [...baseColumnsToHide, 'deviceProfile', 'customer', 'type'];
      
      // For CUSTOMER_MANAGER, also hide 'visibility' column
      if (!isCustomerManager()) {
        columnsToHide.push('visibility');
      }
      
      return deviceColumns.filter((col) => !columnsToHide.includes(col.id));
    }
    return deviceColumns.filter((col) => !baseColumnsToHide.includes(col.id));
  }, [canViewAdditionalColumns, isCustomerManager]);

  // Get selected devices for bulk operations
  const selectedDevices = useMemo(() => {
    return devices.filter((device) => selected.includes(device.id));
  }, [devices, selected]);

  // Toolbar actions for TENANT_ADMIN and CUSTOMER_MANAGER with selected devices
  const toolbarActions = useMemo(() => {
    if ((!isTenantAdmin() && !isCustomerManager()) || selected.length === 0) {
      return [];
    }

    const actions = [
      {
        id: 'make-public',
        label: '',
        icon: <PublicIcon />,
        onClick: handleBulkMakePublic,
        tooltip: t('pages.devices.makePublic'),
        variant: 'text' as const,
      },
      {
        id: 'make-private',
        label: '',
        icon: <PrivateIcon />,
        onClick: handleBulkMakePrivate,
        tooltip: t('pages.devices.makePrivate'),
        variant: 'text' as const,
      },
    ];

    // Add customer assignment action only for TENANT_ADMIN
    if (isTenantAdmin()) {
      actions.push({
        id: 'bulk-customer-assignment',
        label: '', // Empty label to show only icons
        icon: (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0 }}>
            <ContactsIcon fontSize="medium" />
          </Box>
        ),
        onClick: handleBulkCustomerAssignment,
        tooltip: t('pages.devices.customerAssignmentTooltip'),
        variant: 'text' as const,
      });
    }

    return actions;
  }, [isTenantAdmin, isCustomerManager, selected.length, t, handleBulkCustomerAssignment, handleBulkMakePublic, handleBulkMakePrivate]);

  return (
    <ErrorBoundary>
      <Box>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
          {t('pages.devices.title')}
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
          {t('pages.devices.subtitle')}
        </Typography>

        <Paper sx={{ width: '100%', mb: 2 }}>
          <DataTableToolbar
            searchPlaceholder={t('pages.devices.searchDevices')}
            addButtonLabel={t('pages.devices.addDevice')}
            deleteSelectedLabel={t('common.delete')}
            exportSelectedLabel={t('common.export')}
            selectedLabel={t('pages.devices.selected')}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            numSelected={selected.length}
            onDeleteSelected={handleDeleteSelected}
            onExportSelected={handleExportSelected}
            onAdd={handleAddDevice}
            filters={shouldShowCustomerFilter ? [customerFilterDef] : []}
            actions={toolbarActions}
            showAddButton={isTenantAdmin()}
            showDeleteButton={isTenantAdmin()}
          />

          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead<Device>
                columns={visibleDeviceColumns}
                numSelected={selected.length}
                onSelectAllClick={handleSelectAllClick}
                rowCount={paginatedDevices.length}
                showCheckbox={showCheckbox}
                getColumnLabel={getDeviceColumnLabel}
                selectAllAriaLabel={t('pages.devices.selectAllDevices')}
                actionsLabel={t('pages.devices.actions')}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={handleSort}
              />
              <DataTableBody<Device>
                data={paginatedDevices}
                columns={visibleDeviceColumns}
                showCheckbox={showCheckbox}
                selected={selected}
                onRowClick={handleDeviceClick}
                onCheckboxClick={handleClick}
                onRowMenuClick={handleRowMenuOpen}
                getItemId={(device) => device.id}
                renderCell={renderDeviceCell}
                showActions={true}
                isLoading={devicesLoading}
                isError={!!devicesError}
                noDataText={t('pages.devices.noDevicesFound')}
              />
            </Table>
          </TableContainer>
          <DataTablePagination
            rowsPerPageOptions={[5, 10, 25, 50]}
            component="div"
            count={totalElements}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>

        <Menu anchorEl={rowMenuAnchor} open={Boolean(rowMenuAnchor)} onClose={handleRowMenuClose}>
          {[
            // View Details - Available to all roles
            <MenuItem key="view" onClick={handleViewDevice}>
              <ViewIcon fontSize="small" sx={{ mr: 1 }} />
              {t('common.viewDetails')}
            </MenuItem>,

            // Go To Device
            <MenuItem key="goToDevice" onClick={handleOpenDashboardDialog}>
              <DashboardIcon fontSize="small" sx={{ mr: 1 }} />
              {t('pages.devices.goToDevice')}
            </MenuItem>,

            // See Commands - Available to all roles
            <MenuItem key="commands" onClick={handleShowCommands}>
              <TerminalIcon fontSize="small" sx={{ mr: 1 }} />
              {t('common.viewCommands')}
            </MenuItem>,

            // View Alarms
            <MenuItem key="alarms" onClick={handleShowAlarms}>
              <NotificationsIcon fontSize="small" sx={{ mr: 1 }} />
              {t('common.viewAlarms')}
            </MenuItem>,

            // View Telemetry
            <MenuItem key="telemetry" onClick={handleShowTelemetry}>
              <AnalyticsIcon fontSize="small" sx={{ mr: 1 }} />
              {t('common.viewTelemetry')}
            </MenuItem>,

            // View Attributes
            <MenuItem key="attributes" onClick={handleShowAttributes}>
              <SettingsIcon fontSize="small" sx={{ mr: 1 }} />
              {t('common.viewAttributes')}
            </MenuItem>,

            // Edit Label - Available to CUSTOMER_MANAGER only
            ...(isCustomerManager()
              ? [
                  <MenuItem key="editLabel" onClick={handleEditLabel}>
                    <EditIcon fontSize="small" sx={{ mr: 1 }} />
                    {t('pages.devices.editLabel')}
                  </MenuItem>,
                ]
              : []),

            // Make Public/Private - Available to TENANT_ADMIN and CUSTOMER_MANAGER
            ...((isTenantAdmin() || isCustomerManager())
              ? [
                  // Show only applicable action based on current device public state
                  ...(currentSelectedDevice && !currentSelectedDevice.public
                    ? [
                        <MenuItem key="makePublic" onClick={handleMakeDevicePublic}>
                          <PublicIcon fontSize="small" sx={{ mr: 1 }} />
                          {t('pages.devices.makePublic')}
                        </MenuItem>,
                      ]
                    : []),
                  ...(currentSelectedDevice && currentSelectedDevice.public
                    ? [
                        <MenuItem key="makePrivate" onClick={handleMakeDevicePrivate}>
                          <PrivateIcon fontSize="small" sx={{ mr: 1 }} />
                          {t('pages.devices.makePrivate')}
                        </MenuItem>,
                      ]
                    : []),
                  // Manage Triggers - for Sensor devices (AWARE) and Indicator devices (LWC/HWWS)
                  ...(currentSelectedDevice && canManageRelations(currentSelectedDevice.type)
                    ? [
                        <MenuItem key="manageTriggers" onClick={handleManageTriggers}>
                          <LinkIcon fontSize="small" sx={{ mr: 1 }} />
                          {t('pages.devices.triggers.menuLabel')}
                        </MenuItem>,
                      ]
                    : []),
                ]
              : []),

            // Additional menu items for TENANT_ADMIN only
            ...(isTenantAdmin()
              ? [
                  // Assign/Unassign Customer
                  currentSelectedDevice?.customerId ? (
                    <MenuItem key="unassign" onClick={handleUnassignCustomer}>
                      <UnassignIcon fontSize="small" sx={{ mr: 1 }} />
                      {t('common.unassignCustomer')}
                    </MenuItem>
                  ) : (
                    <MenuItem key="assign" onClick={handleAssignCustomer}>
                      <AssignIcon fontSize="small" sx={{ mr: 1 }} />
                      {t('common.assignCustomer')}
                    </MenuItem>
                  ),
                  // Delete
                  <MenuItem key="delete" onClick={handleDeleteDevice} sx={{ color: 'error.main' }}>
                    <DeleteIcon fontSize="small" sx={{ mr: 1 }} />
                    {t('common.delete')}
                  </MenuItem>,
                ]
              : []),
          ]}
        </Menu>

        <DeviceDetailsModal
          open={modalOpen}
          onClose={handleModalClose}
          device={selectedDevice}
          deviceProfileName={selectedDevice ? getDeviceProfileName(selectedDevice) : undefined}
          customerName={selectedDevice ? getCustomerTitle(selectedDevice) || undefined : undefined}
          onEdit={handleEditDeviceSave}
          onEditLabel={handleEditLabelSave}
          availableCustomers={availableCustomers}
          availableDeviceProfiles={availableDeviceProfiles}
        />

        <AddDeviceModal
          open={addModalOpen}
          onClose={handleAddModalClose}
          onSuccess={refetchDevices}
          availableCustomers={availableCustomers}
          availableDeviceProfiles={availableDeviceProfiles}
        />

        <ConfirmationDialog
          open={deleteConfirmOpen}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          title={t('pages.devices.deleteDevice')}
          message={deviceToDelete ? t('pages.devices.deleteConfirmMessage', { name: deviceToDelete.name }) : ''}
          severity="error"
        />

        <ConfirmationDialog
          open={bulkDeleteConfirmOpen}
          onClose={handleBulkDeleteCancel}
          onConfirm={handleBulkDeleteConfirm}
          title={t('pages.devices.deleteSelectedDevices')}
          message={
            selected.length > 0 ? t('pages.devices.deleteSelectedConfirmMessage', { count: selected.length }) : ''
          }
          severity="error"
        />

        <AssignCustomerModal
          open={assignCustomerModalOpen}
          onClose={handleAssignModalClose}
          onSuccess={handleAssignModalSuccess}
          device={deviceToAssign}
          availableCustomers={availableCustomers}
        />

        <EditDeviceLabelModal
          open={editLabelModalOpen}
          onClose={handleEditLabelModalClose}
          onSave={handleEditLabelSave}
          device={deviceToEditLabel}
        />

        <ConfirmationDialog
          open={unassignConfirmOpen}
          onClose={handleUnassignCancel}
          onConfirm={handleUnassignConfirm}
          title={t('modals.unassignCustomer.title')}
          message={
            deviceToUnassign ? t('modals.unassignCustomer.description', { deviceName: deviceToUnassign.name }) : ''
          }
          severity="warning"
          confirmText={t('modals.unassignCustomer.unassign')}
        />

        <ExportDevicesModal
          open={exportModalOpen}
          onClose={handleExportModalClose}
          selectedDeviceIds={selected}
        />

        <DashboardsListPreviewModal
          open={dashboardDialogOpen}
          onClose={handleCloseDashboardDialog}
          title={t('pages.devices.selectDashboard')}
          loading={deviceDashboardsLoading}
          isError={deviceDashboardsError}
          dashboards={deviceDashboards ?? []}
          noDataText={t('pages.dashboards.noDashboardsFound')}
          untitledDashboardText={t('pages.devices.untitledDashboard')}
          onSelectDashboard={handleDashboardSelect}
        />

        {/* Bulk Customer Assignment Modals */}
        <BulkCustomerAssignmentModal
          open={bulkCustomerAssignmentModalOpen}
          onClose={handleBulkCustomerAssignmentClose}
          selectedDevices={selectedDevices}
          onAssignCustomer={handleOpenBulkAssignCustomer}
          onUnassignCustomer={handleOpenBulkUnassignCustomer}
        />

        <BulkAssignCustomerModal
          open={bulkAssignCustomerModalOpen}
          onClose={handleBulkAssignCustomerClose}
          onSuccess={handleBulkAssignSuccess}
          devices={selectedDevices.filter((device) => !device.customerId)}
          availableCustomers={availableCustomers}
        />

        <BulkUnassignCustomerModal
          open={bulkUnassignCustomerModalOpen}
          onClose={handleBulkUnassignCustomerClose}
          onSuccess={handleBulkUnassignSuccess}
          devices={selectedDevices.filter((device) => device.customerId)}
        />

        {/* Public/Private Confirmation Dialogs */}
        <ConfirmationDialog
          open={makePublicConfirmOpen}
          onClose={handleMakePublicCancel}
          onConfirm={handleMakePublicConfirm}
          title={t('pages.devices.makePublicTitle')}
          message={
            deviceForPublicAction
              ? t('pages.devices.makePublicConfirm', { device: deviceForPublicAction.name })
              : ''
          }
          severity="warning"
          confirmText={t('common.confirm')}
        />

        <ConfirmationDialog
          open={makePrivateConfirmOpen}
          onClose={handleMakePrivateCancel}
          onConfirm={handleMakePrivateConfirm}
          title={t('pages.devices.makePrivateTitle')}
          message={
            deviceForPublicAction
              ? t('pages.devices.makePrivateConfirm', { device: deviceForPublicAction.name })
              : ''
          }
          severity="warning"
          confirmText={t('common.confirm')}
        />

        <ConfirmationDialog
          open={bulkMakePublicConfirmOpen}
          onClose={handleBulkMakePublicCancel}
          onConfirm={handleBulkMakePublicConfirm}
          title={t('pages.devices.bulkMakePublicTitle')}
          message={t('pages.devices.bulkMakePublicConfirm', { count: selected.length })}
          severity="warning"
          confirmText={t('common.confirm')}
        />

        <ConfirmationDialog
          open={bulkMakePrivateConfirmOpen}
          onClose={handleBulkMakePrivateCancel}
          onConfirm={handleBulkMakePrivateConfirm}
          title={t('pages.devices.bulkMakePrivateTitle')}
          message={t('pages.devices.bulkMakePrivateConfirm', { count: selected.length })}
          severity="warning"
          confirmText={t('common.confirm')}
        />

        {/* Manage Triggers Modal for Siren/Crossing Lights */}
        <ManageTriggersModal
          open={manageTriggersModalOpen}
          onClose={handleManageTriggersClose}
          onSuccess={handleManageTriggersSuccess}
          device={deviceForTriggers}
        />
      </Box>
    </ErrorBoundary>
  );
};
