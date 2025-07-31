import React, { useCallback, useState } from 'react';
import { Typography, Box, List, Paper, IconButton } from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { TenantListItem } from '../components/tenants/TenantListItem';
import { TenantDetailsModal } from '../components/tenants/TenantDetailsModal';
import { AddTenantModal } from '../components/tenants/AddTenantModal';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { useNotification } from '../hooks/useNotification';
import { useAppSelector, useAppDispatch } from '../store';
import { addTenant, deleteTenant } from '../store/slices/tenantsSlice';
import { generateUUID } from '../utils/uuid';
import type { Tenant } from '../types/tenant';

export const TenantsPage: React.FC = () => {
  const { t } = useTranslation();
  const { showSuccess } = useNotification();
  const dispatch = useAppDispatch();
  const tenants = useAppSelector(state => state.tenants.tenants);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [tenantToDelete, setTenantToDelete] = useState<Tenant | null>(null);

  const handleTenantClick = useCallback((tenant: Tenant) => {
    setSelectedTenant(tenant);
    setModalOpen(true);
  }, []);

  const handleModalClose = useCallback(() => {
    setModalOpen(false);
    setSelectedTenant(null);
  }, []);

  const handleTenantDelete = useCallback((tenantId: string) => {
    const tenant = tenants.find(t => t.id === tenantId);
    if (tenant) {
      setTenantToDelete(tenant);
      setDeleteConfirmOpen(true);
    }
  }, [tenants]);

  const handleDeleteConfirm = useCallback(() => {
    if (tenantToDelete) {
      dispatch(deleteTenant(tenantToDelete.id));
      showSuccess(t('pages.tenants.tenantDeleted', { name: tenantToDelete.title }));
      setTenantToDelete(null);
    }
    setDeleteConfirmOpen(false);
  }, [tenantToDelete, showSuccess, dispatch, t]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteConfirmOpen(false);
    setTenantToDelete(null);
  }, []);

  const handleAddTenant = useCallback(() => {
    setAddModalOpen(true);
  }, []);

  const handleAddModalClose = useCallback(() => {
    setAddModalOpen(false);
  }, []);

  const handleAddTenantSave = useCallback((tenantData: Omit<Tenant, 'id' | 'createdTime' | 'searchText' | 'updatedTime'>) => {
    const now = Date.now();
    const timestamp = {
      seconds: Math.floor(now / 1000),
      nanoseconds: (now % 1000) * 1000000,
    };
    
    const newTenant: Tenant = {
      ...tenantData,
      id: generateUUID(),
      createdTime: timestamp,
      updatedTime: timestamp,
      searchText: `${tenantData.title} ${tenantData.name} ${tenantData.email}`.toLowerCase(),
    };
    
    dispatch(addTenant(newTenant));
    setAddModalOpen(false);
    showSuccess(t('pages.tenants.tenantAdded', { name: newTenant.title }));
  }, [showSuccess, dispatch, t]);

  return (
    <ErrorBoundary>
      <Box>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
          {t('pages.tenants.title')}
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
          {t('pages.tenants.subtitle')}
        </Typography>

        {tenants.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6" color="text.secondary">
              {t('pages.tenants.noTenantsFound')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {t('pages.tenants.noTenantsMessage')}
            </Typography>
          </Paper>
        ) : (
          <Paper sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="subtitle2" color="textSecondary" sx={{ fontWeight: 500 }}>
                {t('pages.tenants.tenantOrganizations')} ({tenants.length})
              </Typography>
              <IconButton
                onClick={handleAddTenant}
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
            </Box>
            <List sx={{ p: 0 }}>
              {tenants.map((tenant) => (
                <TenantListItem
                  key={tenant.id}
                  tenant={tenant}
                  onClick={handleTenantClick}
                  onDelete={handleTenantDelete}
                />
              ))}
            </List>
          </Paper>
        )}

        <TenantDetailsModal
          open={modalOpen}
          onClose={handleModalClose}
          tenant={selectedTenant}
        />

        <AddTenantModal
          open={addModalOpen}
          onClose={handleAddModalClose}
          onSave={handleAddTenantSave}
        />

        <ConfirmationDialog
          open={deleteConfirmOpen}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          title={t('pages.tenants.deleteTenant')}
          message={
            tenantToDelete
              ? t('pages.tenants.deleteConfirmMessage', { name: tenantToDelete.title })
              : ''
          }
          severity="error"
        />
      </Box>
    </ErrorBoundary>
  );
};
