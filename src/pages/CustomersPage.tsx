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
  TableRow,
  TablePagination,
  IconButton,
  Toolbar,
  alpha,
  TextField,
  InputAdornment,
  CircularProgress,
  Checkbox,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  MoreVert as MoreVertIcon,
  Visibility as VisibilityIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { CustomerDetailsModal } from '../components/customers/CustomerDetailsModal';
import { AddCustomerModal } from '../components/customers/AddCustomerModal';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { useNotification } from '../hooks/useNotification';
import { useRoleUtils } from '../hooks/useRole';
import { useGetCustomersQuery, useDeleteCustomerMutation, useSaveCustomerMutation } from '../store/api';
import { useGetTenantsQuery } from '../store/api';
import type { Customer } from '../types/customer';

// Define table head cells for customers
interface HeadCell {
  disablePadding: boolean;
  id: keyof Customer | 'tenant';
  numeric: boolean;
}

const headCells: readonly HeadCell[] = [
  { id: 'title', numeric: false, disablePadding: false },
  { id: 'name', numeric: false, disablePadding: false },
  { id: 'email', numeric: false, disablePadding: false },
  { id: 'phone', numeric: false, disablePadding: false },
  { id: 'city', numeric: false, disablePadding: false },
  { id: 'country', numeric: false, disablePadding: false },
  { id: 'createdTime', numeric: false, disablePadding: false },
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
      case 'title': return t('pages.customers.title');
      case 'name': return t('pages.customers.name');
      case 'email': return t('pages.customers.email');
      case 'phone': return t('pages.customers.phone');
      case 'city': return t('pages.customers.city');
      case 'country': return t('pages.customers.country');
      case 'createdTime': return t('pages.customers.createdTime');
      default: return '####';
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
                'aria-label': 'select all customers',
              }}
            />
          </TableCell>
        )}
        {headCells.map((headCell) => (
          <TableCell key={headCell.id} align={headCell.numeric ? 'right' : 'left'} padding={headCell.disablePadding ? 'none' : 'normal'}>
            {getHeaderLabel(headCell)}
          </TableCell>
        ))}
        <TableCell align="right">Actions</TableCell>
      </TableRow>
    </TableHead>
  );
}

interface EnhancedTableToolbarProps {
  numSelected: number;
  onDeleteSelected: () => void;
  onAddCustomer: () => void;
  searchTerm: string;
  onSearchChange: (value: string) => void;
}

function EnhancedTableToolbar(props: EnhancedTableToolbarProps) {
  const {
    numSelected,
    onDeleteSelected,
    onAddCustomer,
    searchTerm,
    onSearchChange,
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
          {numSelected} {t('pages.customers.selected')}
        </Typography>
      ) : (
        <Box sx={{ flex: '1 1 100%', display: 'flex', alignItems: 'center', gap: 1 }}>
          <TextField
            size="small"
            placeholder={t('pages.customers.searchCustomers')}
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
        </Box>
      )}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {numSelected === 0 && (
          <IconButton
            onClick={onAddCustomer}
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
        )}

        {numSelected > 0 && (
          <IconButton onClick={onDeleteSelected}>
            <DeleteIcon />
          </IconButton>
        )}
      </Box>
    </Toolbar>
  );
}

export const CustomersPage: React.FC = () => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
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

  // Extract customers and pagination info from API response
  const customers = useMemo(() => customersData?.customers || [], [customersData?.customers]);
  const totalElements = customersData?.totalElements || 0;

  // Pagination is handled by the API, no need for client-side slicing
  const paginatedCustomers = customers;

  // Event handlers
  const handleSelectAllClick = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      const newSelected = paginatedCustomers.map((customer) => customer.id);
      setSelected(newSelected);
      return;
    }
    setSelected([]);
  }, [paginatedCustomers]);

  const handleCheckboxChange = useCallback((_event: React.ChangeEvent<HTMLInputElement>, id: string) => {
    const selectedIndex = selected.indexOf(id);
    let newSelected: readonly string[] = [];

    if (selectedIndex === -1) {
      newSelected = newSelected.concat(selected, id);
    } else if (selectedIndex === 0) {
      newSelected = newSelected.concat(selected.slice(1));
    } else if (selectedIndex === selected.length - 1) {
      newSelected = newSelected.concat(selected.slice(0, -1));
    } else if (selectedIndex > 0) {
      newSelected = newSelected.concat(
        selected.slice(0, selectedIndex),
        selected.slice(selectedIndex + 1),
      );
    }
    setSelected(newSelected);
  }, [selected]);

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
      await Promise.all(selected.map(customerId => deleteCustomerMutation(customerId).unwrap()));
      
      setSelected([]);
      showSuccess(t('pages.customers.customersDeleted', { count: deletedCount }));
      setBulkDeleteConfirmOpen(false);
      refetchCustomers();
    } catch (error) {
      console.error('Failed to delete customers:', error);
      showError(t('pages.customers.deleteError'));
    }
  }, [selected, showSuccess, showError, deleteCustomerMutation, t, refetchCustomers]);

  const handleBulkDeleteCancel = useCallback(() => {
    setBulkDeleteConfirmOpen(false);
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
      const customer = customers.find(c => c.id === selectedRowId);
      if (customer) {
        handleCustomerClick(customer);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, customers, handleCustomerClick, handleRowMenuClose]);

  const handleDeleteCustomer = useCallback(() => {
    if (selectedRowId) {
      const customer = customers.find(c => c.id === selectedRowId);
      if (customer) {
        setCustomerToDelete(customer);
        setDeleteConfirmOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, customers, handleRowMenuClose]);

  const handleDeleteConfirm = useCallback(async () => {
    if (customerToDelete) {
      try {
        await deleteCustomerMutation(customerToDelete.id).unwrap();
        showSuccess(t('pages.customers.customerDeleted', { name: customerToDelete.title || customerToDelete.name || 'Untitled' }));
        setCustomerToDelete(null);
        refetchCustomers();
      } catch (error) {
        console.error('Failed to delete customer:', error);
        showError(t('pages.customers.deleteError'));
      }
    }
    setDeleteConfirmOpen(false);
  }, [customerToDelete, showSuccess, showError, deleteCustomerMutation, t, refetchCustomers]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteConfirmOpen(false);
    setCustomerToDelete(null);
  }, []);

  const handleAddCustomerSave = useCallback(async (customerData: Omit<Customer, 'id' | 'createdTime' | 'searchText' | 'updatedTime'>) => {
    try {
      await saveCustomerMutation(customerData).unwrap();
      setAddModalOpen(false);
      showSuccess(t('pages.customers.customerAdded', { name: customerData.title || customerData.name || 'Untitled' }));
      refetchCustomers();
    } catch (error) {
      console.error('Failed to add customer:', error);
      showError(t('pages.customers.addError'));
    }
  }, [saveCustomerMutation, showSuccess, showError, t, refetchCustomers]);

  const isSelected = useCallback((id: string) => selected.indexOf(id) !== -1, [selected]);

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

  const { isTenantAdmin, isSysAdmin, tenantId } = useRoleUtils();
  const showCheckbox = isTenantAdmin();

  // Fetch tenants for the add modal (only for SYS_ADMIN)
  const {
    data: tenants,
  } = useGetTenantsQuery(undefined, { skip: !isSysAdmin() });

  // Create a list of available tenants for the add modal
  const availableTenants = useMemo(() => 
    tenants?.map(tenant => ({
      id: tenant.id,
      title: tenant.title,
    })) || [],
    [tenants]
  );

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
          <EnhancedTableToolbar
            numSelected={selected.length}
            onDeleteSelected={handleDeleteSelected}
            onAddCustomer={handleAddCustomer}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
          />
          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="medium">
              <EnhancedTableHead
                numSelected={selected.length}
                onSelectAllClick={handleSelectAllClick}
                rowCount={paginatedCustomers.length}
                showCheckbox={showCheckbox}
              />
              <TableBody>
                {customersLoading ? (
                  <TableRow>
                    <TableCell colSpan={showCheckbox ? headCells.length + 2 : headCells.length + 1} align="center">
                      <CircularProgress />
                    </TableCell>
                  </TableRow>
                ) : customersError ? (
                  <TableRow>
                    <TableCell colSpan={showCheckbox ? headCells.length + 2 : headCells.length + 1} align="center">
                      <Typography color="error">
                        {t('pages.customers.loadError')}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : paginatedCustomers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={showCheckbox ? headCells.length + 2 : headCells.length + 1} align="center">
                      <Typography color="text.secondary">
                        {searchTerm ? t('pages.customers.noCustomersFound') : t('pages.customers.noCustomersMessage')}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedCustomers.map((customer) => {
                    const isItemSelected = isSelected(customer.id);
                    const labelId = `enhanced-table-checkbox-${customer.id}`;

                    return (
                      <TableRow
                        hover
                        role="checkbox"
                        aria-checked={isItemSelected}
                        tabIndex={-1}
                        key={customer.id}
                        selected={isItemSelected}
                      >
                        {showCheckbox && (
                          <TableCell padding="checkbox">
                            <Checkbox
                              color="primary"
                              checked={isItemSelected}
                              onChange={(event) => handleCheckboxChange(event, customer.id)}
                              inputProps={{
                                'aria-labelledby': labelId,
                              }}
                            />
                          </TableCell>
                        )}
                        <TableCell
                          component="th"
                          id={labelId}
                          scope="row"
                          padding="normal"
                        >
                          {customer.title || '—'}
                        </TableCell>
                        <TableCell>{customer.name || '—'}</TableCell>
                        <TableCell>{customer.email || '—'}</TableCell>
                        <TableCell>{customer.phone || '—'}</TableCell>
                        <TableCell>{customer.city || '—'}</TableCell>
                        <TableCell>{customer.country || '—'}</TableCell>
                        <TableCell>{formatTimestamp(customer.createdTime)}</TableCell>
                        <TableCell align="right">
                          <IconButton
                            size="small"
                            onClick={(event) => handleRowMenuOpen(event, customer.id)}
                          >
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
            rowsPerPageOptions={[5, 10, 25, 50]}
            component="div"
            count={totalElements}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>

        <Menu
          anchorEl={rowMenuAnchor}
          open={Boolean(rowMenuAnchor)}
          onClose={handleRowMenuClose}
        >
          <MenuItem onClick={handleViewCustomer}>
            <ListItemIcon>
              <VisibilityIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.customers.viewCustomer')}</ListItemText>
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
        />

        <AddCustomerModal
          open={addModalOpen}
          onClose={handleAddModalClose}
          onSave={handleAddCustomerSave}
          availableTenants={availableTenants}
          userRole={isSysAdmin() ? 'SYS_ADMIN' : 'TENANT_ADMIN'}
          userTenantId={tenantId}
        />

        <ConfirmationDialog
          open={deleteConfirmOpen}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          title={t('pages.customers.deleteCustomer')}
          message={customerToDelete ? t('pages.customers.deleteConfirmMessage', { name: customerToDelete.title || customerToDelete.name || 'Untitled Customer' }) : ''}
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
      </Box>
    </ErrorBoundary>
  );
};
