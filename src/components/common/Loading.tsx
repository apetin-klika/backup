import React from 'react';
import {
  Box,
  CircularProgress,
  Typography,
  Skeleton,
  LinearProgress,
} from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';

interface LoadingSpinnerProps {
  size?: number | string;
  color?: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' | 'inherit';
  message?: string;
  sx?: SxProps<Theme>;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 40,
  color = 'primary',
  message,
  sx,
}) => (
  <Box
    display="flex"
    flexDirection="column"
    alignItems="center"
    justifyContent="center"
    p={3}
    sx={sx}
  >
    <CircularProgress size={size} color={color} />
    {message && (
      <Typography variant="body2" color="text.secondary" mt={2}>
        {message}
      </Typography>
    )}
  </Box>
);

interface LoadingOverlayProps {
  isLoading: boolean;
  children: React.ReactNode;
  message?: string;
  backdrop?: boolean;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isLoading,
  children,
  message = 'Loading...',
  backdrop = true,
}) => (
  <Box position="relative">
    {children}
    {isLoading && (
      <Box
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        display="flex"
        alignItems="center"
        justifyContent="center"
        bgcolor={backdrop ? 'rgba(255, 255, 255, 0.8)' : 'transparent'}
        zIndex={1}
      >
        <LoadingSpinner message={message} />
      </Box>
    )}
  </Box>
);

interface LoadingPageProps {
  message?: string;
  fullHeight?: boolean;
}

export const LoadingPage: React.FC<LoadingPageProps> = ({
  message = 'Loading...',
  fullHeight = true,
}) => (
  <Box
    display="flex"
    flexDirection="column"
    alignItems="center"
    justifyContent="center"
    minHeight={fullHeight ? '100vh' : '400px'}
    p={3}
  >
    <LoadingSpinner size={60} message={message} />
  </Box>
);

interface PageLoadingBarProps {
  isLoading: boolean;
}

export const PageLoadingBar: React.FC<PageLoadingBarProps> = ({ isLoading }) => (
  <Box
    position="fixed"
    top={0}
    left={0}
    right={0}
    zIndex={1301}
    height={4}
  >
    {isLoading && <LinearProgress />}
  </Box>
);

interface SkeletonLoaderProps {
  variant?: 'text' | 'rectangular' | 'circular';
  width?: number | string;
  height?: number | string;
  count?: number;
  sx?: SxProps<Theme>;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  variant = 'text',
  width,
  height,
  count = 1,
  sx,
}) => (
  <Box>
    {Array.from({ length: count }).map((_, index) => (
      <Skeleton
        key={index}
        variant={variant}
        width={width}
        height={height}
        sx={{ ...sx, mb: index < count - 1 ? 1 : 0 }}
      />
    ))}
  </Box>
);

// Table skeleton for loading states in lists/tables
export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 5,
  cols = 4,
}) => (
  <Box>
    {Array.from({ length: rows }).map((_, rowIndex) => (
      <Box key={rowIndex} display="flex" gap={2} mb={1}>
        {Array.from({ length: cols }).map((_, colIndex) => (
          <Skeleton
            key={colIndex}
            variant="text"
            width={`${100 / cols}%`}
            height={40}
          />
        ))}
      </Box>
    ))}
  </Box>
);

// Card skeleton for loading cards
export const CardSkeleton: React.FC<{ count?: number }> = ({ count = 3 }) => (
  <Box>
    {Array.from({ length: count }).map((_, index) => (
      <Box key={index} mb={2} p={2} border="1px solid" borderColor="divider" borderRadius={1}>
        <Skeleton variant="text" width="60%" height={24} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="100%" height={20} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="80%" height={20} />
      </Box>
    ))}
  </Box>
);
