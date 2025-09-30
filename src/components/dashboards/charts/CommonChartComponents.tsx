import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { XAxis } from 'recharts';
import { chartLabelStyle } from './constants';

export const CommonChartComponents = () => {
  const { t } = useTranslation();

  return (
    <>
      <XAxis
        dataKey="timestamp"
        tickFormatter={(ts) => dayjs(ts).format('MMM DD HH:mm')}
        type="number"
        label={{
          value: t('pages.dashboards.sensorData.time'),
          position: 'insideBottom',
          offset: -20,
          ...chartLabelStyle,
        }}
        domain={['auto', 'auto']}
        tickLine={false}
        tick={{ fontSize: 12 }}
        padding={{ left: 40 }}
      />
    </>
  );
};
