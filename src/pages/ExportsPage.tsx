import React from 'react';
import { Box, Typography, Paper, Container } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ErrorBoundary } from '../components/common';

export const ExportsPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ErrorBoundary>
      <Container maxWidth="xl">
        <Box sx={{ py: 3 }}>
          <Typography variant="h4" component="h1" gutterBottom>
            {t('common.exports')}
          </Typography>
          
          <Paper sx={{ p: 3, mt: 3 }}>
            <Typography variant="body1" color="text.secondary">
              {t('pages.exports.comingSoon')}
            </Typography>
          </Paper>
        </Box>
      </Container>
    </ErrorBoundary>
  );
};
