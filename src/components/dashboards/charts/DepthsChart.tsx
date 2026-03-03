import React, { useMemo } from 'react';
import { LineChart, Tooltip, CartesianGrid } from 'recharts';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useSensorChart, type SensorChartProps } from './useSensorChart';
import { CommonChartComponents } from './components/CommonChartComponents';
import { ChartContainer } from './components/ChartContainer';
import { CustomYAxis } from './components/CustomYAxis';
import { CustomLine } from './components/CustomLine';
import { CollapsibleLegend } from './components/CollapsibleLegend';
import { CHART_COLOR_MAP, getDeviceComparisonColor } from '../../../utils/chartUtils';
import { parseFloatMetric } from '../../../utils/parseFloatMetric';

export const DepthsChart: React.FC<SensorChartProps> = ({
  data,
  isLoading,
  multiDeviceData,
  deviceNames,
  initialActiveLines,
  onActiveLinesChange,
}) => {
  const { t } = useTranslation();

  // Determine if we're showing multi-device comparison
  const isMultiDevice = multiDeviceData && Object.keys(multiDeviceData).length > 1;
  const actualMultiDeviceData = isMultiDevice ? multiDeviceData : undefined;

  // Build chart IDs dynamically
  const chartIds = useMemo(() => {
    if (isMultiDevice && actualMultiDeviceData) {
      const ids: string[] = [];
      Object.keys(actualMultiDeviceData).forEach((deviceId) => {
        ids.push(`${deviceId}_depth1`, `${deviceId}_depthMm`, `${deviceId}_anyAlert`, `${deviceId}_msl`);
      });
      return ids;
    }
    return ['depth1', 'depthMm', 'anyAlert', 'msl'];
  }, [isMultiDevice, actualMultiDeviceData]);

  const { activeLines, handleLegendClick, renderColorfulLegendText } = useSensorChart({
    chartIds,
    initialActiveLines,
    onActiveLinesChange,
  });

  const depthsData = useMemo(() => {
    // Multi-device mode
    if (isMultiDevice && actualMultiDeviceData) {
      const allData: Record<number, { timestamp: number } & Record<string, number | null>> = {};

      Object.entries(actualMultiDeviceData).forEach(([deviceId, deviceData]) => {
        // Process depth1
        (deviceData?.['depth1'] || []).forEach((point) => {
          if (!allData[point.ts]) {
            allData[point.ts] = { timestamp: point.ts };
          }

          const pointValue = parseFloatMetric(point.value);
          if (pointValue != null) {
            allData[point.ts][`${deviceId}_depth1`] = pointValue;
            allData[point.ts][`${deviceId}_depthMm`] = pointValue * 25.4;
          }
        });

        // Process NAVD88D1 (MSL)
        (deviceData?.['NAVD88D1'] || []).forEach((point) => {
          if (!allData[point.ts]) {
            allData[point.ts] = { timestamp: point.ts };
          }
          const pointValue = parseFloatMetric(point.value);
          if (pointValue != null) {
            allData[point.ts][`${deviceId}_msl`] = pointValue / 12;
          }
        });

        // Process depthInd (alert)
        (deviceData?.['depthInd'] || []).forEach((point) => {
          if (!allData[point.ts]) {
            allData[point.ts] = { timestamp: point.ts };
          }
          if (point.value === '1') {
            allData[point.ts][`${deviceId}_anyAlert`] = 1;
          }
        });
      });

      return Object.values(allData).sort((a, b) => a.timestamp - b.timestamp);
    }

    // Single device mode (original)
    if (!data) return [];

    const reducedData = [
      ...(data?.['depth1'] || []).map((d) => ({ ...d, type: 'depth1' })),
      ...(data?.['NAVD88D1'] || []).map((d) => ({ ...d, type: 'NAVD88D1' })),
      ...(data?.['depthInd'] || []).map((d) => ({
        ...d,
        type: 'alert',
      })),
    ].reduce((acc, curr) => {
      const parsedValue = parseFloatMetric(curr.value);
      if (acc.has(curr.ts)) {
        acc.set(curr.ts, {
          depth1: curr.type === 'depth1' && parsedValue != null ? parsedValue : (acc.get(curr.ts)?.depth1 ?? null),
          depthMm:
            curr.type === 'depth1' && parsedValue != null ? parsedValue * 25.4 : (acc.get(curr.ts)?.depthMm ?? null),
          msl: curr.type === 'NAVD88D1' && parsedValue != null ? parsedValue / 12 : (acc.get(curr.ts)?.msl ?? null),
          anyAlert: curr.type === 'alert' && curr.value === '1' ? 1 : (acc.get(curr.ts)?.anyAlert ?? null),
        });
      } else {
        acc.set(curr.ts, {
          depth1: curr.type === 'depth1' && parsedValue != null ? parsedValue : null,
          depthMm: curr.type === 'depth1' && parsedValue != null ? parsedValue * 25.4 : null,
          msl: curr.type === 'NAVD88D1' && parsedValue != null ? parsedValue / 12 : null,
          anyAlert: curr.type === 'alert' && curr.value === '1' ? 1 : null,
        });
      }
      return acc;
    }, new Map<number, { depth1: number | null; depthMm: number | null; msl: number | null; anyAlert: number | null }>());

    return Array.from(reducedData.entries()).map((d) => ({
      timestamp: d[0],
      depth1: d[1].depth1,
      depthMm: d[1].depthMm,
      msl: d[1].msl,
      anyAlert: d[1].anyAlert,
    }));
  }, [data, isMultiDevice, actualMultiDeviceData]);

  // Memoize min/max calculations to prevent recalculation on legend clicks
  const depthsMinMax = useMemo(() => {
    if (!depthsData.length)
      return {
        minDepth1: 0,
        maxDepth1: 100,
        minDepthMm: 0,
        maxDepthMm: 2540,
        minMsl: -10,
        maxMsl: 10,
        minAlert: 0,
        maxAlert: 1,
      };

    if (isMultiDevice && actualMultiDeviceData) {
      let minDepth1 = Infinity,
        maxDepth1 = -Infinity;
      let minDepthMm = Infinity,
        maxDepthMm = -Infinity;
      let minMsl = Infinity,
        maxMsl = -Infinity;
      let minAlert = Infinity,
        maxAlert = -Infinity;
      const deviceIds = Object.keys(actualMultiDeviceData);

      depthsData.forEach((d) => {
        deviceIds.forEach((id) => {
          const depth1 = d[`${id}_depth1`];
          const depthMm = d[`${id}_depthMm`];
          const msl = d[`${id}_msl`];
          const alert = d[`${id}_anyAlert`];

          if (depth1 != null) {
            if (depth1 < minDepth1) minDepth1 = depth1;
            if (depth1 > maxDepth1) maxDepth1 = depth1;
          }
          if (depthMm != null) {
            if (depthMm < minDepthMm) minDepthMm = depthMm;
            if (depthMm > maxDepthMm) maxDepthMm = depthMm;
          }
          if (msl != null) {
            if (msl < minMsl) minMsl = msl;
            if (msl > maxMsl) maxMsl = msl;
          }
          if (alert != null) {
            if (alert < minAlert) minAlert = alert;
            if (alert > maxAlert) maxAlert = alert;
          }
        });
      });

      return {
        minDepth1: minDepth1 === Infinity ? 0 : minDepth1,
        maxDepth1: maxDepth1 === -Infinity ? 100 : maxDepth1,
        minDepthMm: minDepthMm === Infinity ? 0 : minDepthMm,
        maxDepthMm: maxDepthMm === -Infinity ? 2540 : maxDepthMm,
        minMsl: minMsl === Infinity ? -10 : minMsl,
        maxMsl: maxMsl === -Infinity ? 10 : maxMsl,
        minAlert: minAlert === Infinity ? 0 : minAlert,
        maxAlert: maxAlert === -Infinity ? 1 : maxAlert,
      };
    }

    // Single device mode
    let minDepth1 = Infinity,
      maxDepth1 = -Infinity;
    let minDepthMm = Infinity,
      maxDepthMm = -Infinity;
    let minMsl = Infinity,
      maxMsl = -Infinity;
    let minAlert = Infinity,
      maxAlert = -Infinity;

    depthsData.forEach((d) => {
      if (d.depth1 != null) {
        if (d.depth1 < minDepth1) minDepth1 = d.depth1;
        if (d.depth1 > maxDepth1) maxDepth1 = d.depth1;
      }
      if (d.depthMm != null) {
        if (d.depthMm < minDepthMm) minDepthMm = d.depthMm;
        if (d.depthMm > maxDepthMm) maxDepthMm = d.depthMm;
      }
      if (d.msl != null) {
        if (d.msl < minMsl) minMsl = d.msl;
        if (d.msl > maxMsl) maxMsl = d.msl;
      }
      if (d.anyAlert != null) {
        if (d.anyAlert < minAlert) minAlert = d.anyAlert;
        if (d.anyAlert > maxAlert) maxAlert = d.anyAlert;
      }
    });

    return {
      minDepth1: minDepth1 === Infinity ? 0 : minDepth1,
      maxDepth1: maxDepth1 === -Infinity ? 100 : maxDepth1,
      minDepthMm: minDepthMm === Infinity ? 0 : minDepthMm,
      maxDepthMm: maxDepthMm === -Infinity ? 2540 : maxDepthMm,
      minMsl: minMsl === Infinity ? -10 : minMsl,
      maxMsl: maxMsl === -Infinity ? 10 : maxMsl,
      minAlert: minAlert === Infinity ? 0 : minAlert,
      maxAlert: maxAlert === -Infinity ? 1 : maxAlert,
    };
  }, [depthsData, isMultiDevice, actualMultiDeviceData]);

  return (
    <ChartContainer
      isLoading={isLoading}
      title={`${t('pages.dashboards.sensorData.depths')}, ${t('pages.dashboards.sensorData.alertIndicator')}`}
    >
      <LineChart data={depthsData} margin={{ bottom: 40 }} style={{ padding: '0.5rem' }}>
        {/* Multi-device mode: render depth lines for each device */}
        {isMultiDevice &&
          actualMultiDeviceData &&
          Object.keys(actualMultiDeviceData).map((deviceId, index) => {
            const deviceName = deviceNames?.[deviceId] || `Device ${index + 1}`;
            const color = getDeviceComparisonColor(index);
            const depth1Key = `${deviceId}_depth1`;
            const depthMmKey = `${deviceId}_depthMm`;
            const mslKey = `${deviceId}_msl`;
            const anyAlertKey = `${deviceId}_anyAlert`;

            return (
              <React.Fragment key={deviceId}>
                <CartesianGrid yAxisId="depthAxis" />
                {(() => {
                  const shouldRender = activeLines.has(depth1Key);
                  // console.log('CustomYAxis depthAxis:', {
                  //   shouldRender,
                  //   depth1Key,
                  //   activeLines: Array.from(activeLines),
                  //   minValue: depthsMinMax.minDepth1,
                  //   maxValue: depthsMinMax.maxDepth1,
                  // });
                  return shouldRender ? (
                    <CustomYAxis
                      yAxisId="depthAxis"
                      label={{ value: `${t('pages.dashboards.sensorData.depthReading')} (in)` }}
                      minValue={depthsMinMax.minDepth1}
                      maxValue={depthsMinMax.maxDepth1}
                    />
                  ) : null;
                })()}
                <CustomLine
                  yAxisId="depthAxis"
                  dataKey={depth1Key}
                  stroke={color}
                  name={`${deviceName} - Depth (in)`}
                  hide={!activeLines.has(depth1Key)}
                  isMultiDeviceMode={true}
                />

                <CartesianGrid yAxisId="depthMmAxis" />
                {(() => {
                  const shouldRender = activeLines.has(depthMmKey);
                  // console.log('CustomYAxis depthMmAxis:', {
                  //   shouldRender,
                  //   depthMmKey,
                  //   activeLines: Array.from(activeLines),
                  //   minValue: depthsMinMax.minDepthMm,
                  //   maxValue: depthsMinMax.maxDepthMm,
                  // });
                  return shouldRender ? (
                    <CustomYAxis
                      yAxisId="depthMmAxis"
                      label={{ value: `${t('pages.dashboards.sensorData.depth')} (mm)` }}
                      minValue={depthsMinMax.minDepthMm}
                      maxValue={depthsMinMax.maxDepthMm}
                    />
                  ) : null;
                })()}
                <CustomLine
                  yAxisId="depthMmAxis"
                  dataKey={depthMmKey}
                  stroke={color}
                  strokeDasharray="5 5"
                  name={`${deviceName} - Depth (mm)`}
                  hide={!activeLines.has(depthMmKey)}
                  isMultiDeviceMode={true}
                />

                <CartesianGrid yAxisId="mslAxis" />
                {(() => {
                  const shouldRender = activeLines.has(mslKey);
                  // console.log('CustomYAxis mslAxis:', {
                  //   shouldRender,
                  //   mslKey,
                  //   activeLines: Array.from(activeLines),
                  //   minValue: depthsMinMax.minMsl,
                  //   maxValue: depthsMinMax.maxMsl,
                  // });
                  return shouldRender ? (
                    <CustomYAxis
                      yAxisId="mslAxis"
                      label={{ value: `MSL ${t('pages.dashboards.sensorData.depth')} (ft)` }}
                      minValue={depthsMinMax.minMsl}
                      maxValue={depthsMinMax.maxMsl}
                      orientation="right"
                    />
                  ) : null;
                })()}
                <CustomLine
                  yAxisId="mslAxis"
                  dataKey={mslKey}
                  stroke={color}
                  strokeOpacity={0.78}
                  fillOpacity={0.78}
                  name={`${deviceName} - MSL (ft)`}
                  hide={!activeLines.has(mslKey)}
                  isMultiDeviceMode={true}
                />

                <CartesianGrid yAxisId="alertAxis" />
                <CustomYAxis
                  yAxisId="alertAxis"
                  label={{ value: t('pages.dashboards.sensorData.alertIndicator') }}
                  minValue={depthsMinMax.minAlert}
                  maxValue={depthsMinMax.maxAlert}
                  hide={true}
                  width={1}
                  orientation="right"
                  type="number"
                />
                <CustomLine
                  yAxisId="alertAxis"
                  dataKey={anyAlertKey}
                  stroke={color}
                  name={`${deviceName} - Alert`}
                  hide={!activeLines.has(anyAlertKey)}
                  isMultiDeviceMode={true}
                />
              </React.Fragment>
            );
          })}

        {/* Single device mode: original behavior with all metrics */}
        {!isMultiDevice && (
          <>
            <CartesianGrid yAxisId="depthAxis" />
            {activeLines.has('depth1') && (
              <CustomYAxis
                yAxisId="depthAxis"
                label={{ value: `${t('pages.dashboards.sensorData.depthReading')} (in)` }}
                minValue={depthsMinMax.minDepth1}
                maxValue={depthsMinMax.maxDepth1}
              />
            )}
            <CustomLine
              yAxisId="depthAxis"
              dataKey="depth1"
              stroke={CHART_COLOR_MAP.depth}
              hide={!activeLines.has('depth1')}
              isMultiDeviceMode={false}
            />

            <CartesianGrid yAxisId="depthMmAxis" />
            {activeLines.has('depthMm') && (
              <CustomYAxis
                yAxisId="depthMmAxis"
                label={{ value: `${t('pages.dashboards.sensorData.depth')} (mm)` }}
                minValue={depthsMinMax.minDepthMm}
                maxValue={depthsMinMax.maxDepthMm}
              />
            )}
            <CustomLine
              yAxisId="depthMmAxis"
              dataKey="depthMm"
              stroke={CHART_COLOR_MAP.depthMm}
              hide={!activeLines.has('depthMm')}
              isMultiDeviceMode={false}
            />

            <CartesianGrid yAxisId="mslAxis" />
            <CustomYAxis
              yAxisId="mslAxis"
              label={{ value: `MSL ${t('pages.dashboards.sensorData.depth')} (ft)` }}
              minValue={depthsMinMax.minMsl}
              maxValue={depthsMinMax.maxMsl}
              orientation="right"
              hide={!activeLines.has('msl')}
            />
            <CustomLine
              yAxisId="mslAxis"
              dataKey="msl"
              stroke={CHART_COLOR_MAP.msl}
              strokeOpacity={0.78}
              fillOpacity={0.78}
              hide={!activeLines.has('msl')}
              isMultiDeviceMode={false}
            />

            <CartesianGrid yAxisId="alertAxis" />
            <CustomYAxis
              yAxisId="alertAxis"
              label={{ value: t('pages.dashboards.sensorData.alertIndicator') }}
              minValue={depthsMinMax.minAlert}
              maxValue={depthsMinMax.maxAlert}
              hide={true}
              width={1}
              orientation="right"
              type="number"
            />
            <CustomLine
              yAxisId={'alertAxis'}
              dataKey="anyAlert"
              stroke={CHART_COLOR_MAP.alert}
              hide={!activeLines.has('anyAlert')}
              isMultiDeviceMode={false}
            />
          </>
        )}

        <CommonChartComponents />
        <Tooltip
          labelFormatter={(_, payload) => {
            const ts = payload[0]?.payload?.timestamp;
            return dayjs(ts).format('YYYY-MM-DD HH:mm:ss');
          }}
          formatter={(value: number, name: string) => {
            if (value == null) return [];

            // Multi-device mode formatting
            if (isMultiDevice && name.includes('_depth1')) {
              return [`${value.toFixed(2)} in`, name.replace(/_depth1$/, '')];
            }
            if (isMultiDevice && name.includes('_depthMm')) {
              return [`${value.toFixed(2)} mm`, name.replace(/_depthMm$/, '')];
            }
            if (isMultiDevice && name.includes('_msl')) {
              return [`${value.toFixed(2)} ft`, name.replace(/_msl$/, '')];
            }
            if (isMultiDevice && name.includes('_anyAlert')) {
              return [value === 1 ? t('common.yes') : t('common.no'), name.replace(/_anyAlert$/, '')];
            }

            // Single device mode formatting
            if (name === 'msl') return [`${value.toFixed(2)} ft`, `MSL ${t('pages.dashboards.sensorData.depth')}`];
            if (name === 'depthMm') return [`${value.toFixed(2)} mm`, t('pages.dashboards.sensorData.depth')];
            if (name === 'anyAlert')
              return [value === 1 ? t('common.yes') : t('common.no'), t('pages.dashboards.sensorData.alertIndicator')];
            return [`${value.toFixed(2)} in`, t('pages.dashboards.sensorData.depthReading')];
          }}
        />
        <CollapsibleLegend onClick={handleLegendClick} formatter={renderColorfulLegendText} />
      </LineChart>
    </ChartContainer>
  );
};
