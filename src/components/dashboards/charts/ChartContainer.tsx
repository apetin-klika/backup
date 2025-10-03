import { Box, Typography, CircularProgress, IconButton, Dialog, DialogContent } from '@mui/material';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import FullscreenExitIcon from '@mui/icons-material/FullscreenExit';
import { t } from 'i18next';
import { ResponsiveContainer, type ResponsiveContainerProps } from 'recharts';
import { useState } from 'react';

interface ChartContainerProps {
  isLoading?: boolean;
  title: string;
  children: ResponsiveContainerProps['children'];
}
interface ChartContentProps extends ChartContainerProps {
  isExpanded: boolean;
  setFullscreenChart: (state: boolean) => void;
}

const ChartContent = ({ isLoading, title, children, isExpanded, setFullscreenChart }: ChartContentProps) => {
  return (
    <Box
      sx={{
        width: '100%',
        height: isExpanded ? '100%' : { xs: '300px', md: '400px' },
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2 }}>
        <Typography variant="h6">{title}</Typography>
        {isExpanded ? (
          <IconButton onClick={() => setFullscreenChart(false)} aria-label={t('common.exitFullscreen')}>
            <FullscreenExitIcon />
          </IconButton>
        ) : (
          <IconButton onClick={() => setFullscreenChart(true)} aria-label={t('common.fullscreen')}>
            <FullscreenIcon />
          </IconButton>
        )}
      </Box>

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

export const ChartContainer = (props: ChartContainerProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!isExpanded) {
    return <ChartContent isExpanded={isExpanded} setFullscreenChart={setIsExpanded} {...props} />;
  }

  return (
    <Dialog
      open={true}
      onClose={() => setIsExpanded(false)}
      fullScreen
      PaperProps={{ sx: { bgcolor: 'background.default' } }}
    >
      <DialogContent sx={{ p: 0, height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ flex: 1, p: 2 }}>
          <ChartContent isExpanded={isExpanded} setFullscreenChart={setIsExpanded} {...props} />
        </Box>
      </DialogContent>
    </Dialog>
  );
};
