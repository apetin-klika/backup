import React, { useState } from 'react';
import { useDeleteDashboardMutation, useGetDashboardsQuery } from '../../store/api/dashboardsApi';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { useTranslation } from 'react-i18next';
import type { Dashboard } from '../../types';
import { Grid, Card, CardContent, CardActions, IconButton } from '@mui/material';
import { showSuccess, showError } from '../../store/slices/notificationSlice';
import { ConfirmationDialog } from '../common';
import { AddDashboardModal } from './AddDashboardModal';
import type { DashboardFormData } from '../../schemas/validationSchemas';

const DashboardList: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    data: dashboards = { data: [], totalPages: 0, totalElements: 0, hasNext: false },
    isLoading: dashboardsLoading,
    isError: dashboardsError,
  } = useGetDashboardsQuery();

  const [deleteDashboard] = useDeleteDashboardMutation();

  // State for editing
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingDashboard, setEditingDashboard] = useState<DashboardFormData | null>(null);

  // State for delete confirmation
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingDashboard, setDeletingDashboard] = useState<Dashboard | null>(null);

  const handleEdit = ({ assignedCustomers, ...rest }: Dashboard) => {
    setEditingDashboard({
      ...rest,
      assignedCustomers: assignedCustomers?.map((customer) => customer.id) || [],
      deviceProfileId: rest.config?.filters?.deviceProfileId || '',
    });
    setEditModalOpen(true);
  };

  const handleEditSuccess = () => {
    setEditModalOpen(false);
    setEditingDashboard(null);
  };

  const handleDelete = (dashboard: Dashboard) => {
    setDeletingDashboard(dashboard);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (deletingDashboard) {
      try {
        await deleteDashboard(deletingDashboard.id).unwrap();
        showSuccess(t('pages.dashboards.dashboardDeleted', { name: deletingDashboard.title }));
      } catch (error: any) {
        showError(t('pages.dashboards.deleteError'));
      }
      setDeleteDialogOpen(false);
      setDeletingDashboard(null);
    }
  };

  const handleOpenDashboard = (dashboard: Dashboard) => {
    navigate(`/dashboards/${dashboard.id}`);
  };

  const handleEditDashboard = (event: React.MouseEvent, dashboard: Dashboard) => {
    event.stopPropagation();
    handleEdit(dashboard);
  };

  const handleDeleteDashboard = (event: React.MouseEvent, dashboard: Dashboard) => {
    event.stopPropagation();
    handleDelete(dashboard);
  };

  return (
    <>
      {dashboardsLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <Typography>{t('common.loading')}</Typography>
        </Box>
      ) : dashboardsError ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <Typography color="error">{t('pages.devices.loadingError')}</Typography>
        </Box>
      ) : (
        <Grid container spacing={2}>
          {dashboards.data.map((dashboard: Dashboard) => (
            <Grid size={{ xs: 12, md: 4, sm: 6 }} key={dashboard.id}>
              <Card variant="outlined" sx={{ cursor: 'pointer' }} onClick={() => handleOpenDashboard(dashboard)}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {dashboard.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {dashboard.description}
                  </Typography>
                </CardContent>
                <CardActions>
                  <IconButton aria-label="edit" onClick={(event) => handleEditDashboard(event, dashboard)}>
                    <EditIcon />
                  </IconButton>
                  <IconButton aria-label="delete" onClick={(event) => handleDeleteDashboard(event, dashboard)}>
                    <DeleteIcon />
                  </IconButton>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
      {editingDashboard && (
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
        title={t('pages.dashboards.deleteTitle')}
        message={t('pages.dashboards.deleteConfirm', { name: deletingDashboard?.title })}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={confirmDelete}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />
    </>
  );
};

export default DashboardList;
