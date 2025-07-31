import React from 'react';
import { Typography, Box } from '@mui/material';
import { useTranslation } from 'react-i18next';

export const DashboardsPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
        {t('pages.dashboards.title')}
      </Typography>
      <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 4 }}>
        {t('pages.dashboards.subtitle')}
      </Typography>
      <Typography variant="body1">
        {t('pages.dashboards.comingSoon')}
      </Typography>
    </Box>
  );
};
