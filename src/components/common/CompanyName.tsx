import React from 'react';
import { Typography, Skeleton } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGetCustomerShortInfoQuery } from '../../store/api/customersApi';

interface CompanyNameProps {
  customerId: string;
  variant?: 'body1' | 'body2' | 'caption';
  fontWeight?: number | string;
}

export const CompanyName: React.FC<CompanyNameProps> = ({ 
  customerId, 
  variant = 'body1',
  fontWeight = 500 
}) => {
  const { t } = useTranslation();
  
  const {
    data: customer,
    error,
    isLoading,
  } = useGetCustomerShortInfoQuery(customerId, {
    skip: !customerId,
  });

  if (isLoading) {
    return <Skeleton variant="text" width={120} />;
  }

  if (error || !customer) {
    return (
      <Typography variant={variant} color="text.secondary" sx={{ fontStyle: 'italic' }}>
        {t('common.unassigned')}
      </Typography>
    );
  }

  return (
    <Typography variant={variant} sx={{ fontWeight }}>
      {customer.title}
    </Typography>
  );
};
