import { Box, Typography, CircularProgress } from '@mui/material';
import { ResponsiveContainer, type ResponsiveContainerProps } from 'recharts';

export const ChartContainer = ({
  children,
  isLoading,
  title,
}: {
  isLoading?: boolean;
  title: string;
  children: ResponsiveContainerProps['children'];
}) => {
  return (
    <Box sx={{ width: '100%', height: { xs: '300px', md: '400px' }, display: 'flex', flexDirection: 'column' }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        {title}
      </Typography>
      {isLoading ? (
        <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      )}
    </Box>
  );
};
