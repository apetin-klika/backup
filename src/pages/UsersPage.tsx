import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Paper,
  Table,
  TableContainer,
  TablePagination,
  Typography,
  Menu,
  MenuItem,
} from '@mui/material';
import { Visibility as VisibilityIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useSearchParams } from 'react-router-dom';
import {
  useGetUsersQuery,
  useDeleteUserMutation,
  useGetCustomersForDropdownQuery,
  useGetTenantsForDropdownQuery,
} from '../store/api';
import { useNotification } from '../hooks/useNotification';
import { useRoleUtils } from '../hooks/useRole';
import { ConfirmationDialog, ErrorBoundary } from '../components/common';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  userColumns,
  userForSysAdminColumns,
  useTableColumnLabels,
  createUserCellRenderer,
  type FilterDefinition,
} from '../components/common/DataTable';
import { AddUserModal } from '../components/users/AddUserModal';
import { UserDetailsModal } from '../components/users/UserDetailsModal';
import type { User } from '../types/user';
import { getRoleNameTranslated } from '../utils/roleFormatUtils';

export const UsersPage: React.FC = () => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { canManageUsers, canManageCustomers, canAccessAllTenants } = useRoleUtils();
  const { getUserColumnLabel } = useTableColumnLabels();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('usersPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [customerFilter, setCustomerFilter] = useState(() => {
    return searchParams.get('customerId') || '';
  });
  const [debouncedCustomerFilter, setDebouncedCustomerFilter] = useState(() => {
    return searchParams.get('customerId') || '';
  });
  const [tenantFilter, setTenantFilter] = useState(() => {
    return searchParams.get('tenantId') || '';
  });
  const [debouncedTenantFilter, setDebouncedTenantFilter] = useState(() => {
    return searchParams.get('tenantId') || '';
  });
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

  // Debounce tenant filter
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedTenantFilter(tenantFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [tenantFilter]);

  // Sync customer filter with URL
  useEffect(() => {
    const currentParams = new URLSearchParams(searchParams);
    const currentCustomerId = currentParams.get('customerId') || '';
    
    // Only update URL if the parameters actually need to change
    // This prevents infinite loops while still handling URL changes from navigation
    if (currentCustomerId !== debouncedCustomerFilter) {
      if (debouncedCustomerFilter) {
        currentParams.set('customerId', debouncedCustomerFilter);
      } else {
        currentParams.delete('customerId');
      }
      setSearchParams(currentParams);
    }
  }, [debouncedCustomerFilter, searchParams, setSearchParams]);

  // Sync tenant filter with URL
  useEffect(() => {
    const currentParams = new URLSearchParams(searchParams);
    const currentTenantId = currentParams.get('tenantId') || '';
    
    // Only update URL if the parameters actually need to change
    // This prevents infinite loops while still handling URL changes from navigation
    if (currentTenantId !== debouncedTenantFilter) {
      if (debouncedTenantFilter) {
        currentParams.set('tenantId', debouncedTenantFilter);
      } else {
        currentParams.delete('tenantId');
      }
      setSearchParams(currentParams);
    }
  }, [debouncedTenantFilter, searchParams, setSearchParams]);

  // API Queries
  const {
    data: usersData,
    error: usersError,
    isLoading: usersLoading,
    refetch: refetchUsers,
  } = useGetUsersQuery({
    page: page + 1, // API is 1-indexed, UI is 0-indexed
    limit: rowsPerPage,
    textSearch: debouncedSearchTerm || undefined,
    customerId: debouncedCustomerFilter 
      ? (debouncedCustomerFilter === 'unassigned' ? null : debouncedCustomerFilter)
      : undefined,
    tenantId: debouncedTenantFilter || undefined,
  });

  // Fetch all customer names for users with permission (for displaying in the table and filter dropdown)
  const { data: customersForDropdownData } = useGetCustomersForDropdownQuery(undefined, {
    skip: !canManageCustomers, // Only fetch if user can manage customers
  });

  // Fetch all tenant names for SYS_ADMIN users (for displaying in the table and filter dropdown)
  const { data: tenantsForDropdownData } = useGetTenantsForDropdownQuery(undefined, {
    skip: !canAccessAllTenants, // Only fetch if user can access all tenants
  });

  const [deleteUser] = useDeleteUserMutation();

  // Memoized calculations
  const users = useMemo(() => usersData?.users || [], [usersData]);
  const totalElements = useMemo(() => usersData?.totalElements || 0, [usersData]);

  // Prepare customer lookup for displaying customer titles in the table
  const customerMap = useMemo(() => {
    const map = new Map<string, string>();
    customersForDropdownData?.forEach((customer) => {
      map.set(customer.id, customer.title);
    });
    return map;
  }, [customersForDropdownData]);

  // Prepare tenant lookup for displaying tenant titles in the table
  const tenantMap = useMemo(() => {
    const map = new Map<string, string>();
    tenantsForDropdownData?.forEach((tenant) => {
      map.set(tenant.id, tenant.title);
    });
    return map;
  }, [tenantsForDropdownData]);

  // Available customers for the add modal and filter dropdown
  const availableCustomers = useMemo(() => {
    if (!canManageCustomers) {
      return [];
    }

    return (customersForDropdownData || []).map((customer) => ({
      id: customer.id,
      title: customer.title,
    }));
  }, [customersForDropdownData, canManageCustomers]);

  // Available customers for filter dropdown (includes "Unassigned" option)
  const filterCustomerOptions = useMemo(() => {
    if (!canManageCustomers) {
      return [];
    }

    const baseOptions = [
      {
        id: 'unassigned',
        title: t('common.unassigned'),
      },
    ];

    return [...baseOptions, ...availableCustomers];
  }, [availableCustomers, canManageCustomers, t]);

  // Available tenants for SYS_ADMIN users (for filter dropdown)
  const availableTenants = useMemo(() => {
    if (!canAccessAllTenants) {
      return [];
    }

    return (tenantsForDropdownData || []).map((tenant) => ({
      id: tenant.id,
      title: tenant.title,
    }));
  }, [tenantsForDropdownData, canAccessAllTenants]);

  // Available tenants for filter dropdown
  const filterTenantOptions = useMemo(() => {
    if (!canAccessAllTenants) {
      return [];
    }

    return availableTenants;
  }, [availableTenants, canAccessAllTenants]);

  // Save page size to localStorage
  useEffect(() => {
    localStorage.setItem('usersPage-rowsPerPage', rowsPerPage.toString());
  }, [rowsPerPage]);

  const handleCustomerFilterChange = (customerId: string) => {
    setCustomerFilter(customerId);
    setPage(0); // Reset to first page when filter changes
  };

  const handleTenantFilterChange = (tenantId: string) => {
    setTenantFilter(tenantId);
    setPage(0); // Reset to first page when filter changes
  };

  // Filter definition based on user role
  const filterDef: FilterDefinition | undefined = useMemo(() => {
    // SYS_ADMIN users get tenant filter
    if (canAccessAllTenants) {
      return {
        id: 'tenant',
        label: t('common.filterByTenant'),
        placeholder: t('common.allTenants'),
        value: tenantFilter,
        options: filterTenantOptions,
        onChange: handleTenantFilterChange,
      };
    }
    
    // TENANT_ADMIN users get customer filter
    if (canManageCustomers) {
      return {
        id: 'customer',
        label: t('common.filterByCustomer'),
        placeholder: t('common.allCustomers'),
        value: customerFilter,
        options: filterCustomerOptions,
        onChange: handleCustomerFilterChange,
      };
    }
    
    // CUSTOMER_USER gets no filter
    return undefined;
  }, [
    canAccessAllTenants,
    canManageCustomers,
    tenantFilter,
    customerFilter,
    filterTenantOptions,
    filterCustomerOptions,
    handleTenantFilterChange,
    handleCustomerFilterChange,
    t,
  ]);

  const filterDefinitions = filterDef ? [filterDef] : [];

  // #region Event handlers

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
      newSelected = newSelected.concat(selected.slice(0, selectedIndex), selected.slice(selectedIndex + 1));
    }
    setSelected(newSelected);
  };

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    localStorage.setItem('usersPage-rowsPerPage', newRowsPerPage.toString());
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

  const handleRowClick = (user: User) => {
    setSelectedUser(user);
    setModalOpen(true);
  };

  const handleViewUser = () => {
    const user = users.find((u) => u.id === selectedRowId);
    if (user) {
      setSelectedUser(user);
      setModalOpen(true);
    }
    handleMenuClose();
  };

  const handleEditUser = useCallback(
    (updatedUser: User) => {
      if (selectedUser?.id === updatedUser.id) {
        setSelectedUser(updatedUser);
      }
      refetchUsers();
    },
    [refetchUsers, selectedUser],
  );

  const handleDeleteUser = () => {
    const user = users.find((u) => u.id === selectedRowId);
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
      await Promise.all(selected.map((id) => deleteUser(id).unwrap()));
      showSuccess(t('pages.users.usersDeleted', { count: selected.length }));
      setBulkDeleteConfirmOpen(false);
      setSelected([]);
      refetchUsers();
    } catch (error: any) {
      console.error('Failed to delete users:', error);
      showError(t('pages.users.bulkDeleteError'));
    }
  };

  // #endregion Event handlers

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Create cell renderer function
  const renderUserCell = createUserCellRenderer(
    (roleName) => getRoleNameTranslated(roleName, t),
    customerMap,
    formatDate,
    tenantMap,
  );
  const columnsToUse = canManageCustomers ? userColumns : userForSysAdminColumns;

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
          <DataTableToolbar
            searchPlaceholder={t('pages.users.searchPlaceholder')}
            addButtonLabel={t('pages.users.addUser')}
            deleteSelectedLabel={t('common.delete')}
            selectedLabel={t('pages.users.selected')}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            numSelected={selected.length}
            onDeleteSelected={handleBulkDelete}
            onAdd={() => setAddModalOpen(true)}
            filters={filterDefinitions}
            showAddButton={canManageUsers}
          />
          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead<User>
                columns={columnsToUse}
                numSelected={selected.length}
                onSelectAllClick={handleSelectAllClick}
                rowCount={users.length}
                showCheckbox={canManageUsers}
                getColumnLabel={getUserColumnLabel}
                selectAllAriaLabel={t('pages.users.selectAllUsers')}
                actionsLabel={t('common.actions')}
              />
              <DataTableBody<User>
                data={users}
                columns={columnsToUse}
                showCheckbox={canManageUsers}
                selected={selected}
                onRowClick={(_event, user) => handleRowClick(user)}
                onCheckboxClick={handleClick}
                onRowMenuClick={handleMenuOpen}
                getItemId={(user) => user.id}
                renderCell={renderUserCell}
                showActions={true}
                isLoading={usersLoading}
                isError={!!usersError}
                noDataText={t('pages.users.noUsersFound')}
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

        {/* Row Menu */}
        <Menu anchorEl={rowMenuAnchor} open={Boolean(rowMenuAnchor)} onClose={handleMenuClose}>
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
          availableTenants={availableTenants}
        />

        {/* User Details Modal */}
        <UserDetailsModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          user={selectedUser}
          customerName={selectedUser?.customerId ? customerMap.get(selectedUser.customerId) : undefined}
          tenantName={selectedUser?.tenantId ? tenantMap.get(selectedUser.tenantId) : undefined}
          availableCustomers={availableCustomers}
          availableTenants={availableTenants}
          onEdit={handleEditUser}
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
