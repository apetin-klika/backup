import React from 'react';
import { List, ListItemButton, ListItemText, Typography } from '@mui/material';
import { BaseDetailsModal } from '../common/modals/BaseDetailsModal';
import type { DashboardPreview } from '../../types/dashboard';

interface DashboardsListPreviewModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  loading: boolean;
  isError: boolean;
  dashboards: DashboardPreview[];
  noDataText: string;
  untitledDashboardText: string;
  onSelectDashboard: (dashboardId: string) => void;
}

export const DashboardsListPreviewModal: React.FC<DashboardsListPreviewModalProps> = ({
  open,
  onClose,
  title,
  loading,
  isError,
  dashboards,
  noDataText,
  untitledDashboardText,
  onSelectDashboard,
}) => {
  return (
    <BaseDetailsModal
      open={open}
      onClose={onClose}
      title={title}
      maxWidth="sm"
      fullWidth
      autoHeight
      loading={loading}
    >
      {!loading && !isError && dashboards.length === 0 && (
        <Typography color="text.secondary">{noDataText}</Typography>
      )}

      {!loading && !isError && dashboards.length > 0 && (
        <List disablePadding>
          {dashboards.map((dashboard) => (
            <React.Fragment key={dashboard.id}>
              <ListItemButton onClick={() => onSelectDashboard(dashboard.id)}>
                <ListItemText primary={dashboard.title || untitledDashboardText} />
              </ListItemButton>
            </React.Fragment>
          ))}
        </List>
      )}
    </BaseDetailsModal>
  );
};