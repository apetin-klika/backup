import React from 'react';
import { Typography, Box } from '@mui/material';
import { useTranslation } from 'react-i18next';

export const DeviceDashboardPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 500 }}>
        {t('pages.dashboards.comingSoon')}
      </Typography>
    </Box>
  );
};
