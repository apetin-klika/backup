import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export const NoAccessPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <Box sx={{ textAlign: 'center', mt: 8 }}>
      <Typography variant="h4" color="text.secondary" gutterBottom>
        {t('pages.errors.403.title')}
      </Typography>
      <Typography variant="h6" color="text.secondary" sx={{ mb: 4 }}>
        {t('pages.errors.403.message')}
      </Typography>
      <Button variant="contained" onClick={() => navigate('/')}>
        {t('pages.errors.403.link')}
      </Button>
    </Box>
  );
};
