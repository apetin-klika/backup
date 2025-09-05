import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Checkbox,
  IconButton,
  Typography,
  Toolbar,
  alpha,
  Menu,
  MenuItem,
  TextField,
  InputAdornment,
  Tooltip,
  FormControl,
  InputLabel,
  Select,
  type SelectChangeEvent,
} from '@mui/material';
import {
  Search as SearchIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  MoreVert as MoreVertIcon,
  Visibility as VisibilityIcon,
} from '@mui/icons-material';
import { useSearchParams } from 'react-router-dom';
import { useGetUsersQuery, useDeleteUserMutation, useGetCustomersQuery } from '../store/api';
import { useNotification } from '../hooks/useNotification';
import { useRoleUtils } from '../hooks/useRole';
import { useAppSelector } from '../store';
import { ConfirmationDialog, ErrorBoundary } from '../components/common';
import { AddUserModal } from '../components/users/AddUserModal';
import { UserDetailsModal } from '../components/users/UserDetailsModal';
import type { User } from '../types/user';

interface HeadCell {
  disablePadding: boolean;
  id: keyof User | 'customer';
  numeric: boolean;
}

const headCells: readonly HeadCell[] = [
  { id: 'firstName', numeric: false, disablePadding: false },
  { id: 'lastName', numeric: false, disablePadding: false },
  { id: 'email', numeric: false, disablePadding: false },
  { id: 'role', numeric: false, disablePadding: false },
  { id: 'customer', numeric: false, disablePadding: false },
  { id: 'phone', numeric: false, disablePadding: false },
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
      case 'firstName':
        return t('pages.users.table.firstName');
      case 'lastName':
        return t('pages.users.table.lastName');
      case 'email':
        return t('pages.users.table.email');
      case 'role':
        return t('pages.users.table.role');
      case 'customer':
        return t('pages.users.table.customer');
      case 'phone':
        return t('pages.users.table.phone');
      case 'createdTime':
        return t('common.createdTime');
      default:
        return headCell.id;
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
                'aria-label': 'select all users',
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
        <TableCell align="center">{t('common.actions')}</TableCell>
      </TableRow>
    </TableHead>
  );
}

interface EnhancedTableToolbarProps {
  numSelected: number;
  onDeleteSelected: () => void;
  onAddUser: () => void;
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
    onAddUser, 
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
          bgcolor: (theme) =>
            alpha(theme.palette.primary.main, theme.palette.action.activatedOpacity),
        }),
      }}
    >
      {numSelected > 0 ? (
        <Typography
          sx={{ flex: '1 1 100%' }}
          color="inherit"
          variant="subtitle1"
          component="div"
        >
          {numSelected} {t('pages.users.selected')}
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
              placeholder={t('pages.users.searchPlaceholder')}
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
                placeholder={t('pages.users.searchPlaceholder')}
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
                <Tooltip title={t('pages.users.addUser')}>
                  <IconButton
                    onClick={onAddUser}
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
            <Tooltip title={t('pages.users.addUser')}>
              <IconButton
                onClick={onAddUser}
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
          <Tooltip title={t('pages.users.deleteSelected')}>
            <IconButton onClick={onDeleteSelected}>
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </Box>
      )}
    </Toolbar>
  );
}

export const UsersPage: React.FC = () => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { canManageUsers, canManageCustomers } = useRoleUtils();
  const customers = useAppSelector((state) => state.customers.customers);
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('usersPageSize');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [customerFilter, setCustomerFilter] = useState(() => {
    return searchParams.get('customerId') || '';
  });
  const [debouncedCustomerFilter, setDebouncedCustomerFilter] = useState('');
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);

  // Debounce search term to avoid too many API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Debounce customer filter
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCustomerFilter(customerFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [customerFilter]);

  // Sync customer filter with URL
  useEffect(() => {
    const currentParams = new URLSearchParams(searchParams);
    if (debouncedCustomerFilter) {
      currentParams.set('customerId', debouncedCustomerFilter);
    } else {
      currentParams.delete('customerId');
    }
    setSearchParams(currentParams);
  }, [debouncedCustomerFilter, searchParams, setSearchParams]);

  // API Queries
  const {
    data: usersData,
    error: usersError,
    refetch: refetchUsers,
  } = useGetUsersQuery({
    page: page + 1, // API is 1-indexed, UI is 0-indexed
    limit: rowsPerPage,
    textSearch: debouncedSearchTerm || undefined,
    customerId: debouncedCustomerFilter || undefined,
  });

  // Only fetch customers if user has permission to manage customers
  const { 
    data: customersData
  } = useGetCustomersQuery({
    page: 1,
    limit: 100, // Get all customers for dropdown
  }, {
    skip: !canManageCustomers, // Only fetch if user can manage customers
  });
  
  const [deleteUser] = useDeleteUserMutation();

  // Memoized calculations
  const users = useMemo(() => usersData?.users || [], [usersData]);
  const totalCount = useMemo(() => usersData?.totalElements || 0, [usersData]);
  
  // Prepare customer lookup
  const customerMap = useMemo(() => {
    const map = new Map<string, string>();
    customersData?.customers?.forEach(customer => {
      map.set(customer.id, customer.title);
    });
    customers.forEach(customer => {
      map.set(customer.id, customer.title);
    });
    return map;
  }, [customersData, customers]);

  // Available customers for the add modal
  const availableCustomers = useMemo(() => {
    // If user doesn't have permission to manage customers, return empty array
    if (!canManageCustomers) {
      return [];
    }
    
    const allCustomers = [
      ...(customersData?.customers || []),
      ...customers,
    ];
    
    const uniqueCustomers = Array.from(
      new Map(allCustomers.map(c => [c.id, c])).values()
    );
    
    return uniqueCustomers.map(customer => ({
      id: customer.id,
      title: customer.title,
    }));
  }, [customersData, customers, canManageCustomers]);

  // Save page size to localStorage
  useEffect(() => {
    localStorage.setItem('usersPageSize', rowsPerPage.toString());
  }, [rowsPerPage]);

  const handleCustomerFilterChange = (customerId: string) => {
    setCustomerFilter(customerId);
    setPage(0); // Reset to first page when filter changes
  };

  // Event handlers
  const handleSelectAllClick = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      const newSelected = users.map((user) => user.id);
      setSelected(newSelected);
    } else {
      setSelected([]);
    }
  };

  const handleClick = (_event: React.MouseEvent<unknown>, id: string) => {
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
  };

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, userId: string) => {
    event.stopPropagation();
    setRowMenuAnchor(event.currentTarget);
    setSelectedRowId(userId);
  };

  const handleMenuClose = () => {
    setRowMenuAnchor(null);
    setSelectedRowId(null);
  };

  const handleViewUser = () => {
    const user = users.find(u => u.id === selectedRowId);
    if (user) {
      setSelectedUser(user);
      setModalOpen(true);
    }
    handleMenuClose();
  };

  const handleDeleteUser = () => {
    const user = users.find(u => u.id === selectedRowId);
    if (user) {
      setUserToDelete(user);
      setDeleteConfirmOpen(true);
    }
    handleMenuClose();
  };

  const handleBulkDelete = () => {
    setBulkDeleteConfirmOpen(true);
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;

    try {
      await deleteUser(userToDelete.id).unwrap();
      showSuccess(t('pages.users.userDeleted', { name: `${userToDelete.firstName} ${userToDelete.lastName}` }));
      setDeleteConfirmOpen(false);
      setUserToDelete(null);
      refetchUsers();
    } catch (error: any) {
      console.error('Failed to delete user:', error);
      showError(t('pages.users.deleteError'));
    }
  };

  const confirmBulkDelete = async () => {
    try {
      await Promise.all(selected.map(id => deleteUser(id).unwrap()));
      showSuccess(t('pages.users.usersDeleted', { count: selected.length }));
      setBulkDeleteConfirmOpen(false);
      setSelected([]);
      refetchUsers();
    } catch (error: any) {
      console.error('Failed to delete users:', error);
      showError(t('pages.users.bulkDeleteError'));
    }
  };

  const getRoleName = (role: string) => {
    switch (role) {
      case 'SYS_ADMIN':
        return t('pages.users.roles.sysAdmin');
      case 'TENANT_ADMIN':
        return t('pages.users.roles.tenantAdmin');
      case 'CUSTOMER_USER':
        return t('pages.users.roles.customerUser');
      default:
        return role;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (usersError) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="error">
          {t('pages.users.loadError')}
        </Typography>
      </Box>
    );
  }

  return (
    <ErrorBoundary>
      <Box>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
          {t('pages.users.title')}
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
          {t('pages.users.subtitle')}
        </Typography>

        <Paper sx={{ width: '100%', mb: 2 }}>
          <EnhancedTableToolbar
            numSelected={selected.length}
            onDeleteSelected={handleBulkDelete}
            onAddUser={() => setAddModalOpen(true)}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            showAddButton={canManageUsers}
            customerFilter={customerFilter}
            onCustomerFilterChange={handleCustomerFilterChange}
            availableCustomers={customersData?.customers || []}
          />
          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <EnhancedTableHead
                numSelected={selected.length}
                onSelectAllClick={handleSelectAllClick}
                rowCount={users.length}
                showCheckbox={canManageUsers}
              />
              <TableBody>
                {users.map((user, index) => {
                  const isItemSelected = selected.indexOf(user.id) !== -1;
                  const labelId = `enhanced-table-checkbox-${index}`;
                  const customerName = user.customerId ? customerMap.get(user.customerId) : undefined;

                  return (
                    <TableRow
                      hover
                      role="checkbox"
                      aria-checked={isItemSelected}
                      tabIndex={-1}
                      key={user.id}
                      selected={isItemSelected}
                      sx={{ cursor: 'default' }}
                    >
                      {canManageUsers && (
                        <TableCell padding="checkbox">
                          <Checkbox
                            color="primary"
                            checked={isItemSelected}
                            inputProps={{
                              'aria-labelledby': labelId,
                            }}
                            onClick={(event) => {
                              event.stopPropagation();
                              handleClick(event, user.id);
                            }}
                          />
                        </TableCell>
                      )}
                      <TableCell component="th" id={labelId} scope="row" padding="normal">
                        {user.firstName}
                      </TableCell>
                      <TableCell>{user.lastName}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        {getRoleName(user.role)}
                      </TableCell>
                      <TableCell>
                        {customerName || '—'}
                      </TableCell>
                      <TableCell>{user.phone || '—'}</TableCell>
                      <TableCell>{formatDate(user.createdTime)}</TableCell>
                      <TableCell align="center">
                        <IconButton
                          size="small"
                          onClick={(event) => handleMenuOpen(event, user.id)}
                        >
                          <MoreVertIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25, 50]}
            component="div"
            count={totalCount}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>

        {/* Row Menu */}
        <Menu
          anchorEl={rowMenuAnchor}
          open={Boolean(rowMenuAnchor)}
          onClose={handleMenuClose}
        >
          <MenuItem onClick={handleViewUser}>
            <VisibilityIcon sx={{ mr: 1 }} />
            {t('pages.users.viewDetails')}
          </MenuItem>
          {canManageUsers && (
            <MenuItem onClick={handleDeleteUser}>
              <DeleteIcon sx={{ mr: 1 }} />
              {t('common.delete')}
            </MenuItem>
          )}
        </Menu>

        {/* Add User Modal */}
        <AddUserModal
          open={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          onSuccess={refetchUsers}
          availableCustomers={availableCustomers}
        />

        {/* User Details Modal */}
        <UserDetailsModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          user={selectedUser}
          customerName={selectedUser?.customerId ? customerMap.get(selectedUser.customerId) : undefined}
        />

        {/* Delete Confirmation Dialogs */}
        <ConfirmationDialog
          open={deleteConfirmOpen}
          onClose={() => setDeleteConfirmOpen(false)}
          onConfirm={confirmDeleteUser}
          title={t('pages.users.deleteConfirmTitle')}
          message={t('pages.users.deleteConfirmMessage', {
            name: userToDelete ? `${userToDelete.firstName} ${userToDelete.lastName}` : '',
          })}
        />

        <ConfirmationDialog
          open={bulkDeleteConfirmOpen}
          onClose={() => setBulkDeleteConfirmOpen(false)}
          onConfirm={confirmBulkDelete}
          title={t('pages.users.bulkDeleteConfirmTitle')}
          message={t('pages.users.bulkDeleteConfirmMessage', { count: selected.length })}
        />
      </Box>
    </ErrorBoundary>
  );
};