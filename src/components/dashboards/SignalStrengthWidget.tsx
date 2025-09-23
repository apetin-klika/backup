import { Box, Card, CardContent, Typography } from '@mui/material';
import type { DeviceSnapshot } from '../devices/map/utils';
import { useSensorDataLabels } from './utils';
import { useTranslation } from 'react-i18next';

interface SignalStrengthProps {
  snapshot: DeviceSnapshot;
}

const barSx = {
  width: '14%',
  marginLeft: '1%',
  minHeight: '20%',
  display: 'inline-block',
  backgroundColor: '#fafafa',
  border: 'thin solid #f3f3f3',
};

const barLevelMap = {
  5: 'good',
  4: 'good',
  3: 'good',
  2: 'ok',
  1: 'bad',
};

const getBarStyles = (bars: number) => {
  const levelStr = barLevelMap[bars as keyof typeof barLevelMap];
  let backgroundColor = '#fafafa';
  let border = 'thin solid #f3f3f3';
  if (levelStr === 'good') {
    backgroundColor = '#16a085';
    border = `thin solid ${backgroundColor}`;
  } else if (levelStr === 'ok') {
    backgroundColor = '#f1c40f';
    border = `thin solid ${backgroundColor}`;
  } else if (levelStr === 'bad') {
    backgroundColor = '#e74c3c';
    border = `thin solid ${backgroundColor}`;
  }
  return { backgroundColor, border };
};

export const SignalStrength = ({ snapshot }: SignalStrengthProps) => {
  const { t } = useTranslation();
  const { getSignalStrength } = useSensorDataLabels();
  const { label, bars } = getSignalStrength(snapshot?.rssi);
  const barStyles = getBarStyles(bars);

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography gutterBottom variant="h5" component="div">
          {t('pages.dashboards.sensorData.signalStrength')}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', height: '70%', p: 1 }}>
          <Box id="signal" sx={{ display: 'inline-block', width: '80px', height: '50px' }}>
            {Array.from({ length: 5 }, (_, index) => (
              <Box
                key={index}
                sx={{ ...barSx, height: `${(index + 1) * 20}%`, ...(index + 1 <= bars ? barStyles : {}) }}
              ></Box>
            ))}
          </Box>

          <Box id="signalCon" sx={{ fontSize: '2.5rem', fontWeight: '200' }}>
            {label}
            <br />
          </Box>
          <Box sx={{ fontSize: '1.2rem', fontWeight: '200', color: '#999' }}>(-{snapshot?.rssi} dB) &nbsp;</Box>
        </Box>
      </CardContent>
    </Card>
  );
};
