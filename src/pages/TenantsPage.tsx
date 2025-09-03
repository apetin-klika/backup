import React, { useCallback, useState, useMemo, useEffect } from 'react';
import {
  Typography,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Checkbox,
  IconButton,
  Toolbar,
  TextField,
  InputAdornment,
  Menu,
  MenuItem,
  Tooltip,
  alpha,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  MoreVert as MoreVertIcon,
  Visibility as ViewIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { TenantDetailsModal } from '../components/tenants/TenantDetailsModal';
import { AddTenantModal } from '../components/tenants/AddTenantModal';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { useNotification } from '../hooks/useNotification';
import { 
  useGetTenantsQuery, 
  useDeleteTenantMutation,
  useSaveTenantMutation 
} from '../store/api';
import type { Tenant } from '../types/tenant';

interface HeadCell {
  disablePadding: boolean;
  id: keyof Tenant;
  numeric: boolean;
}

const headCells: readonly HeadCell[] = [
  { id: 'title', numeric: false, disablePadding: false },
  { id: 'email', numeric: false, disablePadding: false },
  { id: 'phone', numeric: false, disablePadding: false },
  { id: 'city', numeric: false, disablePadding: false },
  { id: 'state', numeric: false, disablePadding: false },
  { id: 'country', numeric: false, disablePadding: false },
  { id: 'createdTime', numeric: false, disablePadding: false },
];

interface EnhancedTableProps {
  numSelected: number;
  onSelectAllClick: (event: React.ChangeEvent<HTMLInputElement>) => void;
  rowCount: number;
}

function EnhancedTableHead(props: EnhancedTableProps) {
  const { onSelectAllClick, numSelected, rowCount } = props;
  const { t } = useTranslation();

  const getHeaderLabel = (headCell: HeadCell) => {
    switch (headCell.id) {
      case 'title':
        return t('pages.tenants.title_field');
      case 'email':
        return t('pages.tenants.email');
      case 'phone':
        return t('pages.tenants.phone');
      case 'city':
        return t('pages.tenants.city');
      case 'state':
        return t('pages.tenants.state');
      case 'country':
        return t('pages.tenants.country');
      case 'createdTime':
        return t('pages.tenants.createdTime');
      default:
        return '####';
    }
  };

  return (
    <TableHead>
      <TableRow>
        <TableCell padding="checkbox">
          <Checkbox
            color="primary"
            indeterminate={numSelected > 0 && numSelected < rowCount}
            checked={rowCount > 0 && numSelected === rowCount}
            onChange={onSelectAllClick}
            inputProps={{
              'aria-label': t('pages.tenants.selectAllTenants'),
            }}
          />
        </TableCell>
        {headCells.map((headCell) => (
          <TableCell
            key={headCell.id}
            align={headCell.numeric ? 'right' : 'left'}
            padding={headCell.disablePadding ? 'none' : 'normal'}
          >
            {getHeaderLabel(headCell)}
          </TableCell>
        ))}
        <TableCell align="right">{t('pages.tenants.actions')}</TableCell>
      </TableRow>
    </TableHead>
  );
}

interface EnhancedTableToolbarProps {
  numSelected: number;
  onDeleteSelected: () => void;
  onAddTenant: () => void;
  searchTerm: string;
  onSearchChange: (value: string) => void;
}

function EnhancedTableToolbar(props: EnhancedTableToolbarProps) {
  const { numSelected, onDeleteSelected, onAddTenant, searchTerm, onSearchChange } = props;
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
          {numSelected} {t('pages.tenants.selected')}
        </Typography>
      ) : (
        <Box sx={{ flex: '1 1 100%', display: 'flex', alignItems: 'center', gap: 1 }}>
          <TextField
            size="small"
            placeholder={t('pages.tenants.searchTenants')}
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
          <Tooltip title={t('pages.tenants.addTenant')}>
            <IconButton
              onClick={onAddTenant}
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

        {numSelected > 0 && (
          <Tooltip title={t('pages.tenants.deleteSelected')}>
            <IconButton onClick={onDeleteSelected}>
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </Toolbar>
  );
}

export const TenantsPage: React.FC = () => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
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
    textSearch: debouncedSearchTerm || undefined,
    limit: rowsPerPage,
  });

  const [deleteTenantMutation] = useDeleteTenantMutation();
  const [saveTenantMutation] = useSaveTenantMutation();

  // Extract tenants and pagination info from API response
  const tenants = useMemo(() => tenantsData?.tenants || [], [tenantsData?.tenants]);
  const totalElements = tenantsData?.totalElements || 0;

  // For client-side pagination (since API might not support pagination yet)
  const paginatedTenants = useMemo(() => {
    const start = page * rowsPerPage;
    return tenants.slice(start, start + rowsPerPage);
  }, [tenants, page, rowsPerPage]);

  // Event handlers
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
      const deletedCount = selected.length;
      
      // Delete tenants one by one
      for (const tenantId of selected) {
        await deleteTenantMutation(tenantId).unwrap();
      }
      
      setSelected([]);
      showSuccess(t('pages.tenants.tenantsDeleted', { count: deletedCount }));
      setBulkDeleteConfirmOpen(false);
      refetchTenants();
    } catch (error) {
      console.error('Failed to delete tenants:', error);
      showError(t('pages.tenants.deleteError'));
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
        showError(t('pages.tenants.addError'));
      }
    },
    [showSuccess, showError, saveTenantMutation, t, refetchTenants],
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
        showError(t('pages.tenants.deleteError'));
      }
    }
  }, [tenantToDelete, showSuccess, showError, deleteTenantMutation, t, refetchTenants]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteConfirmOpen(false);
    setTenantToDelete(null);
  }, []);

  const isSelected = useCallback((id: string) => selected.indexOf(id) !== -1, [selected]);

  const formatTimestamp = useCallback((timestamp: { seconds: number; nanoseconds: number }) => {
    return new Date(timestamp.seconds * 1000).toLocaleDateString();
  }, []);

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
          <EnhancedTableToolbar
            numSelected={selected.length}
            onDeleteSelected={handleDeleteSelected}
            onAddTenant={handleAddTenant}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
          />

          {tenantsError && (
            <Alert severity="error" sx={{ m: 2 }}>
              {t('pages.tenants.loadError')}
            </Alert>
          )}

          <TableContainer>
            <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle" size="small">
              <EnhancedTableHead
                numSelected={selected.length}
                onSelectAllClick={handleSelectAllClick}
                rowCount={paginatedTenants.length}
              />
              <TableBody>
                {tenantsLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                      <CircularProgress size={40} />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                        {t('common.loading')}...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : paginatedTenants.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">
                        {searchTerm ? t('pages.tenants.noSearchResults') : t('common.noDataFound')}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedTenants.map((tenant, index) => {
                    const isItemSelected = isSelected(tenant.id);
                    const labelId = `enhanced-table-checkbox-${index}`;

                    return (
                      <TableRow
                        hover
                        onClick={() => handleTenantClick(tenant)}
                        role="checkbox"
                        aria-checked={isItemSelected}
                        tabIndex={-1}
                        key={tenant.id}
                        selected={isItemSelected}
                        sx={{ cursor: 'pointer' }}
                      >
                        <TableCell padding="checkbox">
                          <Checkbox
                            color="primary"
                            checked={isItemSelected}
                            inputProps={{
                              'aria-labelledby': labelId,
                            }}
                            onClick={(event) => {
                              event.stopPropagation();
                              handleClick(event, tenant.id);
                            }}
                          />
                        </TableCell>
                        <TableCell component="th" id={labelId} scope="row">
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                {tenant.title}
                              </Typography>
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell>{tenant.email || '—'}</TableCell>
                        <TableCell>{tenant.phone || '—'}</TableCell>
                        <TableCell>{tenant.city || '—'}</TableCell>
                        <TableCell>{tenant.state || '—'}</TableCell>
                        <TableCell>{tenant.country || '—'}</TableCell>
                        <TableCell>{formatTimestamp(tenant.createdTime)}</TableCell>
                        <TableCell align="right">
                          <IconButton size="small" onClick={(event) => handleRowMenuOpen(event, tenant.id)}>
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
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={totalElements}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage={t('pagination.rowsPerPage')}
            labelDisplayedRows={({ from, to, count }) => t('pagination.displayedRows', { from, to, count })}
          />
        </Paper>

        <Menu anchorEl={rowMenuAnchor} open={Boolean(rowMenuAnchor)} onClose={handleRowMenuClose}>
          <MenuItem onClick={handleViewTenant}>
            <ViewIcon fontSize="small" sx={{ mr: 1 }} />
            {t('common.viewDetails')}
          </MenuItem>
          <MenuItem onClick={handleDeleteTenant} sx={{ color: 'error.main' }}>
            <DeleteIcon fontSize="small" sx={{ mr: 1 }} />
            {t('common.delete')}
          </MenuItem>
        </Menu>

        <TenantDetailsModal open={modalOpen} onClose={handleModalClose} tenant={selectedTenant} />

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
