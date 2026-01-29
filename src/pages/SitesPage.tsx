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
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { SiteDetailsModal } from '../components/sites/SiteDetailsModal';
import { AddSiteModal } from '../components/sites/AddSiteModal';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  siteColumns,
  useTableColumnLabels,
  createSiteCellRenderer,
  type FilterDefinition,
} from '../components/common/DataTable';
import { useNotification } from '../hooks/useNotification';
import { useRoleUtils } from '../hooks/useRole';
import { useApiErrorNotification } from '../hooks/useApiErrorNotification';
import { useCustomerFilter } from '../hooks/useCustomerFilter';
import {
  useGetSitesQuery,
  useDeleteSiteMutation,
  useGetCustomersForDropdownQuery,
} from '../store/api';
import type { Site } from '../types/site';

export const SitesPage: React.FC = () => {
  const { t } = useTranslation();
  const { showSuccess } = useNotification();
  const { handleError } = useApiErrorNotification('site');
  const { getSiteColumnLabel } = useTableColumnLabels();
  const { isTenantAdmin, isCustomerManager } = useRoleUtils();
  
  // Check if user can edit sites (TENANT_ADMIN or CUSTOMER_MANAGER)
  const canEditSites = isTenantAdmin() || isCustomerManager();

  // TENANT_ADMIN can view customer column; CUSTOMER_MANAGER and CUSTOMER_USER cannot
  const canViewCustomerColumn = isTenantAdmin();

  const [selectedSite, setSelectedSite] = useState<Site | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('sitesPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [siteToDelete, setSiteToDelete] = useState<Site | null>(null);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);

  // Customer filter
  const {
    customerFilter,
    setCustomerFilter,
    debouncedCustomerFilter,
  } = useCustomerFilter();

  const handleCustomerFilterChange = useCallback((value: string) => {
    setCustomerFilter(value);
  }, [setCustomerFilter]);

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Reset page when filters change
  useEffect(() => {
    setPage(0);
  }, [debouncedSearchTerm, debouncedCustomerFilter]);

  // Fetch customers for customer names in table (only for TENANT_ADMIN)
  const { data: customersData } = useGetCustomersForDropdownQuery(undefined, {
    skip: !isTenantAdmin(),
  });

  // Create customer map for cell renderer
  const customerMap = useMemo(() => {
    const map = new Map<string, string>();
    customersData?.forEach((customer) => {
      map.set(customer.id, customer.title);
    });
    return map;
  }, [customersData]);

  const {
    data: sitesData,
    error: sitesError,
    isLoading: sitesLoading,
    refetch: refetchSites,
  } = useGetSitesQuery({
    page: page + 1,
    limit: rowsPerPage,
    textSearch: debouncedSearchTerm || undefined,
    customerId: debouncedCustomerFilter || undefined,
  });

  const [deleteSiteMutation] = useDeleteSiteMutation();

  const sites = useMemo(() => sitesData?.sites || [], [sitesData?.sites]);
  const totalElements = sitesData?.totalElements || 0;
  const paginatedSites = sites;

  // Event handlers
  const handleSelectAllClick = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.target.checked) {
        const newSelected = paginatedSites.map((site) => site.id);
        setSelected(newSelected);
        return;
      }
      setSelected([]);
    },
    [paginatedSites],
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
    localStorage.setItem('sitesPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  const handleSiteClick = useCallback((site: Site) => {
    setSelectedSite(site);
    setModalOpen(true);
  }, []);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setSelectedSite(null);
  }, []);

  const handleDeleteSelected = useCallback(() => {
    setBulkDeleteConfirmOpen(true);
  }, []);

  const handleBulkDeleteConfirm = useCallback(async () => {
    try {
      const deletedCount = selected.length;
      await Promise.all(selected.map((siteId) => deleteSiteMutation(siteId).unwrap()));
      setSelected([]);
      showSuccess(t('pages.sites.sitesDeleted', { count: deletedCount }));
      setBulkDeleteConfirmOpen(false);
      refetchSites();
    } catch (error) {
      console.error('Failed to delete sites:', error);
      handleError(error);
    }
  }, [selected, showSuccess, handleError, deleteSiteMutation, t, refetchSites]);

  const handleBulkDeleteCancel = useCallback(() => {
    setBulkDeleteConfirmOpen(false);
  }, []);

  const handleAddSite = useCallback(() => {
    setAddModalOpen(true);
  }, []);

  const handleAddModalClose = useCallback(() => {
    setAddModalOpen(false);
  }, []);

  const handleAddSuccess = useCallback(() => {
    refetchSites();
  }, [refetchSites]);

  const handleRowMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>, siteId: string) => {
    event.stopPropagation();
    setRowMenuAnchor(event.currentTarget);
    setSelectedRowId(siteId);
  }, []);

  const handleRowMenuClose = useCallback(() => {
    setRowMenuAnchor(null);
    setSelectedRowId(null);
  }, []);

  const handleViewSite = useCallback(() => {
    if (selectedRowId) {
      const site = sites.find((s) => s.id === selectedRowId);
      if (site) {
        handleSiteClick(site);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, sites, handleSiteClick, handleRowMenuClose]);

  const handleEditSuccess = useCallback((updatedSite: Site) => {
    setSelectedSite(updatedSite);
    refetchSites();
  }, [refetchSites]);

  const handleDeleteSite = useCallback(() => {
    if (selectedRowId) {
      const site = sites.find((s) => s.id === selectedRowId);
      if (site) {
        setSiteToDelete(site);
        setDeleteConfirmOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, sites, handleRowMenuClose]);

  const handleDeleteConfirm = useCallback(async () => {
    if (siteToDelete) {
      try {
        await deleteSiteMutation(siteToDelete.id).unwrap();
        showSuccess(t('pages.sites.siteDeleted', { name: siteToDelete.name }));
        setSiteToDelete(null);
        refetchSites();
      } catch (error) {
        console.error('Failed to delete site:', error);
        handleError(error);
      }
    }
    setDeleteConfirmOpen(false);
  }, [siteToDelete, showSuccess, handleError, deleteSiteMutation, t, refetchSites]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteConfirmOpen(false);
    setSiteToDelete(null);
  }, []);

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<unknown>, site: Site) => {
      handleSiteClick(site);
    },
    [handleSiteClick],
  );

  const formatTimestamp = useCallback((timestamp: { seconds: number; nanoseconds: number } | string | number) => {
    try {
      if (timestamp && typeof timestamp === 'object' && 'seconds' in timestamp) {
        return new Date(timestamp.seconds * 1000).toLocaleDateString();
      }
      if (typeof timestamp === 'string') {
        return new Date(timestamp).toLocaleDateString();
      }
      if (typeof timestamp === 'number') {
        return new Date(timestamp).toLocaleDateString();
      }
      return '—';
    } catch (error) {
      console.warn('Failed to format timestamp:', timestamp, error);
      return '—';
    }
  }, []);

  // Create cell renderer function
  const renderSiteCell = createSiteCellRenderer(formatTimestamp, customerMap);

  // Available customers for filter dropdown
  const filterCustomerOptions = useMemo(() => {
    return (customersData || []).map((customer) => ({
      id: customer.id,
      title: customer.title,
    }));
  }, [customersData]);

  // Customer filter definition for DataTableToolbar
  const customerFilterDef: FilterDefinition = useMemo(() => ({
    id: 'customer',
    label: t('common.filterByCustomer'),
    placeholder: t('common.allCustomers'),
    value: customerFilter,
    options: filterCustomerOptions,
    onChange: handleCustomerFilterChange,
  }), [t, customerFilter, filterCustomerOptions, handleCustomerFilterChange]);

  // Show checkbox only for users who can edit
  const showCheckbox = canEditSites;

  // Filter columns based on role
  // CUSTOMER_MANAGER and CUSTOMER_USER should not see Customer column
  const visibleSiteColumns = useMemo(() => {
    if (!canViewCustomerColumn) {
      return siteColumns.filter((col) => col.id !== 'customer');
    }
    return siteColumns;
  }, [canViewCustomerColumn]);

  return (
    <ErrorBoundary>
      <Box>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
          {t('pages.sites.title')}
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
          {t('pages.sites.subtitle')}
        </Typography>

        <Paper sx={{ width: '100%', mb: 2 }}>
          <DataTableToolbar
            searchPlaceholder={t('pages.sites.searchSites')}
            addButtonLabel={t('pages.sites.addSite')}
            showAddButton={canEditSites}
            deleteSelectedLabel={t('common.delete')}
            selectedLabel={t('pages.sites.selected')}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            numSelected={selected.length}
            onDeleteSelected={canEditSites ? handleDeleteSelected : undefined}
            onAdd={canEditSites ? handleAddSite : undefined}
            filters={isTenantAdmin() ? [customerFilterDef] : undefined}
          />
          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead<Site>
                columns={visibleSiteColumns}
                numSelected={selected.length}
                onSelectAllClick={handleSelectAllClick}
                rowCount={paginatedSites.length}
                showCheckbox={showCheckbox}
                getColumnLabel={getSiteColumnLabel}
                selectAllAriaLabel={t('pages.sites.selectAllSites')}
                actionsLabel={t('common.actions')}
              />
              <DataTableBody<Site>
                data={paginatedSites}
                columns={visibleSiteColumns}
                showCheckbox={showCheckbox}
                selected={selected}
                onRowClick={handleRowClick}
                onCheckboxClick={handleCheckboxChange}
                onRowMenuClick={handleRowMenuOpen}
                getItemId={(site) => site.id}
                renderCell={renderSiteCell}
                showActions={true}
                isLoading={sitesLoading}
                isError={!!sitesError}
                noDataText={t('pages.sites.noSitesFound')}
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
          <MenuItem onClick={handleViewSite}>
            <ListItemIcon>
              <VisibilityIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.sites.viewSite')}</ListItemText>
          </MenuItem>
          {canEditSites && (
            <MenuItem onClick={handleDeleteSite}>
              <ListItemIcon>
                <DeleteIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText>{t('pages.sites.deleteSite')}</ListItemText>
            </MenuItem>
          )}
        </Menu>

        <SiteDetailsModal
          open={modalOpen}
          onClose={handleModalClose}
          site={selectedSite}
          customerName={selectedSite?.customerId ? customerMap.get(selectedSite.customerId) : undefined}
          onEditSuccess={handleEditSuccess}
        />

        <AddSiteModal
          open={addModalOpen}
          onClose={handleAddModalClose}
          onSuccess={handleAddSuccess}
          availableCustomers={customersData || []}
        />

        <ConfirmationDialog
          open={deleteConfirmOpen}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          title={t('pages.sites.deleteSite')}
          message={
            siteToDelete
              ? t('pages.sites.deleteConfirmMessage', { name: siteToDelete.name })
              : ''
          }
          severity="error"
        />

        <ConfirmationDialog
          open={bulkDeleteConfirmOpen}
          onClose={handleBulkDeleteCancel}
          onConfirm={handleBulkDeleteConfirm}
          title={t('pages.sites.deleteSelectedSites')}
          message={
            selected.length > 0 ? t('pages.sites.deleteSelectedConfirmMessage', { count: selected.length }) : ''
          }
          severity="error"
        />
      </Box>
    </ErrorBoundary>
  );
};
