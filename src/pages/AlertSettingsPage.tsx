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
  IconButton,
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  Edit as EditIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useUpdateDeviceAlertSettingsMutation } from '../store/api';
import { useGetDevicesQuery, useGetUsersForDropdownQuery, useGetCustomersForDropdownQuery, customersApi } from '../store/api';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { formatRole } from '../utils/roleFormatUtils';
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
import { useAppSelector } from '../store';

// UserDropdownItem type matches the API response from useGetUsersForDropdownQuery
type UserDropdownItem = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
};

export const AlertSettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const { showError, showSuccess } = useNotification();
  const { isTenantAdmin } = useRoleUtils();
  const customers = useAppSelector((state) => state.customers.customers);
  const apiState = useAppSelector((state) => state.api);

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
      { id: 'alarmEnabled', label: t('pages.alertSettings.alarmEnabled'), sortable: false, numeric: false, disablePadding: false },
      { id: 'users', label: t('pages.alertSettings.users'), sortable: false, numeric: false, disablePadding: false }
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
    customerId: debouncedCustomerFilter
      ? debouncedCustomerFilter === 'unassigned'
        ? null
        : debouncedCustomerFilter
      : undefined,
  });

  // Extract devices and pagination info from API response
  const devices = useMemo(() => devicesData?.devices || [], [devicesData?.devices]);
  const totalElements = devicesData?.totalElements || 0;

  // Fetch all users for dropdown (gets all users without pagination)
  const { data: allUsers = [] } = useGetUsersForDropdownQuery();

  // Fetch tenant customers for TENANT_ADMIN users
  const { data: tenantCustomers } = useGetCustomersForDropdownQuery(undefined, {
    skip: !isTenantAdmin(), // Only fetch if user is TENANT_ADMIN
  });

  // Create a map of userId -> full user object
  const userIdToUserMap = useMemo(() => {
    const map = new Map<string, UserDropdownItem>();
    allUsers.forEach((user) => {
      map.set(user.id, user);
    });
    return map;
  }, [allUsers]);

  // Extract unique customer IDs from devices and create customer map from cache
  const customerMap = useMemo(() => {
    const map = new Map<string, { id: string; title: string; tenantId: string }>();
    
    if (!devices) return map;
    
    // Get unique customer IDs
    const uniqueCustomerIds = Array.from(
      new Set(devices.map((device) => device.customerId).filter((id): id is string => id !== null))
    );
    
    // Access cached customer data from RTK Query
    uniqueCustomerIds.forEach((customerId) => {
      const customerResult = customersApi.endpoints.getCustomerShortInfo.select(customerId)({ api: apiState });
      
      if (customerResult.data) {
        map.set(customerId, customerResult.data);
      }
    });
    
    return map;
  }, [devices, apiState]);

  // Helper function to get customer name
  const getCustomerTitle = useCallback(
    (device: Device) => {
      if (!device.customerId) return null;

      // Use cached customer data from RTK Query
      const customer = customerMap.get(device.customerId);
      if (customer) {
        return customer.title || t('common.untitledCustomer');
      }

      // Fallback to customers from Redux store
      const storeCustomer = customers.find((c) => c.id === device.customerId);
      return storeCustomer ? storeCustomer.title || t('common.untitledCustomer') : t('common.untitledCustomer');
    },
    [customerMap, customers, t]
  );

  // Reset pagination when search changes
  useEffect(() => {
    setPage(0);
  }, [debouncedSearchTerm, debouncedCustomerFilter]);

  // Create dropdown data for customers
  const availableCustomers = useMemo(() => {
    const customersMap = new Map<string, { id: string; title: string }>();

    // If user is TENANT_ADMIN and we have tenant customers data, use that
    if (isTenantAdmin() && tenantCustomers) {
      tenantCustomers.forEach((customer) => {
        customersMap.set(customer.id, {
          id: customer.id,
          title: customer.title,
        });
      });
    }
    // Always add/override with hydrated customer data from current devices
    devices.forEach((device) => {
      if (device.customerId) {
        const customer = customerMap.get(device.customerId);
        if (customer) {
          customersMap.set(customer.id, {
            id: customer.id,
            title: customer.title,
          });
        }
      }
    });

    return Array.from(customersMap.values());
  }, [devices, isTenantAdmin, tenantCustomers, customerMap]);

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
    [updateDeviceAlertSettings, showSuccess, showError, t]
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
          if (!item.alarmSettings?.usersList || item.alarmSettings.usersList.length === 0) {
            return <Typography color="text.secondary">—</Typography>;
          }
          const isExpanded = expandedUserRows.has(item.id);
          const usersList = item.alarmSettings.usersList;
          return (
            <Box>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                  cursor: 'pointer',
                  mb: isExpanded ? 0.5 : 0,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleUserRowExpand(item.id);
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  {usersList.length} {usersList.length === 1 ? t('common.userSingular') : t('common.usersPlural')}
                </Typography>
                <IconButton size="small" sx={{ p: 0 }}>
                  {isExpanded ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                </IconButton>
              </Box>
              {isExpanded && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                  {usersList.map((userId) => {
                    const user = userIdToUserMap.get(userId);
                    if (!user) {
                      return (
                        <Chip
                          key={userId}
                          label={userId}
                          size="small"
                          variant="outlined"
                        />
                      );
                    }
                    const fullName = `${user.firstName} ${user.lastName}`.trim();
                    const roleFormatted = formatRole(user.role, t);
                    const label = `${fullName || user.email} (${roleFormatted})`;
                    return (
                      <Chip
                        key={userId}
                        label={label}
                        size="small"
                        variant="outlined"
                      />
                    );
                  })}
                </Box>
              )}
            </Box>
          );
        }
        default:
          return '—';
      }
    },
    [t, userIdToUserMap, getCustomerTitle, expandedUserRows, handleToggleUserRowExpand]
  );

  const getColumnLabel = useCallback(
    (columnId: string) => {
      return t(`pages.alertSettings.${columnId}`);
    },
    [t]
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
          userIdToUserMap={userIdToUserMap}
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
