import React, { useCallback, useState, useEffect, useMemo } from 'react';
import {
  Typography,
  Box,
  Paper,
  Table,
  TableContainer,
  TablePagination,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  Delete as DeleteIcon,
  People as PeopleIcon,
  Sensors as SensorsIcon,
  Dashboard as DashboardIcon,
  Alarm as AlarmIcon,
  SendToMobile as DataForwardingIcon,
  Public as PublicIcon,
  Lock as PrivateIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CustomerDetailsModal } from '../components/customers/CustomerDetailsModal';
import { AddCustomerModal } from '../components/customers/AddCustomerModal';
import { DataForwardingModal } from '../components/customers/DataForwardingModal';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  customerColumns,
  useTableColumnLabels,
  createCustomerCellRenderer,
} from '../components/common/DataTable';
import { useNotification } from '../hooks/useNotification';
import { useRoleUtils } from '../hooks/useRole';
import { useApiErrorNotification } from '../hooks/useApiErrorNotification';
import {
  useGetCustomersQuery,
  useDeleteCustomerMutation,
  useSaveCustomerMutation,
  useUpdateCustomerMutation,
  useMakeCustomerDevicesPublicMutation,
} from '../store/api';
import type { Customer, CustomerCreateRequest } from '../types/customer';

export const CustomersPage: React.FC = () => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { handleError } = useApiErrorNotification('customer');
  const { getCustomerColumnLabel } = useTableColumnLabels();
  const navigate = useNavigate();
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [dataForwardingModalOpen, setDataForwardingModalOpen] = useState(false);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('customersPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
  const [makePublicConfirmOpen, setMakePublicConfirmOpen] = useState(false);
  const [makePrivateConfirmOpen, setMakePrivateConfirmOpen] = useState(false);
  const [bulkMakePublicConfirmOpen, setBulkMakePublicConfirmOpen] = useState(false);
  const [bulkMakePrivateConfirmOpen, setBulkMakePrivateConfirmOpen] = useState(false);
  const [customerForPublicAction, setCustomerForPublicAction] = useState<Customer | null>(null);

  // Debounce search term to avoid too many API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Reset search when filters change to avoid confusion
  useEffect(() => {
    setPage(0);
  }, [debouncedSearchTerm]);

  const {
    data: customersData,
    error: customersError,
    isLoading: customersLoading,
    refetch: refetchCustomers,
  } = useGetCustomersQuery({
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    textSearch: debouncedSearchTerm || undefined,
  });

  const [deleteCustomerMutation] = useDeleteCustomerMutation();
  const [saveCustomerMutation] = useSaveCustomerMutation();
  const [updateCustomerMutation] = useUpdateCustomerMutation();
  const [makeCustomerDevicesPublicMutation] = useMakeCustomerDevicesPublicMutation();

  // Extract customers and pagination info from API response
  const customers = useMemo(() => customersData?.customers || [], [customersData?.customers]);
  const totalElements = customersData?.totalElements || 0;

  // Pagination is handled by the API, no need for client-side slicing
  const paginatedCustomers = customers;

  // #region Event handlers

  const handleSelectAllClick = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.target.checked) {
        const newSelected = paginatedCustomers.map((customer) => customer.id);
        setSelected(newSelected);
        return;
      }
      setSelected([]);
    },
    [paginatedCustomers],
  );

  const handleCheckboxChange = useCallback(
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
    localStorage.setItem('customersPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  const handleCustomerClick = useCallback((customer: Customer) => {
    setSelectedCustomer(customer);
    setModalOpen(true);
  }, []);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setSelectedCustomer(null);
  }, []);

  const handleDeleteSelected = useCallback(() => {
    setBulkDeleteConfirmOpen(true);
  }, []);

  const handleBulkDeleteConfirm = useCallback(async () => {
    try {
      // TODO: Implement bulk delete API endpoint
      // For now, delete one by one
      const deletedCount = selected.length;
      await Promise.all(selected.map((customerId) => deleteCustomerMutation(customerId).unwrap()));

      setSelected([]);
      showSuccess(t('pages.customers.customersDeleted', { count: deletedCount }));
      setBulkDeleteConfirmOpen(false);
      refetchCustomers();
    } catch (error) {
      console.error('Failed to delete customers:', error);
      handleError(error);
    }
  }, [selected, showSuccess, handleError, deleteCustomerMutation, t, refetchCustomers]);

  const handleBulkDeleteCancel = useCallback(() => {
    setBulkDeleteConfirmOpen(false);
  }, []);

  const handleBulkMakePublic = useCallback(() => {
    setBulkMakePublicConfirmOpen(true);
  }, []);

  const handleBulkMakePrivate = useCallback(() => {
    setBulkMakePrivateConfirmOpen(true);
  }, []);

  const handleBulkMakePublicConfirm = useCallback(async () => {
    try {
      const results = await Promise.all(
        selected.map((customerId) =>
          makeCustomerDevicesPublicMutation({
            customerId,
            public: true,
          }).unwrap(),
        ),
      );
      const totalUpdated = results.reduce(
        (sum: number, result: { updatedCount: string }) => sum + parseInt(result.updatedCount, 10),
        0,
      );
      showSuccess(
        t('pages.customers.bulkDevicesPublicSuccess', {
          deviceCount: totalUpdated,
          customerCount: selected.length,
        }),
      );
      setSelected([]);
      refetchCustomers();
    } catch (error) {
      console.error('Failed to make devices public:', error);
      handleError(error);
    }
    setBulkMakePublicConfirmOpen(false);
  }, [selected, makeCustomerDevicesPublicMutation, showSuccess, handleError, t, refetchCustomers]);

  const handleBulkMakePrivateConfirm = useCallback(async () => {
    try {
      const results = await Promise.all(
        selected.map((customerId) =>
          makeCustomerDevicesPublicMutation({
            customerId,
            public: false,
          }).unwrap(),
        ),
      );
      const totalUpdated = results.reduce(
        (sum: number, result: { updatedCount: string }) => sum + parseInt(result.updatedCount, 10),
        0,
      );
      showSuccess(
        t('pages.customers.bulkDevicesPrivateSuccess', {
          deviceCount: totalUpdated,
          customerCount: selected.length,
        }),
      );
      setSelected([]);
      refetchCustomers();
    } catch (error) {
      console.error('Failed to make devices private:', error);
      handleError(error);
    }
    setBulkMakePrivateConfirmOpen(false);
  }, [selected, makeCustomerDevicesPublicMutation, showSuccess, handleError, t, refetchCustomers]);

  const handleBulkMakePublicCancel = useCallback(() => {
    setBulkMakePublicConfirmOpen(false);
  }, []);

  const handleBulkMakePrivateCancel = useCallback(() => {
    setBulkMakePrivateConfirmOpen(false);
  }, []);

  const handleAddCustomer = useCallback(() => {
    setAddModalOpen(true);
  }, []);

  const handleAddModalClose = useCallback(() => {
    setAddModalOpen(false);
  }, []);

  const handleRowMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>, customerId: string) => {
    event.stopPropagation();
    setRowMenuAnchor(event.currentTarget);
    setSelectedRowId(customerId);
  }, []);

  const handleRowMenuClose = useCallback(() => {
    setRowMenuAnchor(null);
    setSelectedRowId(null);
  }, []);

  const handleViewCustomer = useCallback(() => {
    if (selectedRowId) {
      const customer = customers.find((c) => c.id === selectedRowId);
      if (customer) {
        handleCustomerClick(customer);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, customers, handleCustomerClick, handleRowMenuClose]);

  const handleDeleteCustomer = useCallback(() => {
    if (selectedRowId) {
      const customer = customers.find((c) => c.id === selectedRowId);
      if (customer) {
        setCustomerToDelete(customer);
        setDeleteConfirmOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, customers, handleRowMenuClose]);

  const handleManageUsers = useCallback(() => {
    if (selectedRowId) {
      const customerId = selectedRowId;
      handleRowMenuClose();
      navigate(`/users?customerId=${customerId}`);
    }
  }, [selectedRowId, navigate, handleRowMenuClose]);

  const handleManageDevices = useCallback(() => {
    if (selectedRowId) {
      const customerId = selectedRowId;
      handleRowMenuClose();
      navigate(`/devices?customerId=${customerId}`);
    }
  }, [selectedRowId, navigate, handleRowMenuClose]);

  const handleManageDashboards = useCallback(() => {
    if (selectedRowId) {
      const customerId = selectedRowId;
      handleRowMenuClose();
      navigate(`/dashboards?customerId=${customerId}`);
    }
  }, [selectedRowId, navigate, handleRowMenuClose]);

  const handleShowAlarms = useCallback(() => {
    if (selectedRowId) {
      navigate(`/alarms?customerId=${selectedRowId}`);
    }
    handleRowMenuClose();
  }, [selectedRowId, navigate, handleRowMenuClose]);

  const handleDataForwarding = useCallback(() => {
    if (selectedRowId) {
      const customer = customers.find((c) => c.id === selectedRowId);
      if (customer) {
        setSelectedCustomer(customer);
        setDataForwardingModalOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, customers, handleRowMenuClose]);

  const handleDataForwardingModalClose = useCallback(() => {
    setDataForwardingModalOpen(false);
    setSelectedCustomer(null);
  }, []);

  const handleMakeDevicesPublic = useCallback(() => {
    if (selectedRowId) {
      const customer = customers.find((c) => c.id === selectedRowId);
      if (customer) {
        setCustomerForPublicAction(customer);
        setMakePublicConfirmOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, customers, handleRowMenuClose]);

  const handleMakeDevicesPrivate = useCallback(() => {
    if (selectedRowId) {
      const customer = customers.find((c) => c.id === selectedRowId);
      if (customer) {
        setCustomerForPublicAction(customer);
        setMakePrivateConfirmOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, customers, handleRowMenuClose]);

  const handleMakePublicConfirm = useCallback(async () => {
    if (customerForPublicAction) {
      try {
        const result = await makeCustomerDevicesPublicMutation({
          customerId: customerForPublicAction.id,
          public: true,
        }).unwrap();
        showSuccess(
          t('pages.customers.devicesPublicSuccess', {
            count: parseInt(result.updatedCount, 10),
            customer: customerForPublicAction.title,
          }),
        );
        refetchCustomers();
      } catch (error) {
        console.error('Failed to make devices public:', error);
        handleError(error);
      }
    }
    setMakePublicConfirmOpen(false);
    setCustomerForPublicAction(null);
  }, [customerForPublicAction, makeCustomerDevicesPublicMutation, showSuccess, handleError, t, refetchCustomers]);

  const handleMakePrivateConfirm = useCallback(async () => {
    if (customerForPublicAction) {
      try {
        const result = await makeCustomerDevicesPublicMutation({
          customerId: customerForPublicAction.id,
          public: false,
        }).unwrap();
        showSuccess(
          t('pages.customers.devicesPrivateSuccess', {
            count: parseInt(result.updatedCount, 10),
            customer: customerForPublicAction.title,
          }),
        );
        refetchCustomers();
      } catch (error) {
        console.error('Failed to make devices private:', error);
        handleError(error);
      }
    }
    setMakePrivateConfirmOpen(false);
    setCustomerForPublicAction(null);
  }, [customerForPublicAction, makeCustomerDevicesPublicMutation, showSuccess, handleError, t, refetchCustomers]);

  const handleMakePublicCancel = useCallback(() => {
    setMakePublicConfirmOpen(false);
    setCustomerForPublicAction(null);
  }, []);

  const handleMakePrivateCancel = useCallback(() => {
    setMakePrivateConfirmOpen(false);
    setCustomerForPublicAction(null);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (customerToDelete) {
      try {
        await deleteCustomerMutation(customerToDelete.id).unwrap();
        showSuccess(
          t('pages.customers.customerDeleted', { name: customerToDelete.title || customerToDelete.name || 'Untitled' }),
        );
        setCustomerToDelete(null);
        refetchCustomers();
      } catch (error) {
        console.error('Failed to delete customer:', error);
        handleError(error);
      }
    }
    setDeleteConfirmOpen(false);
  }, [customerToDelete, showSuccess, handleError, deleteCustomerMutation, t, refetchCustomers]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteConfirmOpen(false);
    setCustomerToDelete(null);
  }, []);

  const handleAddCustomerSave = useCallback(
    async (customerData: CustomerCreateRequest) => {
      try {
        await saveCustomerMutation(customerData).unwrap();
        setAddModalOpen(false);
        showSuccess(
          t('pages.customers.customerAdded', { name: customerData.title || customerData.name || 'Untitled' }),
        );
        refetchCustomers();
      } catch (error) {
        console.error('Failed to add customer:', error);
        showError(t('pages.customers.addError'));
      }
    },
    [saveCustomerMutation, showSuccess, showError, t, refetchCustomers],
  );

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<unknown>, customer: Customer) => {
      handleCustomerClick(customer);
    },
    [handleCustomerClick],
  );

  const handleEditCustomerSave = useCallback(
    async (customerData: { id: string } & Omit<Customer, 'id' | 'createdTime' | 'updatedTime' | 'searchText' | 'tenantId'>) => {
      try {
        const result = await updateCustomerMutation(customerData).unwrap();
        showSuccess(t('pages.customers.customerUpdated', { name: result.title }));
        
        // Update the selectedCustomer state with the new data to refresh the details modal
        if (selectedCustomer && selectedCustomer.id === result.id) {
          setSelectedCustomer(result);
        }
        
        refetchCustomers();
      } catch (error) {
        console.error('Failed to update customer:', error);
        handleError(error);
      }
    },
    [showSuccess, updateCustomerMutation, t, refetchCustomers, handleError, selectedCustomer, setSelectedCustomer],
  );

  // #endregion Event handlers

  // TODO: Move to utility
  const formatTimestamp = useCallback((timestamp: { seconds: number; nanoseconds: number } | string | number) => {
    try {
      // Handle Firestore timestamp format
      if (timestamp && typeof timestamp === 'object' && 'seconds' in timestamp) {
        return new Date(timestamp.seconds * 1000).toLocaleDateString();
      }
      // Handle ISO string format
      if (typeof timestamp === 'string') {
        return new Date(timestamp).toLocaleDateString();
      }
      // Handle number format (milliseconds)
      if (typeof timestamp === 'number') {
        return new Date(timestamp).toLocaleDateString();
      }
      return '—';
    } catch (error) {
      console.warn('Failed to format timestamp:', timestamp, error);
      return '—';
    }
  }, []);

  const { isTenantAdmin } = useRoleUtils();
  const showCheckbox = isTenantAdmin();

  // Check if user can manage data forwarding (TENANT_ADMIN or CUSTOMER_MANAGER)
  const { isTenantAdmin: isTenantAdminFn, isCustomerManager } = useRoleUtils();
  const canManageDataForwarding = isTenantAdminFn() || isCustomerManager();

  // Create cell renderer function
  const renderCustomerCell = createCustomerCellRenderer(formatTimestamp);

  return (
    <ErrorBoundary>
      <Box>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
          {t('pages.customers.title')}
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
          {t('pages.customers.subtitle')}
        </Typography>

        <Paper sx={{ width: '100%', mb: 2 }}>
          <DataTableToolbar
            searchPlaceholder={t('pages.customers.searchCustomers')}
            addButtonLabel={t('pages.customers.addCustomer')}
            deleteSelectedLabel={t('common.delete')}
            selectedLabel={t('pages.customers.selected')}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            numSelected={selected.length}
            onDeleteSelected={handleDeleteSelected}
            onAdd={handleAddCustomer}
            actions={
              selected.length > 0
                ? [
                    {
                      id: 'make-public',
                      label: '',
                      tooltip: t('pages.customers.makePublic'),
                      onClick: handleBulkMakePublic,
                      icon: <PublicIcon />,
                    },
                    {
                      id: 'make-private',
                      label: '',
                      tooltip: t('pages.customers.makePrivate'),
                      onClick: handleBulkMakePrivate,
                      icon: <PrivateIcon />,
                    },
                  ]
                : []
            }
          />
          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead<Customer>
                columns={customerColumns}
                numSelected={selected.length}
                onSelectAllClick={handleSelectAllClick}
                rowCount={paginatedCustomers.length}
                showCheckbox={showCheckbox}
                getColumnLabel={getCustomerColumnLabel}
                selectAllAriaLabel={t('pages.customers.selectAllCustomers')}
                actionsLabel={t('common.actions')}
              />
              <DataTableBody<Customer>
                data={paginatedCustomers}
                columns={customerColumns}
                showCheckbox={showCheckbox}
                selected={selected}
                onRowClick={handleRowClick}
                onCheckboxClick={handleCheckboxChange}
                onRowMenuClick={handleRowMenuOpen}
                getItemId={(customer) => customer.id}
                renderCell={renderCustomerCell}
                showActions={true}
                isLoading={customersLoading}
                isError={!!customersError}
                noDataText={t('pages.customers.noCustomersFound')}
              />
            </Table>
          </TableContainer>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25, 50]}
            component="div"
            count={totalElements}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage={t('pagination.rowsPerPage')}
            labelDisplayedRows={({ from, to, count }) =>
              t('pagination.displayedRows', { from, to, count: count !== -1 ? count : to })
            }
          />
        </Paper>

        <Menu anchorEl={rowMenuAnchor} open={Boolean(rowMenuAnchor)} onClose={handleRowMenuClose}>
          <MenuItem onClick={handleViewCustomer}>
            <ListItemIcon>
              <VisibilityIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.customers.viewCustomer')}</ListItemText>
          </MenuItem>
          <MenuItem onClick={handleManageUsers}>
            <ListItemIcon>
              <PeopleIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.customers.manageUsers')}</ListItemText>
          </MenuItem>
          <MenuItem onClick={handleManageDevices}>
            <ListItemIcon>
              <SensorsIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.customers.manageDevices')}</ListItemText>
          </MenuItem>
          <MenuItem onClick={handleManageDashboards}>
            <ListItemIcon>
              <DashboardIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.customers.manageDashboards')}</ListItemText>
          </MenuItem>
          <MenuItem onClick={handleShowAlarms}>
            <ListItemIcon>
              <AlarmIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.customers.showAlarms')}</ListItemText>
          </MenuItem>
          {canManageDataForwarding && (
            <MenuItem onClick={handleDataForwarding}>
              <ListItemIcon>
                <DataForwardingIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText>{t('pages.customers.dataForwarding.menuLabel')}</ListItemText>
            </MenuItem>
          )}
          <MenuItem onClick={handleMakeDevicesPublic}>
            <ListItemIcon>
              <PublicIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.customers.makeDevicesPublic')}</ListItemText>
          </MenuItem>
          <MenuItem onClick={handleMakeDevicesPrivate}>
            <ListItemIcon>
              <PrivateIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.customers.makeDevicesPrivate')}</ListItemText>
          </MenuItem>
          <MenuItem onClick={handleDeleteCustomer}>
            <ListItemIcon>
              <DeleteIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.customers.deleteCustomer')}</ListItemText>
          </MenuItem>
        </Menu>

        <CustomerDetailsModal
          open={modalOpen}
          onClose={handleModalClose}
          customer={selectedCustomer}
          onEdit={handleEditCustomerSave}
        />

        <AddCustomerModal open={addModalOpen} onClose={handleAddModalClose} onSave={handleAddCustomerSave} />

        <DataForwardingModal
          open={dataForwardingModalOpen}
          onClose={handleDataForwardingModalClose}
          customerId={selectedCustomer?.id || ''}
          customerName={selectedCustomer?.title || selectedCustomer?.name}
        />

        <ConfirmationDialog
          open={deleteConfirmOpen}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          title={t('pages.customers.deleteCustomer')}
          message={
            customerToDelete
              ? t('pages.customers.deleteConfirmMessage', {
                  name: customerToDelete.title || customerToDelete.name || 'Untitled Customer',
                })
              : ''
          }
          severity="error"
        />

        <ConfirmationDialog
          open={bulkDeleteConfirmOpen}
          onClose={handleBulkDeleteCancel}
          onConfirm={handleBulkDeleteConfirm}
          title={t('pages.customers.deleteSelectedCustomers')}
          message={
            selected.length > 0 ? t('pages.customers.deleteSelectedConfirmMessage', { count: selected.length }) : ''
          }
          severity="error"
        />

        {/* Single customer make devices public dialog */}
        <ConfirmationDialog
          open={makePublicConfirmOpen}
          onClose={handleMakePublicCancel}
          onConfirm={handleMakePublicConfirm}
          title={t('pages.customers.makeDevicesPublicTitle')}
          message={
            customerForPublicAction
              ? t('pages.customers.makeDevicesPublicConfirm', {
                  customer: customerForPublicAction.title || customerForPublicAction.name || 'Untitled Customer',
                })
              : ''
          }
          severity="warning"
          confirmText={t('common.confirm')}
        />

        {/* Single customer make devices private dialog */}
        <ConfirmationDialog
          open={makePrivateConfirmOpen}
          onClose={handleMakePrivateCancel}
          onConfirm={handleMakePrivateConfirm}
          title={t('pages.customers.makeDevicesPrivateTitle')}
          message={
            customerForPublicAction
              ? t('pages.customers.makeDevicesPrivateConfirm', {
                  customer: customerForPublicAction.title || customerForPublicAction.name || 'Untitled Customer',
                })
              : ''
          }
          severity="warning"
          confirmText={t('common.confirm')}
        />

        {/* Bulk make devices public dialog */}
        <ConfirmationDialog
          open={bulkMakePublicConfirmOpen}
          onClose={handleBulkMakePublicCancel}
          onConfirm={handleBulkMakePublicConfirm}
          title={t('pages.customers.bulkMakeDevicesPublicTitle')}
          message={
            selected.length > 0
              ? t('pages.customers.bulkMakeDevicesPublicConfirm', { count: selected.length })
              : ''
          }
          severity="warning"
          confirmText={t('common.confirm')}
        />

        {/* Bulk make devices private dialog */}
        <ConfirmationDialog
          open={bulkMakePrivateConfirmOpen}
          onClose={handleBulkMakePrivateCancel}
          onConfirm={handleBulkMakePrivateConfirm}
          title={t('pages.customers.bulkMakeDevicesPrivateTitle')}
          message={
            selected.length > 0
              ? t('pages.customers.bulkMakeDevicesPrivateConfirm', { count: selected.length })
              : ''
          }
          severity="warning"
          confirmText={t('common.confirm')}
        />
      </Box>
    </ErrorBoundary>
  );
};
