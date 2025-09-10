import React, { useState } from 'react';
import { Typography, Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DashboardList from '../components/dashboards/DashboardList';
import { AddDashboardModal } from '../components/dashboards/AddDashboardModal';

export const DashboardsPage: React.FC = () => {
  const { t } = useTranslation();
  const [isModalOpen, setModalOpen] = useState(false);

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
        {t('pages.dashboards.title')}
      </Typography>
      <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
        {t('pages.dashboards.subtitle')}
      </Typography>
      <Box sx={{ mb: 4 }}>
        <Button variant="contained" onClick={() => setModalOpen(true)}>
          Create Dashboard
        </Button>
      </Box>
      <DashboardList />
      <AddDashboardModal open={isModalOpen} onClose={() => setModalOpen(false)} />
    </Box>
  );
};
