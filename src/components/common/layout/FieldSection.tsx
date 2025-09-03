import React from 'react';
import { Typography, Box } from '@mui/material';

interface FieldSectionProps {
  title: string;
  children?: React.ReactNode;
  spacing?: number;
}

export const FieldSection: React.FC<FieldSectionProps> = ({
  title,
  children,
  spacing = 3,
}) => {
  return (
    <Box sx={{ mb: spacing }}>
      <Typography variant="subtitle2" gutterBottom color="textSecondary" sx={{ mb: 1.5 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
};