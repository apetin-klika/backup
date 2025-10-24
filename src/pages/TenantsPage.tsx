import React, { useCallback, useState, useMemo, useEffect } from 'react';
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
import { Visibility as ViewIcon, Delete as DeleteIcon, People as PeopleIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { TenantDetailsModal } from '../components/tenants/TenantDetailsModal';
import { AddTenantModal } from '../components/tenants/AddTenantModal';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  tenantColumns,
  useTableColumnLabels,
  createTenantCellRenderer,
} from '../components/common/DataTable';
import { useNotification } from '../hooks/useNotification';
import { useApiErrorNotification } from '../hooks/useApiErrorNotification';
import { useGetTenantsQuery, useDeleteTenantMutation, useSaveTenantMutation, useUpdateTenantMutation } from '../store/api';
import { handleTenantApiError } from '../utils/apiErrorHandler';
import type { Tenant } from '../types/tenant';

export const TenantsPage: React.FC = () => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { handleError: handleTenantError } = useApiErrorNotification('tenant');
  const { getTenantColumnLabel } = useTableColumnLabels();
  const navigate = useNavigate();
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('tenantsPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [tenantToDelete, setTenantToDelete] = useState<Tenant | null>(null);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);

  // Debounce search term to avoid too many API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Reset page when search changes
  useEffect(() => {
    setPage(0);
  }, [debouncedSearchTerm]);

  const {
    data: tenantsData,
    error: tenantsError,
    isLoading: tenantsLoading,
    refetch: refetchTenants,
  } = useGetTenantsQuery({
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    textSearch: debouncedSearchTerm || undefined,
  });

  const [deleteTenantMutation] = useDeleteTenantMutation();
  const [saveTenantMutation] = useSaveTenantMutation();
  const [updateTenantMutation] = useUpdateTenantMutation();

  // Extract tenants and pagination info from API response
  const tenants = useMemo(() => tenantsData?.tenants || [], [tenantsData?.tenants]);
  const totalElements = tenantsData?.totalElements || 0;

  const paginatedTenants = tenants;

  // #region Event handlers
  const handleSelectAllClick = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.target.checked) {
        const newSelected = paginatedTenants.map((tenant) => tenant.id);
        setSelected(newSelected);
        return;
      }
      setSelected([]);
    },
    [paginatedTenants],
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
    localStorage.setItem('tenantsPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  const handleTenantClick = useCallback((tenant: Tenant) => {
    setSelectedTenant(tenant);
    setModalOpen(true);
  }, []);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setSelectedTenant(null);
  }, []);

  const handleDeleteSelected = useCallback(() => {
    setBulkDeleteConfirmOpen(true);
  }, []);

  const handleBulkDeleteConfirm = useCallback(async () => {
    try {
      let successCount = 0;
      let lastError: any = null;

      // Delete tenants one by one
      for (const tenantId of selected) {
        try {
          await deleteTenantMutation(tenantId).unwrap();
          successCount++;
        } catch (error) {
          console.error('Failed to delete tenant:', tenantId, error);
          lastError = error;
        }
      }

      setSelected([]);
      setBulkDeleteConfirmOpen(false);

      // Show success message if any tenants were deleted
      if (successCount > 0) {
        showSuccess(t('pages.tenants.tenantsDeleted', { count: successCount }));
      }

      // Show error message for the last failed deletion
      if (lastError) {
        const errorMessage = handleTenantApiError(lastError, t);
        showError(errorMessage);
      }

      refetchTenants();
    } catch (error) {
      console.error('Unexpected error during bulk delete:', error);
      const errorMessage = handleTenantApiError(error as any, t);
      showError(errorMessage);
    }
  }, [selected, showSuccess, showError, deleteTenantMutation, t, refetchTenants]);

  const handleBulkDeleteCancel = useCallback(() => {
    setBulkDeleteConfirmOpen(false);
  }, []);

  const handleAddTenant = useCallback(() => {
    setAddModalOpen(true);
  }, []);

  const handleAddModalClose = useCallback(() => {
    setAddModalOpen(false);
  }, []);

  const handleAddTenantSave = useCallback(
    async (tenantData: Omit<Tenant, 'id' | 'createdTime' | 'searchText' | 'updatedTime'>) => {
      try {
        const result = await saveTenantMutation(tenantData).unwrap();
        setAddModalOpen(false);
        showSuccess(t('pages.tenants.tenantAdded', { name: result.title }));
        refetchTenants();
      } catch (error) {
        console.error('Failed to add tenant:', error);
        // Using the new hook for simplified error handling
        handleTenantError(error);
      }
    },
    [showSuccess, saveTenantMutation, t, refetchTenants, handleTenantError],
  );

  const handleEditTenantSave = useCallback(
    async (tenantData: { id: string } & Omit<Tenant, 'id' | 'createdTime' | 'searchText' | 'updatedTime'>) => {
      try {
        const result = await updateTenantMutation(tenantData).unwrap();
        showSuccess(t('pages.tenants.tenantUpdated', { name: result.title }));
        
        // Update the selectedTenant state with the new data to refresh the details modal
        if (selectedTenant && selectedTenant.id === result.id) {
          setSelectedTenant(result);
        }
        
        refetchTenants();
      } catch (error) {
        console.error('Failed to update tenant:', error);
        handleTenantError(error);
      }
    },
    [showSuccess, updateTenantMutation, t, refetchTenants, handleTenantError, selectedTenant, setSelectedTenant],
  );

  const handleRowMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>, tenantId: string) => {
    event.stopPropagation();
    setRowMenuAnchor(event.currentTarget);
    setSelectedRowId(tenantId);
  }, []);

  const handleRowMenuClose = useCallback(() => {
    setRowMenuAnchor(null);
    setSelectedRowId(null);
  }, []);

  const handleViewTenant = useCallback(() => {
    if (selectedRowId) {
      const tenant = tenants.find((t) => t.id === selectedRowId);
      if (tenant) {
        handleTenantClick(tenant);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, tenants, handleTenantClick, handleRowMenuClose]);

  const handleDeleteTenant = useCallback(() => {
    if (selectedRowId) {
      const tenant = tenants.find((t) => t.id === selectedRowId);
      if (tenant) {
        setTenantToDelete(tenant);
        setDeleteConfirmOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, tenants, handleRowMenuClose]);

  const handleManageUsers = useCallback(() => {
    if (selectedRowId) {
      const tenantId = selectedRowId;
      handleRowMenuClose();
      navigate(`/users?tenantId=${tenantId}`);
    }
  }, [selectedRowId, navigate, handleRowMenuClose]);

  const handleDeleteConfirm = useCallback(async () => {
    if (tenantToDelete) {
      try {
        await deleteTenantMutation(tenantToDelete.id).unwrap();
        showSuccess(t('pages.tenants.tenantDeleted', { name: tenantToDelete.title }));
        setTenantToDelete(null);
        setDeleteConfirmOpen(false);
        refetchTenants();
      } catch (error) {
        console.error('Failed to delete tenant:', error);
        const errorMessage = handleTenantApiError(error as any, t);
        showError(errorMessage);
        setDeleteConfirmOpen(false);
      }
    }
  }, [tenantToDelete, showSuccess, showError, deleteTenantMutation, t, refetchTenants]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteConfirmOpen(false);
    setTenantToDelete(null);
  }, []);

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<unknown>, tenant: Tenant) => {
      handleTenantClick(tenant);
    },
    [handleTenantClick],
  );
  // #endregion Event handlers

  const formatTimestamp = useCallback((timestamp: { seconds: number; nanoseconds: number }) => {
    return new Date(timestamp.seconds * 1000).toLocaleDateString();
  }, []);

  // Create cell renderer function
  const renderTenantCell = createTenantCellRenderer(formatTimestamp);

  return (
    <ErrorBoundary>
      <Box>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
          {t('pages.tenants.title')}
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
          {t('pages.tenants.subtitle')}
        </Typography>

        <Paper sx={{ width: '100%', mb: 2 }}>
          <DataTableToolbar
            searchPlaceholder={t('pages.tenants.searchTenants')}
            addButtonLabel={t('pages.tenants.addTenant')}
            deleteSelectedLabel={t('common.delete')}
            selectedLabel={t('pages.tenants.selected')}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            numSelected={selected.length}
            onDeleteSelected={handleDeleteSelected}
            onAdd={handleAddTenant}
          />
          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead<Tenant>
                columns={tenantColumns}
                numSelected={selected.length}
                onSelectAllClick={handleSelectAllClick}
                rowCount={paginatedTenants.length}
                showCheckbox={true}
                getColumnLabel={getTenantColumnLabel}
                selectAllAriaLabel={t('pages.tenants.selectAllTenants')}
                actionsLabel={t('pages.tenants.actions')}
              />
              <DataTableBody<Tenant>
                data={paginatedTenants}
                columns={tenantColumns}
                showCheckbox={true}
                selected={selected}
                onRowClick={handleRowClick}
                onCheckboxClick={handleClick}
                onRowMenuClick={handleRowMenuOpen}
                getItemId={(tenant) => tenant.id}
                renderCell={renderTenantCell}
                showActions={true}
                isLoading={tenantsLoading}
                isError={!!tenantsError}
                noDataText={t('pages.tenants.noTenants')}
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
          <MenuItem onClick={handleViewTenant}>
            <ListItemIcon>
              <ViewIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('common.viewDetails')}</ListItemText>
          </MenuItem>
          <MenuItem onClick={handleManageUsers}>
            <ListItemIcon>
              <PeopleIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.customers.manageUsers')}</ListItemText>
          </MenuItem>
          <MenuItem onClick={handleDeleteTenant}>
            <ListItemIcon>
              <DeleteIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('common.delete')}</ListItemText>
          </MenuItem>
        </Menu>

        <TenantDetailsModal
          open={modalOpen}
          onClose={handleModalClose}
          tenant={selectedTenant}
          onEdit={handleEditTenantSave}
        />

        <AddTenantModal open={addModalOpen} onClose={handleAddModalClose} onSave={handleAddTenantSave} />

        <ConfirmationDialog
          open={deleteConfirmOpen}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          title={t('pages.tenants.deleteTenant')}
          message={tenantToDelete ? t('pages.tenants.deleteConfirmMessage', { name: tenantToDelete.title }) : ''}
          severity="error"
        />

        <ConfirmationDialog
          open={bulkDeleteConfirmOpen}
          onClose={handleBulkDeleteCancel}
          onConfirm={handleBulkDeleteConfirm}
          title={t('pages.tenants.deleteSelectedTenants')}
          message={
            selected.length > 0 ? t('pages.tenants.deleteSelectedConfirmMessage', { count: selected.length }) : ''
          }
          severity="error"
        />
      </Box>
    </ErrorBoundary>
  );
};
