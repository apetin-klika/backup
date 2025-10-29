import { Box } from '@mui/material';
import awareLogo from '../../assets/aware_logo_grey.png';
import { Link } from 'react-router-dom';

interface LogoProps {
  background?: boolean;
  imageStyle?: React.CSSProperties;
}

export const Logo = ({ background = true, imageStyle }: LogoProps) => {
  return (
    <Box sx={{ height: 40 }}>
      <Link to="https://awaremonitoringsystems.com/">
        <img
          src={awareLogo}
          alt="AWARE"
          style={{
            width: '100%',
            maxWidth: 136,
            height: '100%',
            backgroundColor: background ? 'hsl(0, 0%, 90%)' : 'transparent',
            objectFit: 'contain',
            ...imageStyle,
          }}
        />
      </Link>
    </Box>
  );
};
