import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Paper, Table, TableContainer, Menu, MenuItem, ListItemIcon, ListItemText } from '@mui/material';
import { Edit as EditIcon, Delete as DeleteIcon, Visibility as VisibilityIcon } from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ConfirmationDialog } from '../common/ConfirmationDialog';
import { DataTableToolbar, DataTableHead, DataTableBody, type ColumnDefinition } from '../common/DataTable';
import {
  useDeleteDashboardMutation,
  useDashboardsWithProfiles,
  type DashboardWithDeviceProfile,
} from '../../store/api/dashboardsApi';
import { AddDashboardModal } from './AddDashboardModal';
import type { Dashboard } from '../../types/dashboard';
import type { DashboardFormData } from '../../schemas/validationSchemas';
import { dashboardColumns, useTableColumnLabels } from '../common/DataTable/columnConfigs';
import { useNotification } from '../../hooks/useNotification';
import { useApiErrorNotification } from '../../hooks/useApiErrorNotification';
import { useRoleUtils } from '../../hooks/useRole';
import { DataTablePagination } from '../common/DataTable/DataTablePagination';

const DashboardList: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const navigate = useNavigate();
  const { showSuccess } = useNotification();
  const { handleError } = useApiErrorNotification('dashboard');
  const { getDashboardColumnLabel } = useTableColumnLabels();

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('dashboardsPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });

  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);

  const [selected, setSelected] = useState<readonly string[]>([]);
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingDashboard, setEditingDashboard] = useState<DashboardFormData | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [dashboardToDelete, setDashboardToDelete] = useState<Dashboard | null>(null);

  const { isTenantAdmin } = useRoleUtils();

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearchTerm]);

  const {
    data: dashboardsData,
    isLoading: dashboardsLoading,
    isError: dashboardsError,
    refetch: refetchDashboards,
  } = useDashboardsWithProfiles(
    {
      page: page + 1,
      limit: rowsPerPage,
      textSearch: debouncedSearchTerm || undefined,
    },
    searchParams.get('customerId') || undefined,
  );

  const [deleteDashboardMutation] = useDeleteDashboardMutation();

  const dashboards = useMemo(() => dashboardsData?.data || [], [dashboardsData?.data]);
  const totalElements = dashboardsData?.totalElements || 0;

  // Table actions
  const handleRowMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>, dashboardId: string) => {
    event.stopPropagation();
    setRowMenuAnchor(event.currentTarget);
    setSelectedRowId(dashboardId);
  }, []);

  const handleRowMenuClose = useCallback(() => {
    setRowMenuAnchor(null);
    setSelectedRowId(null);
  }, []);

  const handleEditDashboard = useCallback(() => {
    if (selectedRowId && isTenantAdmin()) {
      const dashboard = dashboards.find((d) => d.id === selectedRowId);
      if (dashboard) {
        setEditingDashboard({
          ...dashboard,
          assignedCustomers: dashboard.assignedCustomers?.map((c) => c.id) || [],
          deviceProfileId: dashboard.config?.filters?.deviceProfileId || '',
        });
        setEditModalOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, dashboards, handleRowMenuClose, isTenantAdmin]);

  const handleEditSuccess = useCallback(() => {
    setEditModalOpen(false);
    setEditingDashboard(null);
    refetchDashboards();
  }, [refetchDashboards]);

  const handleDeleteDashboard = useCallback(() => {
    if (selectedRowId && isTenantAdmin()) {
      const dashboard = dashboards.find((d) => d.id === selectedRowId);
      if (dashboard) {
        setDashboardToDelete(dashboard);
        setDeleteDialogOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, dashboards, handleRowMenuClose, isTenantAdmin]);

  const handleDeleteConfirm = useCallback(async () => {
    if (dashboardToDelete) {
      try {
        await deleteDashboardMutation(dashboardToDelete.id).unwrap();
        setDashboardToDelete(null);
        refetchDashboards();
      } catch (error) {
        // handle error
      }
    }
    setDeleteDialogOpen(false);
  }, [dashboardToDelete, deleteDashboardMutation, refetchDashboards]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteDialogOpen(false);
    setDashboardToDelete(null);
  }, []);

  const handleAddDashboard = useCallback(() => {
    setEditModalOpen(true);
    setEditingDashboard(null);
  }, []);

  const handleDeleteSelected = useCallback(() => {
    setBulkDeleteConfirmOpen(true);
  }, []);

  const handleBulkDeleteConfirm = useCallback(async () => {
    try {
      const deletedCount = selected.length;
      await Promise.all(selected.map((dashboardId) => deleteDashboardMutation(dashboardId).unwrap()));

      setSelected([]);
      showSuccess(t('pages.dashboards.dashboardsDeleted', { count: deletedCount }));
      setBulkDeleteConfirmOpen(false);
      refetchDashboards();
    } catch (error) {
      console.error('Failed to delete dashboards:', error);
      handleError(error);
    }
  }, [selected, showSuccess, handleError, deleteDashboardMutation, t, refetchDashboards]);

  const handleBulkDeleteCancel = useCallback(() => {
    setBulkDeleteConfirmOpen(false);
  }, []);

  const handleSelectAllClick = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.target.checked) {
        const newSelected = dashboards.map((dashboard) => dashboard.id);
        setSelected(newSelected);
        return;
      }
      setSelected([]);
    },
    [dashboards],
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

  const handleOpenDashboard = useCallback(() => {
    if (selectedRowId) {
      navigate(`/dashboards/${selectedRowId}`);
    }
    handleRowMenuClose();
  }, [selectedRowId, navigate, handleRowMenuClose]);

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<unknown>, dashboard: Dashboard) => {
      navigate(`/dashboards/${dashboard.id}`);
    },
    [navigate],
  );

  const getDeviceProfileName = useCallback(
    (dashboard: DashboardWithDeviceProfile) => {
      if (!dashboard.config?.filters.deviceProfileId) return t('common.unknownProfile');

      if (dashboard.deviceProfile) {
        return dashboard.deviceProfile.name || t('common.untitledProfile');
      } else {
        return t('common.unknownProfile');
      }
    },
    [t],
  );

  // Table cell renderer
  const renderDashboardCell = useCallback(
    (dashboard: Dashboard, columnId: ColumnDefinition<Dashboard>) => {
      switch (columnId.id) {
        case 'customer':
          return dashboard.assignedCustomers?.map((c) => c.title).join(', ') || '—';
        case 'deviceProfile':
          return getDeviceProfileName(dashboard);
        case 'title':
          return dashboard.title || '—';
        case 'createdTime':
          return new Date(dashboard.createdTime).toLocaleString();
        case 'updatedTime':
          return new Date(dashboard.updatedTime).toLocaleString();
      }
    },
    [getDeviceProfileName],
  );

  return (
    <Box>
      <Paper sx={{ width: '100%', mb: 2 }}>
        <DataTableToolbar
          searchPlaceholder={t('pages.dashboards.searchDashboards')}
          addButtonLabel={t('pages.dashboards.addDashboard')}
          selectedLabel={t('pages.dashboards.selected')}
          deleteSelectedLabel={t('common.delete')}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          showAddButton={isTenantAdmin()}
          numSelected={selected.length}
          onDeleteSelected={handleDeleteSelected}
          onAdd={handleAddDashboard}
        />
        <TableContainer>
          <Table sx={{ minWidth: 650 }} size="small">
            <DataTableHead<Dashboard>
              columns={dashboardColumns}
              numSelected={selected.length}
              onSelectAllClick={handleSelectAllClick}
              rowCount={dashboards.length}
              showCheckbox={isTenantAdmin()}
              getColumnLabel={getDashboardColumnLabel}
              actionsLabel={t('common.actions')}
            />
            <DataTableBody<Dashboard>
              data={dashboards}
              columns={dashboardColumns}
              showCheckbox={isTenantAdmin()}
              selected={selected}
              onCheckboxClick={handleCheckboxChange}
              onRowMenuClick={handleRowMenuOpen}
              onRowClick={handleRowClick}
              getItemId={(dashboard) => dashboard.id}
              renderCell={renderDashboardCell}
              showActions={true}
              isLoading={dashboardsLoading}
              isError={!!dashboardsError}
              noDataText={t('pages.dashboards.noDashboardsFound')}
            />
          </Table>
        </TableContainer>
        <DataTablePagination
          rowsPerPageOptions={[5, 10, 25, 50]}
          component="div"
          count={totalElements}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(_event, newPage) => setPage(newPage)}
          onRowsPerPageChange={(event) => {
            const newRowsPerPage = parseInt(event.target.value, 10);
            setRowsPerPage(newRowsPerPage);
            setPage(0);
            localStorage.setItem('dashboardsPage-rowsPerPage', newRowsPerPage.toString());
          }}
        />
      </Paper>

      <Menu anchorEl={rowMenuAnchor} open={Boolean(rowMenuAnchor)} onClose={handleRowMenuClose}>
        <MenuItem key="view-dashboard" onClick={handleOpenDashboard}>
          <ListItemIcon>
            <VisibilityIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('pages.dashboards.viewDashboard')}</ListItemText>
        </MenuItem>
        {isTenantAdmin() && [
          <MenuItem key="edit-dashboard" onClick={handleEditDashboard}>
            <ListItemIcon>
              <EditIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.dashboards.editDashboard')}</ListItemText>
          </MenuItem>,
          <MenuItem key="delete-dashboard" onClick={handleDeleteDashboard}>
            <ListItemIcon>
              <DeleteIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.dashboards.deleteDashboard')}</ListItemText>
          </MenuItem>,
        ]}
      </Menu>
      {isTenantAdmin() && (
        <AddDashboardModal
          open={editModalOpen}
          onClose={() => {
            setEditModalOpen(false);
            setEditingDashboard(null);
          }}
          onSuccess={handleEditSuccess}
          initialValues={editingDashboard}
        />
      )}

      <ConfirmationDialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title={t('pages.dashboards.deleteDashboard')}
        message={
          dashboardToDelete
            ? t('pages.dashboards.deleteConfirm', {
                name: dashboardToDelete.title || 'Untitled Dashboard',
              })
            : ''
        }
        severity="error"
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />

      <ConfirmationDialog
        open={bulkDeleteConfirmOpen}
        onClose={handleBulkDeleteCancel}
        onConfirm={handleBulkDeleteConfirm}
        title={t('pages.dashboards.deleteSelectedDashboards')}
        message={
          selected.length > 0 ? t('pages.dashboards.deleteSelectedConfirmMessage', { count: selected.length }) : ''
        }
        severity="error"
      />
    </Box>
  );
};

export default DashboardList;
