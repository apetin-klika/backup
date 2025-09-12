// // Return empty component
// export const DeviceProfilesPage: React.FC = () => {
//   return null;
// };


// Original full implementation commented out below for reference

import React, { useState, useCallback, useEffect, useMemo } from 'react';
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
import {
  useGetDeviceProfilesQuery,
  useDeleteDeviceProfileMutation,
  useSaveDeviceProfileMutation,
  useUpdateDeviceProfileMutation,
} from '../store/api/deviceProfilesApi';
import type { DeviceProfile, DeviceProfileCreateRequest } from '../types/deviceProfile';
import { useNotification } from '../hooks/useNotification';
import { useApiErrorNotification } from '../hooks/useApiErrorNotification';
import { useRole } from '../hooks/useRole';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import {
  DataTableToolbar,
  DataTableHead,
  DataTableBody,
  deviceProfileColumns,
  useTableColumnLabels,
  createDeviceProfileCellRenderer,
} from '../components/common/DataTable';
import { DeviceProfileDetailsModal } from '../components/deviceProfiles/DeviceProfileDetailsModal';
import { AddDeviceProfileModal } from '../components/deviceProfiles/AddDeviceProfileModal';
import { EditDeviceProfileModal } from '../components/deviceProfiles/EditDeviceProfileModal';

export const DeviceProfilesPage: React.FC = () => {
  const { t } = useTranslation();
  const { showSuccess } = useNotification();
  const { handleError: handleDeviceProfileError } = useApiErrorNotification('deviceProfile');
  const [selectedDeviceProfile, setSelectedDeviceProfile] = useState<DeviceProfile | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('deviceProfilesPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deviceProfileToDelete, setDeviceProfileToDelete] = useState<DeviceProfile | null>(null);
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
    data: deviceProfilesData,
    error: deviceProfilesError,
    isLoading: deviceProfilesLoading,
    refetch: refetchDeviceProfiles,
  } = useGetDeviceProfilesQuery({
    page: page + 1, // API uses 1-based pagination
    limit: rowsPerPage,
    textSearch: debouncedSearchTerm || undefined,
  });

  const [deleteDeviceProfileMutation] = useDeleteDeviceProfileMutation();
  const [saveDeviceProfileMutation] = useSaveDeviceProfileMutation();
  const [updateDeviceProfileMutation] = useUpdateDeviceProfileMutation();

  // Extract device profiles and pagination info from API response
  const deviceProfiles = useMemo(() => deviceProfilesData?.deviceProfiles || [], [deviceProfilesData?.deviceProfiles]);
  const totalElements = deviceProfilesData?.totalElements || 0;

  // Pagination is handled by the API, no need for client-side slicing
  const paginatedDeviceProfiles = deviceProfiles;

  // #region Event handlers

  const handleSelectAllClick = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.target.checked) {
        const newSelected = paginatedDeviceProfiles.map((deviceProfile) => deviceProfile.id);
        setSelected(newSelected);
        return;
      }
      setSelected([]);
    },
    [paginatedDeviceProfiles],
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
    localStorage.setItem('deviceProfilesPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  const handleDeviceProfileClick = useCallback((deviceProfile: DeviceProfile) => {
    setSelectedDeviceProfile(deviceProfile);
    setModalOpen(true);
  }, []);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setSelectedDeviceProfile(null);
  }, []);

  const handleEditModalClose = useCallback(() => {
    setEditModalOpen(false);
    setSelectedDeviceProfile(null);
  }, []);

  const handleDeleteSelected = useCallback(() => {
    setBulkDeleteConfirmOpen(true);
  }, []);

  const handleBulkDeleteConfirm = useCallback(async () => {
    try {
      // Delete device profiles one by one
      const deletedCount = selected.length;
      await Promise.all(selected.map((deviceProfileId) => deleteDeviceProfileMutation(deviceProfileId).unwrap()));

      setSelected([]);
      showSuccess(t('pages.deviceProfiles.deviceProfilesDeleted', { count: deletedCount }));
      setBulkDeleteConfirmOpen(false);
      refetchDeviceProfiles();
    } catch (error) {
      console.error('Failed to delete device profiles:', error);
      handleDeviceProfileError(error);
    }
  }, [selected, showSuccess, handleDeviceProfileError, deleteDeviceProfileMutation, t, refetchDeviceProfiles]);

  const handleBulkDeleteCancel = useCallback(() => {
    setBulkDeleteConfirmOpen(false);
  }, []);

  const handleAddDeviceProfile = useCallback(() => {
    setAddModalOpen(true);
  }, []);

  const handleAddModalClose = useCallback(() => {
    setAddModalOpen(false);
  }, []);

  const handleRowMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>, deviceProfileId: string) => {
    event.stopPropagation();
    setRowMenuAnchor(event.currentTarget);
    setSelectedRowId(deviceProfileId);
  }, []);

  const handleRowMenuClose = useCallback(() => {
    setRowMenuAnchor(null);
    setSelectedRowId(null);
  }, []);

  const handleViewDeviceProfile = useCallback(() => {
    if (selectedRowId) {
      const deviceProfile = deviceProfiles.find((dp) => dp.id === selectedRowId);
      if (deviceProfile) {
        handleDeviceProfileClick(deviceProfile);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, deviceProfiles, handleDeviceProfileClick, handleRowMenuClose]);

  const handleDeleteDeviceProfile = useCallback(() => {
    if (selectedRowId) {
      const deviceProfile = deviceProfiles.find((dp) => dp.id === selectedRowId);
      if (deviceProfile) {
        setDeviceProfileToDelete(deviceProfile);
        setDeleteConfirmOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowId, deviceProfiles, handleRowMenuClose]);

  const handleDeleteConfirm = useCallback(async () => {
    if (deviceProfileToDelete) {
      try {
        await deleteDeviceProfileMutation(deviceProfileToDelete.id).unwrap();
        showSuccess(t('pages.deviceProfiles.deviceProfileDeleted', { name: deviceProfileToDelete.name }));
        setDeviceProfileToDelete(null);
        refetchDeviceProfiles();
      } catch (error) {
        console.error('Failed to delete device profile:', error);
        handleDeviceProfileError(error);
      }
    }
    setDeleteConfirmOpen(false);
  }, [deviceProfileToDelete, showSuccess, handleDeviceProfileError, deleteDeviceProfileMutation, t, refetchDeviceProfiles]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteConfirmOpen(false);
    setDeviceProfileToDelete(null);
  }, []);

  const handleAddDeviceProfileSave = useCallback(
    async (deviceProfileData: DeviceProfileCreateRequest) => {
      try {
        const result = await saveDeviceProfileMutation(deviceProfileData).unwrap();
        setAddModalOpen(false);
        showSuccess(t('pages.deviceProfiles.deviceProfileAdded', { name: result.name }));
        refetchDeviceProfiles();
      } catch (error) {
        console.error('Failed to add device profile:', error);
        handleDeviceProfileError(error);
      }
    },
    [saveDeviceProfileMutation, showSuccess, t, refetchDeviceProfiles, handleDeviceProfileError],
  );

  const handleEditDeviceProfileSave = useCallback(
    async (deviceProfileData: { id: string } & Omit<DeviceProfile, 'id' | 'createdTime' | 'updatedTime' | 'searchText' | 'tenantId'>) => {
      try {
        const result = await updateDeviceProfileMutation(deviceProfileData).unwrap();
        showSuccess(t('pages.deviceProfiles.deviceProfileUpdated', { name: result.name }));
        
        // Update the selectedDeviceProfile state with the new data to refresh the details modal
        if (selectedDeviceProfile?.id === result.id) {
          setSelectedDeviceProfile(result);
        }
        
        refetchDeviceProfiles();
      } catch (error) {
        console.error('Failed to update device profile:', error);
        handleDeviceProfileError(error);
      }
    },
    [showSuccess, updateDeviceProfileMutation, t, refetchDeviceProfiles, handleDeviceProfileError, selectedDeviceProfile],
  );

  const handleDirectEditDeviceProfileSave = useCallback(
    async (deviceProfileData: { id: string } & Omit<DeviceProfile, 'id' | 'createdTime' | 'updatedTime' | 'searchText' | 'tenantId'>) => {
      try {
        const result = await updateDeviceProfileMutation(deviceProfileData).unwrap();
        showSuccess(t('pages.deviceProfiles.deviceProfileUpdated', { name: result.name }));
        
        // Update the selectedDeviceProfile state with the new data to refresh the details modal
        if (selectedDeviceProfile?.id === result.id) {
          setSelectedDeviceProfile(result);
        }
        
        setEditModalOpen(false);
        refetchDeviceProfiles();
      } catch (error) {
        console.error('Failed to update device profile:', error);
        handleDeviceProfileError(error);
      }
    },
    [showSuccess, updateDeviceProfileMutation, t, refetchDeviceProfiles, handleDeviceProfileError, selectedDeviceProfile],
  );

  // #endregion Event handlers

  const formatTimestamp = useCallback((timestamp: string) => {
    try {
      if (typeof timestamp === 'string') {
        return new Date(timestamp).toLocaleDateString();
      }
      // Handle legacy timestamp format with seconds field
      if (typeof timestamp === 'object' && timestamp !== null && 'seconds' in timestamp) {
        return new Date((timestamp as any).seconds * 1000).toLocaleDateString();
      }
      return t('common.unknown');
    } catch (error) {
      console.error('Error formatting timestamp:', error);
      return t('common.unknown');
    }
  }, [t]);

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<unknown>, deviceProfile: DeviceProfile) => {
      handleDeviceProfileClick(deviceProfile);
    },
    [handleDeviceProfileClick],
  );

  const { canManageTenant } = useRole();
  const showCheckbox = canManageTenant;

  const { getDeviceProfileColumnLabel } = useTableColumnLabels();
  const renderDeviceProfileCell = createDeviceProfileCellRenderer(formatTimestamp, t);

  return (
    <ErrorBoundary>
      <Box>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
          {t('pages.deviceProfiles.title')}
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
          {t('pages.deviceProfiles.subtitle')}
        </Typography>

        <Paper sx={{ width: '100%', mb: 2 }}>
          <DataTableToolbar
            searchPlaceholder={t('pages.deviceProfiles.searchDeviceProfiles')}
            addButtonLabel={t('pages.deviceProfiles.addDeviceProfile')}
            deleteSelectedLabel={t('common.delete')}
            selectedLabel={t('pages.deviceProfiles.selected')}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            numSelected={selected.length}
            onDeleteSelected={handleDeleteSelected}
            onAdd={handleAddDeviceProfile}
            showAddButton={canManageTenant}
          />

          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead<DeviceProfile>
                columns={deviceProfileColumns}
                numSelected={selected.length}
                onSelectAllClick={handleSelectAllClick}
                rowCount={paginatedDeviceProfiles.length}
                showCheckbox={showCheckbox}
                getColumnLabel={getDeviceProfileColumnLabel}
                selectAllAriaLabel={t('pages.deviceProfiles.selectAllDeviceProfiles')}
                actionsLabel={t('common.actions')}
              />
              <DataTableBody<DeviceProfile>
                data={paginatedDeviceProfiles}
                columns={deviceProfileColumns}
                showCheckbox={showCheckbox}
                selected={selected}
                onCheckboxClick={handleCheckboxChange}
                onRowMenuClick={handleRowMenuOpen}
                getItemId={(deviceProfile) => deviceProfile.id}
                renderCell={renderDeviceProfileCell}
                showActions={true}
                isLoading={deviceProfilesLoading}
                isError={!!deviceProfilesError}
                noDataText={searchTerm
                  ? t('pages.deviceProfiles.noSearchResults')
                  : t('pages.deviceProfiles.noDeviceProfiles')}
                errorText={t('pages.deviceProfiles.loadError')}
                onRowClick={handleRowClick}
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
          <MenuItem onClick={handleViewDeviceProfile}>
            <ListItemIcon>
              <VisibilityIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.deviceProfiles.viewDeviceProfile')}</ListItemText>
          </MenuItem>
          <MenuItem onClick={handleDeleteDeviceProfile}>
            <ListItemIcon>
              <DeleteIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('pages.deviceProfiles.deleteDeviceProfile')}</ListItemText>
          </MenuItem>
        </Menu>

        <DeviceProfileDetailsModal
          open={modalOpen}
          onClose={handleModalClose}
          deviceProfile={selectedDeviceProfile}
          onEdit={handleEditDeviceProfileSave}
        />

        <AddDeviceProfileModal
          open={addModalOpen}
          onClose={handleAddModalClose}
          onSave={handleAddDeviceProfileSave}
        />

        {selectedDeviceProfile && (
          <EditDeviceProfileModal
            open={editModalOpen}
            onClose={handleEditModalClose}
            onSave={handleDirectEditDeviceProfileSave}
            deviceProfile={selectedDeviceProfile}
          />
        )}

        <ConfirmationDialog
          open={deleteConfirmOpen}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          title={t('pages.deviceProfiles.deleteDeviceProfile')}
          message={
            deviceProfileToDelete
              ? t('pages.deviceProfiles.deleteConfirmMessage', { name: deviceProfileToDelete.name })
              : ''
          }
          severity="error"
        />

        <ConfirmationDialog
          open={bulkDeleteConfirmOpen}
          onClose={handleBulkDeleteCancel}
          onConfirm={handleBulkDeleteConfirm}
          title={t('pages.deviceProfiles.deleteSelectedDeviceProfiles')}
          message={
            selected.length > 0 ? t('pages.deviceProfiles.deleteSelectedConfirmMessage', { count: selected.length }) : ''
          }
          severity="error"
        />
      </Box>
    </ErrorBoundary>
  );
};