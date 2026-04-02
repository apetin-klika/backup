import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Paper, Table, TableContainer, Menu, MenuItem, ListItemIcon, ListItemText } from '@mui/material';
import { Delete as DeleteIcon, Visibility as VisibilityIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ConfirmationDialog } from '../common/ConfirmationDialog';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  type ColumnDefinition,
  type FilterDefinition,
} from '../common/DataTable';
import {
  useDeleteDashboardMutation,
  useDashboardsWithProfiles,
  type DashboardWithDeviceProfile,
  useUpdateDashboardMutation,
} from '../../store/api/dashboardsApi';
import type { Dashboard, SaveDashboardRequest } from '../../types/dashboard';
import { dashboardColumns, useTableColumnLabels } from '../common/DataTable/columnConfigs';
import { useNotification } from '../../hooks/useNotification';
import { useApiErrorNotification } from '../../hooks/useApiErrorNotification';
import { useRoleUtils } from '../../hooks/useRole';
import { DataTablePagination } from '../common/DataTable/DataTablePagination';
import { DashboardDetailsModal } from './DashboardDetailsModal';
import { AddDashboardModal } from './AddDashboardModal';
import type { EditDashboardPayload } from './types';
import { useAvailableCustomers } from '../../hooks/useAvailableCustomers';
import { useAvailableDeviceProfiles } from '../../hooks/useAvailableDeviceProfiles';
import { useCustomerFilter } from '../../hooks/useCustomerFilter';

const DashboardList: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { availableCustomers } = useAvailableCustomers();
  const { availableDeviceProfiles } = useAvailableDeviceProfiles();
  const { customerFilter, setCustomerFilter, debouncedCustomerFilter } = useCustomerFilter();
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

  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingDashboard, setEditingDashboard] = useState<DashboardWithDeviceProfile | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [dashboardToDelete, setDashboardToDelete] = useState<Dashboard | null>(null);

  const [updateDashboard] = useUpdateDashboardMutation();

  const { isTenantAdmin, isCustomerUser, isCustomerManager } = useRoleUtils();

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearchTerm, debouncedCustomerFilter]);

  const {
    data: dashboardsData,
    isLoading: dashboardsLoading,
    isError: dashboardsError,
  } = useDashboardsWithProfiles(
    {
      page: page + 1,
      limit: rowsPerPage,
      textSearch: debouncedSearchTerm || undefined,
    },
    debouncedCustomerFilter || undefined,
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

  const handleEditDashboard = useCallback(
    async (data: EditDashboardPayload) => {
      try {
        const updatedData: SaveDashboardRequest = {
          title: data.title,
          description: data.description,
          assignedCustomers: data.assignedCustomers,
          config: {
            filters: {
              deviceType: data.deviceTypes,
            },
          },
        };

        if (data.deviceProfileId) {
          updatedData.config.filters['deviceProfileId'] = data.deviceProfileId;
        }
        const result = await updateDashboard({ id: data.id, dashboard: updatedData }).unwrap();
        showSuccess(t('pages.dashboards.dashboardUpdated', { name: result.title }));
        if (editingDashboard && editingDashboard.id === data.id) {
          setEditingDashboard(result);
        }
      } catch (error) {
        console.error('Failed to edit dashboard:', error);
        handleError(error);
      }
    },
    [editingDashboard, handleError, showSuccess, t, updateDashboard],
  );

  const handleAddSuccess = useCallback(() => {
    setAddModalOpen(false);
  }, []);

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
        await deleteDashboardMutation({
          dashboardId: dashboardToDelete.id,
          customerIds: dashboardToDelete.assignedCustomers?.map((c) => c.id) || [],
        }).unwrap();
        showSuccess(t('pages.dashboards.dashboardDeleted', { name: dashboardToDelete.title }));
        setDashboardToDelete(null);
      } catch (error) {
        handleError(error);
      }
    }
    setDeleteDialogOpen(false);
  }, [dashboardToDelete, deleteDashboardMutation, handleError, showSuccess, t]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteDialogOpen(false);
    setDashboardToDelete(null);
  }, []);

  const handleAddDashboard = useCallback(() => {
    setAddModalOpen(true);
    setEditingDashboard(null);
  }, []);

  const handleDeleteSelected = useCallback(() => {
    setBulkDeleteConfirmOpen(true);
  }, []);

  const handleBulkDeleteConfirm = useCallback(async () => {
    try {
      const deletedCount = selected.length;
      await Promise.all(
        selected.map((dashboardId) =>
          deleteDashboardMutation({
            dashboardId,
            customerIds: dashboards.find((d) => d.id === dashboardId)?.assignedCustomers?.map((c) => c.id) || [],
          }).unwrap(),
        ),
      );

      setSelected([]);
      showSuccess(t('pages.dashboards.dashboardsDeleted', { count: deletedCount }));
      setBulkDeleteConfirmOpen(false);
    } catch (error) {
      console.error('Failed to delete dashboards:', error);
      handleError(error);
    }
  }, [selected, showSuccess, t, deleteDashboardMutation, dashboards, handleError]);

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

  const handleOpenDetails = useCallback(() => {
    if (selectedRowId) {
      const dashboard = dashboards.find((d) => d.id === selectedRowId);
      if (dashboard) {
        setEditingDashboard(dashboard);
        setDetailsModalOpen(true);
      }
    }

    handleRowMenuClose();
  }, [dashboards, handleRowMenuClose, selectedRowId]);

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

  const getDeviceTypeNames = useCallback(
    (dashboard: Dashboard) => {
      const deviceTypes = dashboard.config?.filters.deviceType;
      if (deviceTypes && deviceTypes.length > 0) {
        return deviceTypes.join(', ');
      }
      return t('common.unknownDeviceType');
    },
    [t],
  );

  // Table cell renderer
  const renderDashboardCell = useCallback(
    (dashboard: Dashboard, columnId: ColumnDefinition<Dashboard>) => {
      switch (columnId.id) {
        case 'customer':
          return dashboard.assignedCustomers?.map((c) => c.title).join(', ') || '—';
        case 'deviceType':
          return getDeviceTypeNames(dashboard);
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
    [getDeviceProfileName, getDeviceTypeNames],
  );

  const handleCustomerFilterChange = useCallback(
    (value: string) => {
      setCustomerFilter(value);
    },
    [setCustomerFilter],
  );

  const filterCustomerOptions = React.useMemo(() => {
    const baseOptions = [
      {
        id: 'null',
        title: t('common.unassigned'),
        label: t('common.unassigned'),
      },
    ];

    return [...baseOptions, ...availableCustomers];
  }, [availableCustomers, t]);

  const customerFilterDef: FilterDefinition = {
    id: 'customer',
    label: t('common.filterByCustomer'),
    placeholder: t('common.allCustomers'),
    value: customerFilter,
    options: filterCustomerOptions,
    onChange: handleCustomerFilterChange,
  };

  const shouldShowCustomerFilter = !isCustomerUser() && !isCustomerManager();
  const visibleColumns = useMemo(
    () =>
      shouldShowCustomerFilter
        ? dashboardColumns
        : dashboardColumns.filter((col) => col.id !== 'customer'),
    [shouldShowCustomerFilter],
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
          filters={shouldShowCustomerFilter ? [customerFilterDef] : []}
        />
        <TableContainer>
          <Table sx={{ minWidth: 650 }} size="small">
            <DataTableHead<Dashboard>
              columns={visibleColumns}
              numSelected={selected.length}
              onSelectAllClick={handleSelectAllClick}
              rowCount={dashboards.length}
              showCheckbox={isTenantAdmin()}
              getColumnLabel={getDashboardColumnLabel}
              actionsLabel={t('common.actions')}
            />
            <DataTableBody<Dashboard>
              data={dashboards}
              columns={visibleColumns}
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
        <MenuItem key="view-dashboard" onClick={handleOpenDetails}>
          <ListItemIcon>
            <VisibilityIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('common.viewDetails')}</ListItemText>
        </MenuItem>
        {isTenantAdmin() && [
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
          open={addModalOpen}
          onClose={() => {
            setAddModalOpen(false);
            setEditingDashboard(null);
          }}
          onSuccess={handleAddSuccess}
          availableCustomers={availableCustomers}
          availableDeviceProfiles={availableDeviceProfiles}
        />
      )}
      <DashboardDetailsModal
        open={detailsModalOpen}
        onClose={() => {
          setDetailsModalOpen(false);
          setEditingDashboard(null);
        }}
        dashboard={editingDashboard}
        deviceProfileName={editingDashboard ? getDeviceProfileName(editingDashboard) : undefined}
        availableCustomers={availableCustomers}
        availableDeviceProfiles={availableDeviceProfiles}
        onEdit={handleEditDashboard}
      />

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
