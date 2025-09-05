import React, { useCallback, useState, useEffect, useMemo } from 'react';
import {
  Typography,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Checkbox,
  IconButton,
  Toolbar,
  Chip,
  TextField,
  InputAdornment,
  Menu,
  MenuItem,
  Tooltip,
  alpha,
  FormControl,
  InputLabel,
  Select,
  type SelectChangeEvent,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  MoreVert as MoreVertIcon,
  Visibility as ViewIcon,
  PersonAdd as AssignIcon,
  PersonRemove as UnassignIcon,
  VpnKey as CredentialsIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { DeviceDetailsModal } from '../components/devices/DeviceDetailsModal';
import { AddDeviceModal } from '../components/devices/AddDeviceModal';
import { AssignCustomerModal } from '../components/devices/AssignCustomerModal';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { useNotification } from '../hooks/useNotification';
import { useAppSelector } from '../store';
import {
  useDevicesWithCustomers,
  useDeleteDeviceMutation,
  useUnassignDeviceFromCustomerMutation,
  useGetTenantCustomersQuery,
  useGetDeviceProfilesQuery,
} from '../store/api';
import type { Device } from '../types/device';
import { useRoleUtils } from '../hooks/useRole';

interface HeadCell {
  disablePadding: boolean;
  id: keyof Device | 'tenant' | 'customer' | 'deviceProfile';
  numeric: boolean;
}

const headCells: readonly HeadCell[] = [
  { id: 'name', numeric: false, disablePadding: false },
  { id: 'label', numeric: false, disablePadding: false },
  { id: 'additionalInfo', numeric: false, disablePadding: false },
  { id: 'type', numeric: false, disablePadding: false },
  { id: 'deviceProfile', numeric: false, disablePadding: false },
  { id: 'customer', numeric: false, disablePadding: false },
  { id: 'createdTime', numeric: false, disablePadding: false },
  { id: 'updatedTime', numeric: false, disablePadding: false },
];

interface EnhancedTableProps {
  numSelected: number;
  onSelectAllClick: (event: React.ChangeEvent<HTMLInputElement>) => void;
  rowCount: number;
}

function EnhancedTableHead(props: EnhancedTableProps & { showCheckbox: boolean }) {
  const { onSelectAllClick, numSelected, rowCount, showCheckbox } = props;
  const { t } = useTranslation();

  const getHeaderLabel = (headCell: HeadCell) => {
    switch (headCell.id) {
      case 'name':
        return t('pages.devices.name');
      case 'label':
        return t('pages.devices.label');
      case 'additionalInfo':
        return t('pages.devices.additionalInfo');
      case 'type':
        return t('pages.devices.type');
      case 'deviceProfile':
        return t('pages.devices.profile');
      case 'customer':
        return t('pages.devices.customer');
      case 'createdTime':
        return t('pages.devices.createdTime');
      case 'updatedTime':
        return t('pages.devices.lastUpdated');
      default:
        return '####';
    }
  };

  return (
    <TableHead>
      <TableRow>
        {showCheckbox && (
          <TableCell padding="checkbox">
            <Checkbox
              color="primary"
              indeterminate={numSelected > 0 && numSelected < rowCount}
              checked={rowCount > 0 && numSelected === rowCount}
              onChange={onSelectAllClick}
              inputProps={{
                'aria-label': t('pages.devices.selectAllDevices'),
              }}
            />
          </TableCell>
        )}
        {headCells.map((headCell) => (
          <TableCell
            key={headCell.id}
            align={headCell.numeric ? 'right' : 'left'}
            padding={headCell.disablePadding ? 'none' : 'normal'}
          >
            {getHeaderLabel(headCell)}
          </TableCell>
        ))}
        <TableCell align="right">{t('pages.devices.actions')}</TableCell>
      </TableRow>
    </TableHead>
  );
}

interface EnhancedTableToolbarProps {
  numSelected: number;
  onDeleteSelected: () => void;
  onAddDevice: () => void;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  customerFilter: string;
  onCustomerFilterChange: (value: string) => void;
  availableCustomers: Array<{ id: string; title: string }>;
  showAddButton?: boolean;
}

function EnhancedTableToolbar(props: EnhancedTableToolbarProps) {
  const { 
    numSelected, 
    onDeleteSelected, 
    onAddDevice, 
    searchTerm, 
    onSearchChange, 
    customerFilter, 
    onCustomerFilterChange, 
    availableCustomers, 
    showAddButton 
  } = props;
  const { t } = useTranslation();

  return (
    <Toolbar
      sx={{
        pl: { sm: 2 },
        pt: 2,
        pr: 2,
        pb: 2,
        ...(numSelected > 0 && {
          bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.action.activatedOpacity),
        }),
      }}
    >
      {numSelected > 0 ? (
        <Typography sx={{ flex: '1 1 100%' }} color="inherit" variant="subtitle1" component="div">
          {numSelected} {t('pages.devices.selected')}
        </Typography>
      ) : (
        <>
          {/* Desktop layout: All on one line */}
          <Box 
            sx={{ 
              flex: '1 1 100%',
              display: { xs: 'none', sm: 'flex' },
              alignItems: 'center',
              gap: 1
            }}
          >
            <TextField
              size="small"
              placeholder={t('pages.devices.searchDevices')}
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
              sx={{ minWidth: 200 }}
            />
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel id="customer-filter-label">{t('common.filterByCustomer')}</InputLabel>
              <Select
                labelId="customer-filter-label"
                value={customerFilter}
                label={t('common.filterByCustomer')}
                onChange={(e: SelectChangeEvent) => onCustomerFilterChange(e.target.value)}
              >
                <MenuItem value="">{t('common.allCustomers')}</MenuItem>
                {availableCustomers.map((customer) => (
                  <MenuItem key={customer.id} value={customer.id}>
                    {customer.title}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          {/* Mobile layout: Search + Add on first line, Customer filter on second line */}
          <Box sx={{ flex: '1 1 100%', display: { xs: 'block', sm: 'none' } }}>
            {/* First row: Search + Add button */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <TextField
                size="small"
                placeholder={t('pages.devices.searchDevices')}
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                }}
                sx={{ flex: 1 }}
              />
              {showAddButton && (
                <Tooltip title={t('pages.devices.addDevice')}>
                  <IconButton
                    onClick={onAddDevice}
                    size="small"
                    sx={{
                      color: 'action.disabled',
                      flexShrink: 0,
                      '&:hover': {
                        backgroundColor: 'primary.light',
                        color: 'white',
                      },
                    }}
                  >
                    <AddIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
            
            {/* Second row: Customer filter */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <FormControl size="small" sx={{ flex: 1 }}>
                <InputLabel id="customer-filter-label-mobile">{t('common.filterByCustomer')}</InputLabel>
                <Select
                  labelId="customer-filter-label-mobile"
                  value={customerFilter}
                  label={t('common.filterByCustomer')}
                  onChange={(e: SelectChangeEvent) => onCustomerFilterChange(e.target.value)}
                >
                  <MenuItem value="">{t('common.allCustomers')}</MenuItem>
                  {availableCustomers.map((customer) => (
                    <MenuItem key={customer.id} value={customer.id}>
                      {customer.title}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              {/* Invisible spacer to match Add button width */}
              <Box sx={{ width: 30, height: 40 }} />
            </Box>
          </Box>
        </>
      )}

      {/* Add button for desktop (right-aligned) */}
      {numSelected === 0 && (
        <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1 }}>
          {showAddButton && (
            <Tooltip title={t('pages.devices.addDevice')}>
              <IconButton
                onClick={onAddDevice}
                size="small"
                sx={{
                  color: 'action.disabled',
                  flexShrink: 0,
                  '&:hover': {
                    backgroundColor: 'primary.light',
                    color: 'white',
                  },
                }}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      )}

      {/* Delete button for selected items */}
      {numSelected > 0 && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Tooltip title={t('pages.devices.deleteSelected')}>
            <IconButton onClick={onDeleteSelected}>
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </Box>
      )}
    </Toolbar>
  );
}

export const DevicesPage: React.FC = () => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const customers = useAppSelector((state) => state.customers.customers);
  const [searchParams, setSearchParams] = useSearchParams();
  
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
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deviceToDelete, setDeviceToDelete] = useState<Device | null>(null);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
  const [assignCustomerModalOpen, setAssignCustomerModalOpen] = useState(false);
  const [unassignConfirmOpen, setUnassignConfirmOpen] = useState(false);
  const [deviceToAssign, setDeviceToAssign] = useState<Device | null>(null);
  const [deviceToUnassign, setDeviceToUnassign] = useState<Device | null>(null);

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

  // Reset page when filters change to avoid confusion
  useEffect(() => {
    setPage(0);
  }, [debouncedSearchTerm, debouncedCustomerFilter]);

  const {
    data: devicesData,
    error: devicesError,
    isLoading: devicesLoading,
    refetch: refetchDevices,
  } = useDevicesWithCustomers({
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    textSearch: debouncedSearchTerm || undefined,
    customerId: debouncedCustomerFilter || undefined,
  });

  const [deleteDeviceMutation] = useDeleteDeviceMutation();
  const [unassignDeviceFromCustomer] = useUnassignDeviceFromCustomerMutation();

  // Extract devices and pagination info from API response
  const devices = useMemo(() => devicesData?.devices || [], [devicesData?.devices]);
  const totalElements = devicesData?.totalElements || 0;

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

  // Event handlers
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

  const handleDeviceClick = useCallback((device: Device) => {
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
        handleDeviceClick(device);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, devices, handleDeviceClick, handleRowMenuClose]);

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

  const isSelected = useCallback((id: string) => selected.indexOf(id) !== -1, [selected]);

  const formatTimestamp = useCallback((timestamp: { seconds: number; nanoseconds: number }) => {
    return new Date(timestamp.seconds * 1000).toLocaleDateString();
  }, []);

  const { isTenantAdmin, isCustomerUser, canManageCustomers } = useRoleUtils();
  const showCheckbox = isTenantAdmin();

  // Fetch tenant customers for TENANT_ADMIN users
  const { data: tenantCustomers } = useGetTenantCustomersQuery(undefined, {
    skip: !canManageCustomers, // Only fetch if user can manage customers
  });

  // Fetch device profiles for users with appropriate permissions
  const { data: deviceProfiles } = useGetDeviceProfilesQuery(undefined, {
    skip: !(isTenantAdmin() || isCustomerUser()), // Only fetch if user is TENANT_ADMIN or CUSTOMER_USER
  });

  // Create dropdown data for device profiles
  // Use device profiles API data, fallback to hydrated device data
  const availableDeviceProfiles = React.useMemo(() => {
    const profilesMap = new Map<string, { id: string; name: string }>();

    // If we have device profiles from API, use those first
    if (deviceProfiles) {
      deviceProfiles.forEach((profile) => {
        profilesMap.set(profile.id, {
          id: profile.id,
          name: profile.name,
        });
      });
    }

    // Add/override with hydrated device profile data from current devices
    devices.forEach((device) => {
      if (device.deviceProfile) {
        profilesMap.set(device.deviceProfile.id, {
          id: device.deviceProfile.id,
          name: device.deviceProfile.name,
        });
      }
    });

    return Array.from(profilesMap.values());
  }, [devices, deviceProfiles]);

  // Create dropdown data for customers
  // Use tenant customers API for TENANT_ADMIN, fallback to combined sources for others
  const availableCustomers = React.useMemo(() => {
    const customersMap = new Map<string, { id: string; title: string }>();

    // If user can manage customers and we have tenant customers data, use that
    if (canManageCustomers && tenantCustomers) {
      tenantCustomers.forEach((customer) => {
        customersMap.set(customer.id, {
          id: customer.id,
          title: customer.title,
        });
      });
    } 
    // Always add/override with hydrated customer data from current devices
    devices.forEach((device) => {
      if (device.customer) {
        customersMap.set(device.customer.id, {
          id: device.customer.id,
          title: device.customer.title,
        });
      }
    });

    return Array.from(customersMap.values());
  }, [customers, devices, canManageCustomers, tenantCustomers]);

  // Get the currently selected device for menu actions
  const currentSelectedDevice = useMemo(() => {
    if (!selectedRowId) return null;
    return devices.find((device) => device.id === selectedRowId) || null;
  }, [selectedRowId, devices]);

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
          <EnhancedTableToolbar
            numSelected={selected.length}
            onDeleteSelected={handleDeleteSelected}
            onAddDevice={handleAddDevice}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            customerFilter={customerFilter}
            onCustomerFilterChange={handleCustomerFilterChange}
            availableCustomers={availableCustomers}
            showAddButton={isTenantAdmin()}
          />

          {devicesLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <Typography>{t('common.loading')}</Typography>
            </Box>
          ) : devicesError ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <Typography color="error">{t('pages.devices.loadingError')}</Typography>
            </Box>
          ) : (
            <>
              <TableContainer>
                <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
                  <EnhancedTableHead
                    numSelected={selected.length}
                    onSelectAllClick={handleSelectAllClick}
                    rowCount={paginatedDevices.length}
                    showCheckbox={showCheckbox}
                  />
                  <TableBody>
                    {paginatedDevices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={showCheckbox ? 8 : 7} align="center" sx={{ py: 4 }}>
                          <Typography color="text.secondary">{t('common.noDataFound')}</Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedDevices.map((device, index) => {
                        const isItemSelected = isSelected(device.id);
                        const labelId = `enhanced-table-checkbox-${index}`;

                        return (
                          <TableRow
                            hover
                            role="checkbox"
                            aria-checked={isItemSelected}
                            tabIndex={-1}
                            key={device.id}
                            selected={isItemSelected}
                            sx={{ cursor: 'pointer' }}
                          >
                            {showCheckbox && (
                              <TableCell padding="checkbox">
                                <Checkbox
                                  color="primary"
                                  checked={isItemSelected}
                                  inputProps={{
                                    'aria-labelledby': labelId,
                                  }}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    handleClick(event, device.id);
                                  }}
                                />
                              </TableCell>
                            )}
                            <TableCell component="th" id={labelId} scope="row">
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Box>
                                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                    {device.name}
                                  </Typography>
                                </Box>
                              </Box>
                            </TableCell>
                            <TableCell>{device.label || '—'}</TableCell>
                            <TableCell>{device.additionalInfo || '—'}</TableCell>
                            <TableCell>
                              {device.type ? (
                                <Chip
                                  label={device.type}
                                  size="small"
                                  variant="outlined"
                                  sx={{ textTransform: 'capitalize' }}
                                />
                              ) : (
                                '—'
                              )}
                            </TableCell>
                            <TableCell>{getDeviceProfileName(device)}</TableCell>
                            <TableCell>{getCustomerTitle(device) || '—'}</TableCell>
                            <TableCell>{formatTimestamp(device.createdTime)}</TableCell>
                            <TableCell>{formatTimestamp(device.updatedTime)}</TableCell>
                            <TableCell align="right">
                              <IconButton size="small" onClick={(event) => handleRowMenuOpen(event, device.id)}>
                                <MoreVertIcon />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
              <TablePagination
                rowsPerPageOptions={[5, 10, 25]}
                component="div"
                count={totalElements}
                rowsPerPage={rowsPerPage}
                page={page}
                onPageChange={handleChangePage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                labelRowsPerPage={t('pagination.rowsPerPage')}
                labelDisplayedRows={({ from, to, count }) => t('pagination.displayedRows', { from, to, count })}
              />
            </>
          )}
        </Paper>

        <Menu anchorEl={rowMenuAnchor} open={Boolean(rowMenuAnchor)} onClose={handleRowMenuClose}>
          {[
            // View Details - Available to all roles
            <MenuItem key="view" onClick={handleViewDevice}>
              <ViewIcon fontSize="small" sx={{ mr: 1 }} />
              {t('common.viewDetails')}
            </MenuItem>,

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
                  // Manage Credentials
                  <MenuItem key="credentials" disabled sx={{ color: 'text.disabled' }}>
                    <CredentialsIcon fontSize="small" sx={{ mr: 1 }} />
                    {t('common.manageCredentials')}
                  </MenuItem>,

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
      </Box>
    </ErrorBoundary>
  );
};
