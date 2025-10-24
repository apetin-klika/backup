import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  TableContainer,
  Table,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Chip,
} from '@mui/material';
import { Visibility as VisibilityIcon, Edit as EditIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useUpdateDeviceAlertSettingsMutation } from '../store/api';
import { useGetDevicesQuery, useGetCustomersForDropdownQuery } from '../store/api';
import { ErrorBoundary, CollapsibleUserList } from '../components/common';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';
import { AlertSettingsDetailsModal } from '../components/devices/AlertSettingsDetailsModal';
import { AlertSettingsEditModal } from '../components/devices/AlertSettingsEditModal';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  type ColumnDefinition,
  type FilterDefinition,
} from '../components/common/DataTable';
import type { Device } from '../types/device';
import { useNotification } from '../hooks/useNotification';
import { useRoleUtils } from '../hooks/useRole';
import { useFetchAllUsers } from '../hooks/useFetchAllUsers';
import { useAuth } from '../hooks/useAuth';

// UserDropdownItem type matches the API response from useGetUsersForDropdownQuery
type UserDropdownItem = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  customerId?: string | null;
};

export const AlertSettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const { showError, showSuccess } = useNotification();
  const { isTenantAdmin, role, isAuthenticated } = useRoleUtils();
  const { user } = useAuth();

  // Column definitions for alert settings table - dynamic based on role
  const alertSettingsColumns: ColumnDefinition<Device>[] = useMemo(() => {
    const baseColumns: ColumnDefinition<Device>[] = [
      { id: 'label', label: t('pages.alertSettings.label'), sortable: true, numeric: false, disablePadding: false },
      { id: 'name', label: t('pages.alertSettings.name'), sortable: true, numeric: false, disablePadding: false },
    ];

    // Add customer column for TENANT_ADMIN
    if (isTenantAdmin()) {
      baseColumns.push({
        id: 'customer',
        label: t('pages.alertSettings.customer'),
        sortable: false,
        numeric: false,
        disablePadding: false,
      });
    }

    baseColumns.push(
      {
        id: 'alarmEnabled',
        label: t('pages.alertSettings.alarmEnabled'),
        sortable: false,
        numeric: false,
        disablePadding: false,
      },
      { id: 'users', label: t('pages.alertSettings.users'), sortable: false, numeric: false, disablePadding: false },
    );

    return baseColumns;
  }, [isTenantAdmin, t]);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('alertSettingsPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [debouncedCustomerFilter, setDebouncedCustomerFilter] = useState('');
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [expandedUserRows, setExpandedUserRows] = useState<Set<string>>(new Set());

  // Mutations
  const [updateDeviceAlertSettings] = useUpdateDeviceAlertSettingsMutation();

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

  // Fetch all devices
  const {
    data: devicesData,
    error: devicesError,
    isLoading: devicesLoading,
  } = useGetDevicesQuery({
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    textSearch: debouncedSearchTerm || undefined,
    customerIds: debouncedCustomerFilter
      ? debouncedCustomerFilter === 'unassigned'
        ? undefined
        : [debouncedCustomerFilter]
      : undefined,
  });

  // Extract devices and pagination info from API response
  const devices = useMemo(() => devicesData?.devices || [], [devicesData?.devices]);
  const totalElements = devicesData?.totalElements || 0;

  // Fetch all users for the current user's context (handles pagination automatically)
  // This will fetch users based on the current user's role and permissions
  const { data: allUsers } = useFetchAllUsers(
    {
      customerId: undefined, // No filter - gets users based on current user's context
    },
    true, // Always fetch
  );

  // Fetch all customers for dropdown - single request
  // Skip for CUSTOMER_MANAGER and CUSTOMER_USER as they don't have access to this endpoint (403)
  const { data: allCustomers } = useGetCustomersForDropdownQuery(undefined, {
    skip: !isAuthenticated || !role || role !== 'TENANT_ADMIN',
  });

  // Create a map of userId -> full user object
  const userIdToUserMap = useMemo(() => {
    const map = new Map<string, UserDropdownItem>();
    allUsers.forEach((user) => {
      map.set(user.id, user);
    });
    return map;
  }, [allUsers]);

  // Create customer map from the dropdown data (single API call)
  const customerMap = useMemo(() => {
    const map = new Map<string, { id: string; title: string }>();

    if (allCustomers) {
      allCustomers.forEach((customer) => {
        map.set(customer.id, {
          id: customer.id,
          title: customer.title,
        });
      });
    }

    return map;
  }, [allCustomers]);

  // Helper function to get customer name
  const getCustomerTitle = useCallback(
    (device: Device) => {
      if (!device.customerId) return null;

      // Use customer data from dropdown query (single API call)
      const customer = customerMap.get(device.customerId);
      return customer ? customer.title || t('common.untitledCustomer') : t('common.untitledCustomer');
    },
    [customerMap, t],
  );

  // Reset pagination when search changes
  useEffect(() => {
    setPage(0);
  }, [debouncedSearchTerm, debouncedCustomerFilter]);

  // Sync selectedDevice with devices array when data changes (e.g., after mutation)
  // This ensures modals always show fresh data after edits
  useEffect(() => {
    if (selectedDevice && devices.length > 0) {
      const updatedDevice = devices.find((d) => d.id === selectedDevice.id);
      if (updatedDevice) {
        // Update selectedDevice with fresh data from the refetched array
        setSelectedDevice(updatedDevice);
      }
    }
  }, [devices, selectedDevice]);

  // Use all customers from dropdown query for filters
  const availableCustomers = useMemo(() => {
    return allCustomers || [];
  }, [allCustomers]);

  // Available customers for filter dropdown (includes "Unassigned" option)
  const filterCustomerOptions = useMemo(() => {
    const baseOptions = [
      {
        id: 'unassigned',
        title: t('common.unassigned'),
      },
    ];

    return [...baseOptions, ...availableCustomers];
  }, [availableCustomers, t]);

  // #region Event handlers

  const handleToggleUserRowExpand = useCallback((deviceId: string) => {
    setExpandedUserRows((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(deviceId)) {
        newSet.delete(deviceId);
      } else {
        newSet.add(deviceId);
      }
      return newSet;
    });
  }, []);

  const handleCustomerFilterChange = useCallback((value: string) => {
    setCustomerFilter(value);
  }, []);

  // Customer filter definition for DataTableToolbar
  const customerFilterDef: FilterDefinition = {
    id: 'customer',
    label: t('common.filterByCustomer'),
    placeholder: t('common.allCustomers'),
    value: customerFilter,
    options: filterCustomerOptions,
    onChange: handleCustomerFilterChange,
  };

  const handleChangePage = useCallback((_event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    localStorage.setItem('alertSettingsPage-rowsPerPage', newRowsPerPage.toString());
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

  const handleViewDetails = useCallback(() => {
    if (selectedRowId) {
      const device = devices.find((d) => d.id === selectedRowId);
      if (device) {
        setSelectedDevice(device);
        setDetailsModalOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, devices, handleRowMenuClose]);

  const handleEditSettings = useCallback(() => {
    if (selectedRowId) {
      const device = devices.find((d) => d.id === selectedRowId);
      if (device) {
        setSelectedDevice(device);
        setEditModalOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, devices, handleRowMenuClose]);

  const handleDetailsModalClose = useCallback(() => {
    setDetailsModalOpen(false);
    setSelectedDevice(null);
  }, []);

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<unknown>, device: Device) => {
      setSelectedDevice(device);
      setDetailsModalOpen(true);
    },
    [],
  );

  const handleEditModalClose = useCallback(() => {
    setEditModalOpen(false);
    setSelectedDevice(null);
  }, []);

  const handleSaveAlertSettings = useCallback(
    async (deviceId: string, alarmSettings: { enabled: boolean; usersList: string[] }) => {
      try {
        await updateDeviceAlertSettings({ deviceId, alarmSettings }).unwrap();
        showSuccess(t('pages.alertSettings.saveSuccess'));
      } catch (error: any) {
        showError(error?.data?.message || t('pages.alertSettings.saveError'));
        throw error; // Re-throw to let the modal handle it
      }
    },
    [updateDeviceAlertSettings, showSuccess, showError, t],
  );

  // #endregion Event handlers

  // Cell renderer for alert settings table
  const renderCell = useCallback(
    (item: Device, column: ColumnDefinition<Device>) => {
      const columnId = column.id;
      switch (columnId) {
        case 'label':
          return item.label || '—';
        case 'name':
          return item.name;
        case 'customer': {
          const customerTitle = getCustomerTitle(item);
          return customerTitle ? (
            <Typography variant="body2">{customerTitle}</Typography>
          ) : (
            <Typography variant="body2" color="text.secondary">
              {t('common.unassigned')}
            </Typography>
          );
        }
        case 'alarmEnabled':
          return (
            <Chip
              label={item.alarmSettings?.enabled ? t('common.yes') : t('common.no')}
              color={item.alarmSettings?.enabled ? 'success' : 'default'}
              size="small"
            />
          );
        case 'users': {
          const usersList = item.alarmSettings?.usersList || [];
          const isExpanded = expandedUserRows.has(item.id);

          return (
            <CollapsibleUserList
              userIds={usersList}
              userIdToUserMap={userIdToUserMap}
              isExpanded={isExpanded}
              onToggle={() => handleToggleUserRowExpand(item.id)}
              showRoles={true}
              deviceCustomerId={item.customerId}
              currentUserCustomerId={user?.customerId}
            />
          );
        }
        default:
          return '—';
      }
    },
    [t, userIdToUserMap, getCustomerTitle, expandedUserRows, handleToggleUserRowExpand],
  );

  const getColumnLabel = useCallback(
    (columnId: string) => {
      return t(`pages.alertSettings.${columnId}`);
    },
    [t],
  );

  const showCheckbox = false; // No selection needed for this view

  return (
    <ErrorBoundary>
      <Box>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
          {t('pages.alertSettings.title')}
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
          {t('pages.alertSettings.subtitle')}
        </Typography>

        <Paper sx={{ width: '100%', mb: 2 }}>
          <DataTableToolbar
            searchPlaceholder={t('pages.alertSettings.searchDevices')}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            numSelected={0}
            showAddButton={false}
            filters={isTenantAdmin() ? [customerFilterDef] : []}
          />

          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead
                columns={alertSettingsColumns}
                showCheckbox={showCheckbox}
                numSelected={0}
                rowCount={devices.length}
                showActions={true}
                actionsLabel={t('common.actions')}
                getColumnLabel={getColumnLabel}
              />
              <DataTableBody
                data={devices}
                columns={alertSettingsColumns}
                showCheckbox={showCheckbox}
                selected={[]}
                onRowClick={handleRowClick}
                onRowMenuClick={handleRowMenuOpen}
                getItemId={(item) => item.id}
                renderCell={renderCell}
                showActions={true}
                isLoading={devicesLoading}
                isError={!!devicesError}
                loadingText={t('common.loading')}
                errorText={t('pages.alertSettings.loadError')}
                noDataText={t('pages.alertSettings.noDevicesFound')}
                totalColumns={alertSettingsColumns.length + (showCheckbox ? 1 : 0) + 1}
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

        <Menu anchorEl={rowMenuAnchor} open={Boolean(rowMenuAnchor)} onClose={handleRowMenuClose}>
          <MenuItem onClick={handleViewDetails}>
            <ListItemIcon>
              <VisibilityIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={t('common.viewDetails')} />
          </MenuItem>
          <MenuItem onClick={handleEditSettings}>
            <ListItemIcon>
              <EditIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={t('common.edit')} />
          </MenuItem>
        </Menu>

        <AlertSettingsDetailsModal
          open={detailsModalOpen}
          onClose={handleDetailsModalClose}
          device={selectedDevice}
          onSave={handleSaveAlertSettings}
        />

        <AlertSettingsEditModal
          open={editModalOpen}
          onClose={handleEditModalClose}
          device={selectedDevice}
          onSave={handleSaveAlertSettings}
        />
      </Box>
    </ErrorBoundary>
  );
};
