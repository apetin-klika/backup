import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  TableContainer,
  Table,
  Chip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { 
  useGetAttributesForDeviceQuery, 
  useGetDeviceByIdQuery, 
  useDeleteDeviceAttributesMutation 
} from '../store/api';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ConfirmationDialog } from '../components/common';
import { DataTablePagination } from '../components/common/DataTable/DataTablePagination';
import { DataTableToolbar } from '../components/common/DataTable/DataTableToolbar';
import { useBreadcrumb } from '../contexts/BreadcrumbContext';
import { useBreakpoints } from '../hooks/useBreakpoints';
import { useNotification } from '../hooks/useNotification';
import { useRole } from '../hooks/useRole';
import {
  DataTableHead,
  DataTableBody,
  useTableColumnLabels,
  deviceAttributesColumns,
  createDeviceAttributesCellRenderer,
  type AttributeTableRow,
} from '../components/common/DataTable';
import { AddAttributeModal } from '../components/deviceAttributes/AddAttributeModal';
import { EditAttributeModal } from '../components/deviceAttributes/EditAttributeModal';
import type { AttributeScope, DeviceAttribute } from '../types/telemetry';

// Transform DeviceAttribute to a more table-friendly format
interface AttributeTableRowImpl extends AttributeTableRow {
  key: string;
  value: string | number | boolean | object | null;
  timestamp: number;
  formattedTimestamp: string;
}

export const DeviceAttributesPage: React.FC = () => {
  const { t } = useTranslation();
  const { deviceId } = useParams<{ deviceId: string }>();
  const breadcrumbContext = useBreadcrumb();
  const { isMobile } = useBreakpoints();
  const { showSuccess, showError } = useNotification();
  const { role } = useRole();
  
  // Fetch device information for breadcrumb
  const { data: device } = useGetDeviceByIdQuery(deviceId!, {
    skip: !deviceId,
  });

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(() => {
    const saved = localStorage.getItem('deviceAttributesPage-rowsPerPage');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [scopeFilter, setScopeFilter] = useState<AttributeScope>('SERVER_SCOPE');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedAttribute, setSelectedAttribute] = useState<DeviceAttribute | null>(null);
  const [rowMenuAnchor, setRowMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedRowKey, setSelectedRowKey] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [attributeToDelete, setAttributeToDelete] = useState<DeviceAttribute | null>(null);

  const [deleteAttribute] = useDeleteDeviceAttributesMutation();

  // Set up breadcrumb for device
  useEffect(() => {
    if (device && deviceId && breadcrumbContext) {
      breadcrumbContext.setEntity({
        id: deviceId,
        name: device.name,
        type: 'device',
      });
    }

    return () => {
      if (deviceId && breadcrumbContext) {
        breadcrumbContext.removeEntity(deviceId);
      }
    };
  }, [device?.name, deviceId]);

  const {
    data: attributesData,
    error: attributesError,
    isLoading: attributesLoading,
  } = useGetAttributesForDeviceQuery({
    deviceId: deviceId!,
    scope: scopeFilter,
  }, {
    skip: !deviceId, // Skip query if deviceId is not available
    refetchOnMountOrArgChange: true,
  });

  // Transform attributes data to table rows format
  const attributeTableRows = useMemo(() => {
    if (!attributesData) return [];
    
    return attributesData.map((item: DeviceAttribute): AttributeTableRowImpl => ({
      key: item.key,
      // Preserve the original value type - let the cell renderer handle formatting
      value: item.value,
      timestamp: item.lastUpdateTs,
      formattedTimestamp: new Date(item.lastUpdateTs).toLocaleString(),
    }));
  }, [attributesData]);

  // Filter attributes data based on search term (search by key)
  const filteredAttributeRows = useMemo(() => {
    if (!searchTerm.trim()) return attributeTableRows;
    
    return attributeTableRows.filter((row: AttributeTableRowImpl) =>
      row.key.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [attributeTableRows, searchTerm]);

  // Client-side pagination since API doesn't provide paginated attributes
  const paginatedAttributeRows = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredAttributeRows.slice(start, start + rowsPerPage);
  }, [filteredAttributeRows, page, rowsPerPage]);

  const totalElements = filteredAttributeRows.length;

  // #region Event handlers

  const handleChangePage = useCallback((_event: unknown, newPage: number) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0);
    // Save to localStorage
    localStorage.setItem('deviceAttributesPage-rowsPerPage', newRowsPerPage.toString());
  }, []);

  const handleSearchChange = useCallback((searchValue: string) => {
    setSearchTerm(searchValue);
    setPage(0); // Reset to first page when searching
  }, []);

  const handleScopeChange = useCallback((value: string) => {
    setScopeFilter(value as AttributeScope);
    setPage(0); // Reset to first page when changing scope
  }, []);

  const handleRowMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>, compositeKey: string) => {
    event.stopPropagation();
    setRowMenuAnchor(event.currentTarget);
    // Extract the key from the composite key (format: "SCOPE-KEY")
    const key = compositeKey.split('-').slice(1).join('-'); // Handle keys that might contain dashes
    setSelectedRowKey(key);
  }, []);

  const handleRowMenuClose = useCallback(() => {
    setRowMenuAnchor(null);
    setSelectedRowKey(null);
  }, []);

  const handleEditAttribute = useCallback(() => {
    if (selectedRowKey) {
      const attribute = attributeTableRows.find((a) => a.key === selectedRowKey);
      if (attribute) {
        // Create DeviceAttribute from table row
        const deviceAttribute: DeviceAttribute = {
          key: attribute.key,
          value: attribute.value,
          lastUpdateTs: attribute.timestamp,
          scope: scopeFilter,
        };
        setSelectedAttribute(deviceAttribute);
        setEditModalOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowKey, attributeTableRows, scopeFilter, handleRowMenuClose]);

  const handleDeleteAttribute = useCallback(() => {
    if (selectedRowKey) {
      const attribute = attributeTableRows.find((a) => a.key === selectedRowKey);
      if (attribute) {
        // Create DeviceAttribute from table row
        const deviceAttribute: DeviceAttribute = {
          key: attribute.key,
          value: attribute.value,
          lastUpdateTs: attribute.timestamp,
          scope: scopeFilter,
        };
        setAttributeToDelete(deviceAttribute);
        setDeleteConfirmOpen(true);
      }
    }
    handleRowMenuClose();
  }, [selectedRowKey, attributeTableRows, scopeFilter, handleRowMenuClose]);

  const confirmDeleteAttribute = async () => {
    if (!attributeToDelete || !deviceId) return;

    // Only allow deletion of SERVER_SCOPE and SHARED_SCOPE attributes
    const scope = attributeToDelete.scope || scopeFilter;
    if (scope !== 'SERVER_SCOPE' && scope !== 'SHARED_SCOPE') {
      showError(t('pages.deviceAttributes.cannotDeleteClientScope'));
      setDeleteConfirmOpen(false);
      setAttributeToDelete(null);
      return;
    }

    try {
      await deleteAttribute({
        deviceId,
        scope: scope as 'SERVER_SCOPE' | 'SHARED_SCOPE',
        keys: [attributeToDelete.key],
      }).unwrap();
      showSuccess(t('pages.deviceAttributes.deleteAttributeSuccess', { key: attributeToDelete.key }));
      setDeleteConfirmOpen(false);
      setAttributeToDelete(null);
    } catch (error: any) {
      console.error('Failed to delete attribute:', error);
      showError(t('pages.deviceAttributes.deleteAttributeError'));
    }
  };

    const handleAttributeSuccess = useCallback(() => {
    // Refresh will happen automatically via RTK Query cache invalidation
  }, []);

  // #endregion Event handlers

  const formatTimestamp = useCallback(
    (timestamp: number) => {
      try {
        return new Date(timestamp).toLocaleString();
      } catch (error) {
        return t('common.unknown');
      }
    },
    [t],
  );

  const showCheckbox = false; // Attributes are read-only for selection

  const { getDeviceAttributesColumnLabel } = useTableColumnLabels();
  const renderAttributeCell = createDeviceAttributesCellRenderer(formatTimestamp, t);

  // Check if we can edit/delete (only SERVER_SCOPE and SHARED_SCOPE)
  // TENANT_ADMIN and CUSTOMER_MANAGER can manage attributes
  const canEditAttributes = (role === 'TENANT_ADMIN' || role === 'CUSTOMER_MANAGER') && 
    (scopeFilter === 'SERVER_SCOPE' || scopeFilter === 'SHARED_SCOPE');
  const showActions = canEditAttributes;

  const handleRowClick = useCallback(
    (_event: React.MouseEvent<unknown>, row: AttributeTableRow) => {
      // Only allow row click for editable scopes
      if (canEditAttributes) {
        const attribute = attributeTableRows.find((attr: any) => attr.key === row.key);
        if (attribute) {
          setSelectedAttribute({
            key: attribute.key,
            value: attribute.value,
            lastUpdateTs: attribute.timestamp,
            scope: scopeFilter,
          });
          setEditModalOpen(true);
        }
      }
    },
    [canEditAttributes, attributeTableRows, scopeFilter],
  );

  // If deviceId is not available, show error
  if (!deviceId) {
    return (
      <ErrorBoundary>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500, color: 'error.main' }}>
            {t('pages.deviceAttributes.invalidDevice')}
          </Typography>
        </Box>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <Box>
        <Box sx={{ 
          display: 'flex', 
          flexDirection: isMobile ? 'column' : 'row',
          justifyContent: 'space-between', 
          alignItems: isMobile ? 'flex-start' : 'center', 
          mb: 2,
          gap: isMobile ? 2 : 0,
        }}>
          <Box>
            <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
              {t('pages.deviceAttributes.title')}
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              {t('pages.deviceAttributes.subtitle')}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Chip
              label={`${totalElements} ${t('pages.deviceAttributes.attributeKeys')}`}
              size="small"
              color="primary"
              variant="outlined"
            />
          </Box>
        </Box>

        <Paper sx={{ width: '100%', mb: 2 }}>
          <DataTableToolbar
            searchPlaceholder={t('pages.deviceAttributes.searchPlaceholder')}
            addButtonLabel={t('pages.deviceAttributes.addAttribute')}
            searchTerm={searchTerm}
            onSearchChange={handleSearchChange}
            showAddButton={canEditAttributes}
            onAdd={() => setAddModalOpen(true)}
            showSearch={true}
            filters={[
              {
                id: 'scope',
                label: t('pages.deviceAttributes.scope'),
                value: scopeFilter,
                options: [
                  { id: 'CLIENT_SCOPE', title: t('pages.deviceAttributes.clientScope') },
                  { id: 'SERVER_SCOPE', title: t('pages.deviceAttributes.serverScope') },
                  { id: 'SHARED_SCOPE', title: t('pages.deviceAttributes.sharedScope') },
                ],
                onChange: handleScopeChange,
              },
            ]}
          />
          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <DataTableHead
                columns={deviceAttributesColumns}
                showCheckbox={showCheckbox}
                numSelected={0}
                rowCount={paginatedAttributeRows.length}
                showActions={showActions}
                actionsLabel={t('common.actions')}
                getColumnLabel={getDeviceAttributesColumnLabel}
              />
              <DataTableBody
                data={paginatedAttributeRows}
                columns={deviceAttributesColumns}
                showCheckbox={showCheckbox}
                selected={[]}
                onRowClick={canEditAttributes ? handleRowClick : undefined}
                getItemId={(item) => `${scopeFilter}-${item.key}`}
                renderCell={renderAttributeCell}
                showActions={showActions}
                onRowMenuClick={handleRowMenuOpen}
                isLoading={attributesLoading}
                isError={!!attributesError}
                loadingText={t('common.loading')}
                errorText={t('pages.deviceAttributes.loadError')}
                noDataText={t('pages.deviceAttributes.noAttributesFound')}
                totalColumns={deviceAttributesColumns.length + (showCheckbox ? 1 : 0) + (showActions ? 1 : 0)}
              />
            </Table>
          </TableContainer>
          <DataTablePagination
            rowsPerPageOptions={[5, 10, 25, 50, 100]}
            component="div"
            count={totalElements}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>

        {/* Row Menu */}
        <Menu anchorEl={rowMenuAnchor} open={Boolean(rowMenuAnchor)} onClose={handleRowMenuClose}>
          <MenuItem onClick={handleEditAttribute}>
            <ListItemIcon>
              <EditIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={t('common.edit')} />
          </MenuItem>
          <MenuItem onClick={handleDeleteAttribute}>
            <ListItemIcon>
              <DeleteIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={t('common.delete')} />
          </MenuItem>
        </Menu>

        {/* Add Attribute Modal */}
        {deviceId && (
          <AddAttributeModal
            open={addModalOpen}
            onClose={() => setAddModalOpen(false)}
            onSuccess={handleAttributeSuccess}
            deviceId={deviceId}
            defaultScope={scopeFilter as 'SERVER_SCOPE' | 'SHARED_SCOPE'}
          />
        )}

        {/* Edit Attribute Modal */}
        {deviceId && (
          <EditAttributeModal
            open={editModalOpen}
            onClose={() => setEditModalOpen(false)}
            onSuccess={handleAttributeSuccess}
            deviceId={deviceId}
            attribute={selectedAttribute}
            currentScope={selectedAttribute?.scope || scopeFilter}
          />
        )}

        {/* Delete Confirmation Dialog */}
        <ConfirmationDialog
          open={deleteConfirmOpen}
          onClose={() => setDeleteConfirmOpen(false)}
          onConfirm={confirmDeleteAttribute}
          title={t('pages.deviceAttributes.deleteConfirmTitle')}
          message={t('pages.deviceAttributes.deleteConfirmMessage', {
            key: attributeToDelete?.key || '',
          })}
        />
      </Box>
    </ErrorBoundary>
  );
};
