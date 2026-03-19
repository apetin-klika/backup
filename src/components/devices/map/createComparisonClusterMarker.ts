import type { MarkerCluster } from 'leaflet';
import L from 'leaflet';
import { DEVICE_COMPARISON_COLORS } from '../../../utils/chartUtils';
import { isLWCDeviceConfiguration, isHWWSDeviceConfiguration } from '../../../types/device';
import { type ClusterCategory } from './utils';

const getFontSize = (total: number): 12 | 14 | 16 | 18 => {
  if (total >= 1000) return 18;
  if (total >= 100) return 16;
  if (total >= 10) return 14;
  return 12;
};

const getR = (total: number): 18 | 24 | 32 | 50 => {
  if (total >= 1000) return 50;
  if (total >= 100) return 32;
  if (total >= 10) return 24;
  return 18;
};

const donutSegment = (
  start: number,
  end: number,
  r: number,
  r0: number,
  color: string,
  showStroke: boolean,
): string => {
  let adjustedEnd = end;
  if (end - start === 1) {
    adjustedEnd -= 0.00001;
  }
  const a0 = 2 * Math.PI * (start - 0.25);
  const a1 = 2 * Math.PI * (adjustedEnd - 0.25);

  const x0 = Math.cos(a0);
  const y0 = Math.sin(a0);
  const x1 = Math.cos(a1);
  const y1 = Math.sin(a1);
  const largeArc = adjustedEnd - start > 0.5 ? 1 : 0;

  const strokeAttr = showStroke ? "stroke='#fff' stroke-width='1'" : '';

  return `<path d='M ${r + r0 * x0} ${r + r0 * y0} L ${r + r * x0} ${r + r * y0} A ${r} ${r} 0 ${largeArc} 1 ${
    r + r * x1
  } ${r + r * y1} L ${r + r0 * x1} ${r + r0 * y1} A ${r0} ${r0} 0 ${largeArc} 0 ${r + r0 * x0} ${
    r + r0 * y0
  }' fill='${color}' ${strokeAttr} />`;
};

/**
 * Create a cluster marker icon showing device comparison distribution
 *
 * @param cluster - Leaflet marker cluster
 * @param selectedDeviceId - ID of the primary selected device
 * @param comparisonDeviceIds - Array of comparison device IDs
 * @returns Leaflet DivIcon
 */
export const createComparisonClusterMarker = (
  cluster: MarkerCluster,
  selectedDeviceId?: string,
  comparisonDeviceIds: string[] = [],
) => {
  // Build a map of device categories:
  // 0 = primary device
  // 1-N = comparison devices (by index in comparisonDeviceIds)
  const categoryCounts: Record<number, number> = {};
  const unselectedDeviceMarkers: L.Marker[] = [];
  const markers = cluster.getAllChildMarkers();

  markers.forEach((marker) => {
    const deviceId = marker.options.deviceId || '';

    if (deviceId === selectedDeviceId) {
      categoryCounts[0] = (categoryCounts[0] || 0) + 1;
    } else {
      const comparisonIndex = comparisonDeviceIds.indexOf(deviceId);
      if (comparisonIndex !== -1) {
        // Comparison device (index 1-4 maps to color index 1-4)
        const categoryIndex = comparisonIndex + 1;
        categoryCounts[categoryIndex] = (categoryCounts[categoryIndex] || 0) + 1;
      } else {
        unselectedDeviceMarkers.push(marker);
      }
    }
  });

  // Sort categories: primary first, then comparisons in order
  const sortedCategories = Object.keys(categoryCounts)
    .map(Number)
    .sort((a, b) => {
      return a - b; // Primary (0) first, then comparisons (1, 2, 3, 4)
    });

  let categoriesToDonut: ClusterCategory[] = sortedCategories.map((categoryIndex) => ({
    count: categoryCounts[categoryIndex],
    color: DEVICE_COMPARISON_COLORS[categoryIndex],
  }));

  const unselectedCategoryName = 'unselected';

  const specificCategoriesMap = unselectedDeviceMarkers.reduce((acc, marker) => {
    const deviceSnapshot = marker.options.deviceSnapshot;
    const deviceData = deviceSnapshot?.deviceData;

    if (!deviceSnapshot || !deviceData) {
      if (!acc[unselectedCategoryName]) acc[unselectedCategoryName] = { color: '#686868', count: 0 };

      acc[unselectedCategoryName].count++;

      return acc;
    }

    // TODO since lightsEnabled and sirenEnabled could be silently removed from DeviceSnapshot need to review DeviceSnapshot type, try to move extension of DeviceMetrics type to a separate property
    if (
      isLWCDeviceConfiguration(deviceData, deviceSnapshot.type) && deviceSnapshot.lightsEnabled ||
      isHWWSDeviceConfiguration(deviceData, deviceSnapshot.type) && deviceSnapshot.sirenEnabled
    ) {
      if (!acc.onWarningCount) acc.onWarningCount = { color: '#ff0000', count: 0 };

      acc.onWarningCount.count++;
    } else {
      if (!acc[unselectedCategoryName]) acc[unselectedCategoryName] = { color: '#686868', count: 0 };

      acc[unselectedCategoryName].count++;
    }

    return acc;
  }, {} as Record<string, ClusterCategory>);

  categoriesToDonut = categoriesToDonut
    .concat(
      Object.keys(specificCategoriesMap)
        .filter(key => key !== unselectedCategoryName)
        .map(key => specificCategoriesMap[key])
      )
    .concat(specificCategoriesMap[unselectedCategoryName] ? [specificCategoriesMap[unselectedCategoryName]] : []);

  const totalDevices = markers.length;

  const fontSize = getFontSize(totalDevices);
  const r = getR(totalDevices);
  const r0 = Math.round(r * 0.6);
  const w = r * 2;

  let html = `<div><svg width="${w}" height="${w}" viewbox="0 0 ${w} ${w}" text-anchor="middle" style="font: bold ${fontSize}px sans-serif; display: block">`;

  // Only show stroke separators when there are multiple colors
  const showStroke = categoriesToDonut.length > 1;

  // Draw donut segments
  let offset = 0;
  categoriesToDonut.forEach(category => {
    html += donutSegment(offset / totalDevices, (offset + category.count) / totalDevices, r, r0, category.color, showStroke);
    offset += category.count;
  });

  // Draw white center circle and count text
  html += `<circle cx="${r}" cy="${r}" r="${r0}" fill="#fff" />
    <text dominant-baseline="central" transform="translate(${r}, ${r})" fill="#000">
      ${totalDevices.toLocaleString()}
    </text>
  </svg></div>`;

  const el = document.createElement('div');
  el.innerHTML = html;

  return L.divIcon({
    className: 'device-comparison-cluster-icon',
    html: el.firstChild as HTMLElement,
    iconSize: [w, w],
  });
};
