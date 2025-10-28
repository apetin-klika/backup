import { Box } from '@mui/material';
import awareLogo from '../../assets/aware_logo.png';

interface LogoProps {
  background?: boolean;
}

export const Logo = ({ background = true }: LogoProps) => {
  return (
    <Box sx={{ height: 64 }}>
      <img
        src={awareLogo}
        alt="AWARE"
        style={{
          height: '100%',
          width: '100%',
          backgroundColor: background ? 'hsl(0, 0%, 90%)' : 'transparent',
        }}
      />
    </Box>
  );
};
