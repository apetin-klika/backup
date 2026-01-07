import { Box, Card, CardContent, Typography } from '@mui/material';
import type { DeviceSnapshot } from '../devices/map/utils';
import { useSensorDataLabels } from './utils';
import { useTranslation } from 'react-i18next';
import { CHART_COLORS } from '../../constants/chartColors';

interface SignalStrengthProps {
  snapshot?: DeviceSnapshot;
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
    backgroundColor = CHART_COLORS.success;
    border = `thin solid ${backgroundColor}`;
  } else if (levelStr === 'ok') {
    backgroundColor = CHART_COLORS.warning;
    border = `thin solid ${backgroundColor}`;
  } else if (levelStr === 'bad') {
    backgroundColor = CHART_COLORS.alert;
    border = `thin solid ${backgroundColor}`;
  }
  return { backgroundColor, border };
};

export const SignalStrength = ({ snapshot }: SignalStrengthProps) => {
  const { t } = useTranslation();
  const { getSignalStrength } = useSensorDataLabels();
  const { label, bars } = getSignalStrength(snapshot?.rssi ?? null);
  const barStyles = getBarStyles(bars);

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardContent
        sx={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          py: { xs: 1.5, sm: 2 },
          '&:last-child': {
            paddingBottom: { xs: '12px', sm: '16px' },
          },
        }}
      >
          <Typography
            variant="body2"
            sx={{
              fontSize: { xs: '0.7rem', sm: '0.75rem', xl: '0.8rem' },
              color: 'text.secondary',
              fontWeight: 500,
              mb: 0.5,
            }}
          >

          {t('pages.dashboards.sensorData.signalStrength')}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexGrow: 1,
            gap: { xs: 2, sm: 3 },
            px: { xs: 1, sm: 2 },
          }}
        >
          <Box
            id="signal"
            sx={{
              display: 'inline-block',
              width: { xs: '60px', sm: '65px', xl: '70px' },
              height: { xs: '35px', sm: '38px', xl: '45px' },
              flexShrink: 0,
            }}
          >
            {Array.from({ length: 5 }, (_, index) => (
              <Box
                key={index}
                sx={{
                  ...barSx,
                  height: `${(index + 1) * 20}%`,
                  ...(index + 1 <= bars ? barStyles : {}),
                  transition: 'all 0.3s ease',
                }}
              />
            ))}
          </Box>

          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 0.25,
              flexGrow: 1,
            }}
          >
            <Typography
              variant="h6"
              sx={{
                fontSize: { xs: '1.25rem', sm: '1.4rem', xl: '1.5rem' },
                fontWeight: 500,
                color: barStyles.backgroundColor,
                lineHeight: 1,
              }}
            >
              {label}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontSize: { xs: '0.75rem', sm: '0.85rem' },
                fontWeight: 400,
                color: 'text.secondary',
              }}
            >
              -{snapshot?.rssi} dB
            </Typography>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};
