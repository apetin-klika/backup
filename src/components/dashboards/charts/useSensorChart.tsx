import { useCallback, useState, useEffect, useRef } from 'react';
import type { LegendPayload } from 'recharts';
import type { TimeseriesTelemetry } from '../../../types/telemetry';
import { useTranslation } from 'react-i18next';
import { Box } from '@mui/material';

interface UseSensorChartProps {
  chartIds: string[];
  initialActiveLines?: string[];
  onActiveLinesChange?: (activeLines: string[]) => void;
}

export interface SensorChartProps {
  data?: Record<string, TimeseriesTelemetry[]>;
  isLoading?: boolean;
  multiDeviceData?: Record<string, Record<string, TimeseriesTelemetry[]>>;
  deviceNames?: Record<string, string>;
  initialActiveLines?: string[];
  onActiveLinesChange?: (activeLines: string[]) => void;
}

export const useSensorChart = ({ chartIds, initialActiveLines, onActiveLinesChange }: UseSensorChartProps) => {
  const { t } = useTranslation();
  const [activeLines, setActiveLines] = useState<Set<string>>(() => {
    // Priority 1: Initialize from URL if provided
    if (initialActiveLines) {
      return new Set(initialActiveLines);
    }
    
    // Check if this is multi-device mode (any chartId contains underscore)
    const isMultiDeviceMode = chartIds.some((id) => id.includes('_'));
    
    if (isMultiDeviceMode) {
      // Multi-device mode: only one metric type at a time
      // Default to imperial units (Fahrenheit, inches) or first available metric
      const extractMetric = (id: string): string => id.split('_').pop() || id;
      
      // Priority order for default metric
      const preferredMetrics = ['depth1', 'tempF', 'msl', 'anyAlert', 'battery', 'rssi'];
      
      let selectedMetric = '';
      for (const preferred of preferredMetrics) {
        if (chartIds.some((id) => extractMetric(id) === preferred)) {
          selectedMetric = preferred;
          break;
        }
      }
      
      // If no preferred metric found, use the first available
      if (!selectedMetric && chartIds.length > 0) {
        selectedMetric = extractMetric(chartIds[0]);
      }
      
      // Return all chartIds that match the selected metric
      return new Set(chartIds.filter((id) => extractMetric(id) === selectedMetric));
    }
    
    // Single-device mode: Default to imperial units (Fahrenheit, inches) for mutually exclusive metrics
    const imperialDefaults = chartIds.filter((id) => {
      // Temperature: prefer Fahrenheit
      if (id.includes('tempF') || id === 'temperatureFahrenheit') return true;
      if (id.includes('tempC') || id === 'temperatureCelcius') return false;
      
      // Depth: prefer inches (depth1) over millimeters (depthMm)
      if (id.includes('depth1')) return true;
      if (id.includes('depthMm')) return false;
      
      // All other metrics: include by default
      return true;
    });
    
    return new Set(imperialDefaults);
  });
  const prevChartIdsRef = useRef<string>('');
  const isInitialMountRef = useRef(true);

  // Update activeLines when chartIds change (e.g., when switching between single/multi-device mode)
  // Use a ref to track previous value and only reset when content actually changes
  useEffect(() => {
    const newIdsStr = [...chartIds].sort().join(',');
    
    // Only reset if the available chart IDs have actually changed from last time
    if (prevChartIdsRef.current !== newIdsStr) {
      prevChartIdsRef.current = newIdsStr;
      // Don't override initialActiveLines on first mount
      if (!isInitialMountRef.current) {
        // Check if new mode is multi-device
        const isNewMultiDeviceMode = chartIds.some((id) => id.includes('_'));
        
        setActiveLines((prevActiveLines) => {
          const extractMetric = (id: string): string => id.split('_').pop() || id;
          
          if (isNewMultiDeviceMode) {
            // Switching to multi-device mode: enforce "only one metric at a time" rule
            // Find the first active metric from previous state
            const prevMetrics = Array.from(prevActiveLines).map(extractMetric);
            
            // Map multi-device metric names to single-device equivalents for inheritance
            const metricMappings: Record<string, string[]> = {
              depth1: ['depth1'],
              depthMm: ['depthMm'],
              tempF: ['temperatureFahrenheit', 'tempF'],
              tempC: ['temperatureCelcius', 'tempC'],
              battery: ['batteryVoltage', 'battery'],
              rssi: ['signalStrength', 'rssi'],
              baro: ['pressure', 'baro', 'barometricPressure'],
              rainfall: ['rainfall'],
              intensity: ['intensity'],
              tips: ['tips'],
              msl: ['msl'],
              anyAlert: ['anyAlert'],
              NAVD88D1: ['NAVD88D1'],
            };
            
            // Find which metric to activate based on previous state
            let selectedMetric = '';
            
            // Priority 1: Find first metric that was active in previous state
            for (const [metric, aliases] of Object.entries(metricMappings)) {
              if (prevMetrics.some((m) => aliases.includes(m))) {
                // Check if this metric exists in new chartIds
                if (chartIds.some((id) => extractMetric(id) === metric)) {
                  selectedMetric = metric;
                  break;
                }
              }
            }
            
            // Priority 2: If no match, default to imperial units or first available
            if (!selectedMetric) {
              const preferredMetrics = ['depth1', 'tempF', 'msl', 'anyAlert', 'battery', 'rssi'];
              for (const preferred of preferredMetrics) {
                if (chartIds.some((id) => extractMetric(id) === preferred)) {
                  selectedMetric = preferred;
                  break;
                }
              }
            }
            
            // Priority 3: Use first available metric
            if (!selectedMetric && chartIds.length > 0) {
              selectedMetric = extractMetric(chartIds[0]);
            }
            
            // Return only lines matching the selected metric
            return new Set(chartIds.filter((id) => extractMetric(id) === selectedMetric));
          } else {
            // Switching to single-device mode: inherit unit preferences
            const isTempFActive = Array.from(prevActiveLines).some(
              (id) => id.includes('tempF') || id === 'temperatureFahrenheit'
            );
            const isTempCActive = Array.from(prevActiveLines).some(
              (id) => id.includes('tempC') || id === 'temperatureCelcius'
            );
            const isDepth1Active = Array.from(prevActiveLines).some(
              (id) => id.includes('depth1')
            );
            const isDepthMmActive = Array.from(prevActiveLines).some(
              (id) => id.includes('depthMm')
            );
            
            // Filter new chartIds based on inherited preferences
            const inheritedLines = chartIds.filter((id) => {
              // Temperature: inherit preference
              if (id.includes('tempF') || id === 'temperatureFahrenheit') {
                return isTempFActive;
              }
              if (id.includes('tempC') || id === 'temperatureCelcius') {
                return isTempCActive;
              }
              
              // Depth: inherit preference
              if (id.includes('depth1')) {
                return isDepth1Active;
              }
              if (id.includes('depthMm')) {
                return isDepthMmActive;
              }
              
              // For other metrics, use semantic matching
              const metricMappings: Record<string, string[]> = {
                battery: ['batteryVoltage', 'battery'],
                rssi: ['signalStrength', 'rssi'],
                baro: ['pressure', 'baro', 'barometricPressure'],
                rainfall: ['rainfall'],
                intensity: ['intensity'],
                tips: ['tips'],
                msl: ['msl'],
                anyAlert: ['anyAlert'],
                NAVD88D1: ['NAVD88D1'],
              };
              
              // Extract base metric from new id (e.g., "deviceId_battery" -> "battery")
              const newMetric = id.split('_').pop() || id;
              
              // Find which metrics were active in previous state
              for (const [_metricKey, aliases] of Object.entries(metricMappings)) {
                if (aliases.includes(newMetric)) {
                  // Check if any alias was active
                  const wasActive = Array.from(prevActiveLines).some((prevId) => {
                    const prevMetric = prevId.split('_').pop() || prevId;
                    return aliases.includes(prevMetric);
                  });
                  return wasActive;
                }
              }
              
              // Fallback: if no mapping found, check direct match
              const baseMatcher = id.split('_').pop() || id;
              return Array.from(prevActiveLines).some((prevId) => {
                const prevBase = prevId.split('_').pop() || prevId;
                return prevBase === baseMatcher;
              });
            });
            
            return new Set(inheritedLines);
          }
        });
      }
    }
    isInitialMountRef.current = false;
  }, [chartIds]);

  // Notify parent when activeLines change (for URL sync)
  useEffect(() => {
    if (!isInitialMountRef.current && onActiveLinesChange) {
      onActiveLinesChange(Array.from(activeLines));
    }
  }, [activeLines, onActiveLinesChange]);

  const handleLegendClick = useCallback((data: LegendPayload) => {
    // In Recharts Legend, when Line has a name prop:
    // - data.value is the name prop (formatted label like "Device 1 - °C")
    // - data.dataKey is the actual dataKey (like "deviceId_tempC")
    // We need to use dataKey for activeLines management
    const lineId = (data?.dataKey as string) || data?.value;
    if (!lineId) return;

    setActiveLines((prev) => {
      const newSet = new Set(prev);
      const isCurrentlyActive = newSet.has(lineId);
      
      // Extract the metric suffix from the lineId (e.g., "deviceId_tempC" -> "tempC")
      const extractMetric = (id: string): string => {
        return id.split('_').pop() || id;
      };
      
      const clickedMetric = extractMetric(lineId);
      
      // Check if this is multi-device mode (lineId contains underscore separator)
      const isMultiDeviceMode = lineId.includes('_');
      
      if (isMultiDeviceMode) {
        // Multi-device mode: ALL metrics are mutually exclusive
        // Only one metric type can be active at a time across all devices
        
        if (isCurrentlyActive) {
          // Deactivating: turn off all lines with the same metric
          Array.from(newSet).forEach((id) => {
            if (extractMetric(id) === clickedMetric) {
              newSet.delete(id);
            }
          });
        } else {
          // Activating: turn off ALL other metrics, turn on this metric for all devices
          newSet.clear();
          chartIds.forEach((id) => {
            if (extractMetric(id) === clickedMetric) {
              newSet.add(id);
            }
          });
        }
      } else {
        // Single-device mode: keep existing behavior with mutually exclusive pairs
        const mutuallyExclusivePairs: Record<string, string> = {
          'tempC': 'tempF',
          'tempF': 'tempC',
          'depth1': 'depthMm',
          'depthMm': 'depth1',
          'temperatureCelcius': 'temperatureFahrenheit',
          'temperatureFahrenheit': 'temperatureCelcius',
        };
        
        let metricSuffix = '';
        for (const suffix of Object.keys(mutuallyExclusivePairs)) {
          if (lineId.endsWith(`_${suffix}`) || lineId === suffix) {
            metricSuffix = suffix;
            break;
          }
        }
        
        if (isCurrentlyActive) {
          if (metricSuffix && mutuallyExclusivePairs[metricSuffix]) {
            Array.from(newSet).forEach((id) => {
              if (id.endsWith(`_${metricSuffix}`) || id === metricSuffix) {
                newSet.delete(id);
              }
            });
          } else {
            newSet.delete(lineId);
          }
        } else {
          if (metricSuffix && mutuallyExclusivePairs[metricSuffix]) {
            const exclusiveSuffix = mutuallyExclusivePairs[metricSuffix];
            
            chartIds.forEach((id) => {
              if (id.endsWith(`_${metricSuffix}`) || id === metricSuffix) {
                newSet.add(id);
              }
            });
            
            Array.from(newSet).forEach((id) => {
              if (id.endsWith(`_${exclusiveSuffix}`) || id === exclusiveSuffix) {
                newSet.delete(id);
              }
            });
          } else {
            newSet.add(lineId);
          }
        }
      }
      
      return newSet;
    });
  }, [chartIds]);

  const renderColorfulLegendText = useCallback(
    (value: string, entry: LegendPayload) => {
      const { color } = entry;
      let label = value;
      
      // In Recharts, when Line has a name prop:
      // - value = the name prop (formatted label)
      // - entry.dataKey = the actual dataKey
      // So for multi-device mode, the value already contains the formatted name
      
      // Check if this is a dataKey (not a formatted name) - for single device mode
      if (!value.includes(' - ') && !value.includes('(')) {
        // Original single-device mode translations
        switch (value) {
          case 'temperatureCelcius':
            label = t('pages.dashboards.sensorData.waterTemp') + ' (°C)';
            break;
          case 'temperatureFahrenheit':
            label = t('pages.dashboards.sensorData.waterTemp') + ' (°F)';
            break;
          case 'batteryVoltage':
            label = t('pages.dashboards.sensorData.batteryVoltage');
            break;
          case 'signalStrength':
            label = t('pages.dashboards.sensorData.signalStrength');
            break;
          case 'depth1':
            label = t('pages.dashboards.sensorData.depth') + ' (in.)';
            break;
          case 'depthMm':
            label = t('pages.dashboards.sensorData.depth') + ' (mm)';
            break;
          case 'msl':
            label = 'MSL (ft.)';
            break;
          case 'anyAlert':
            label = t('pages.dashboards.sensorData.alertIndicator');
            break;
          case 'barometricPressure':
            label = t('pages.dashboards.sensorData.barometricPressure');
            break;
          case 'rainfall':
            label = t('pages.dashboards.rainfall');
            break;
          case 'intensity':
            label = t('pages.dashboards.intensity');
            break;
          case 'tips':
            label = t('pages.dashboards.tips');
            break;
          case 'pressure':
            label = t('pages.dashboards.sensorData.barometricPressure');
            break;
          default:
            break;
        }
      }
      // For multi-device mode, value already contains the formatted name, use as-is

      return (
        <Box
          component="span"
          sx={{
            color: entry.inactive ? '#ccc' : color,
            textDecoration: entry.inactive ? 'line-through' : 'none',
            fontSize: { xs: '11px', md: '13px' },
            fontWeight: 500,
          }}
        >
          {label}
        </Box>
      );
    },
    [t],
  );

  return { activeLines, handleLegendClick, renderColorfulLegendText };
};
