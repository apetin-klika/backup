import React from 'react';
import { Box } from '@mui/material';

interface GridLayoutProps {
  children: React.ReactNode;
  columns?: {
    xs?: string;
    sm?: string;
    md?: string;
    lg?: string;
  };
  gap?: number;
  spacing?: number;
}

export const GridLayout: React.FC<GridLayoutProps> = ({
  children,
  columns = { xs: '1fr', sm: '1fr 1fr' },
  gap = 2,
  spacing,
}) => {
  return (
    <Box 
      sx={{ 
        display: 'grid', 
        gridTemplateColumns: columns, 
        gap,
        mb: spacing || 0
      }}
    >
      {children}
    </Box>
  );
};