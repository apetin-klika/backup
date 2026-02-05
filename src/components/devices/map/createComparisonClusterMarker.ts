import type { MarkerCluster } from 'leaflet';
import L from 'leaflet';
import { DEVICE_COMPARISON_COLORS } from '../../../utils/chartUtils';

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
  // -1 = unselected devices
  const categoryCounts: Record<number, number> = {};

  cluster.getAllChildMarkers().forEach((marker) => {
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
        // Unselected device
        categoryCounts[-1] = (categoryCounts[-1] || 0) + 1;
      }
    }
  });

  // Sort categories: primary first, then comparisons in order, then unselected
  const sortedCategories = Object.keys(categoryCounts)
    .map(Number)
    .sort((a, b) => {
      if (a === -1) return 1; // Unselected last
      if (b === -1) return -1;
      return a - b; // Primary (0) first, then comparisons (1, 2, 3, 4)
    });

  const totalDevices = Object.values(categoryCounts).reduce((sum, count) => sum + count, 0);

  const offsets: number[] = [];
  const counts: number[] = [];
  const colors: string[] = [];

  let runningTotal = 0;
  sortedCategories.forEach((categoryIndex) => {
    const count = categoryCounts[categoryIndex];
    offsets.push(runningTotal);
    counts.push(count);
    runningTotal += count;

    // Get color for this category
    if (categoryIndex === -1) {
      // Unselected devices - gray
      colors.push('#686868');
    } else {
      // Selected or comparison device - use comparison color
      colors.push(DEVICE_COMPARISON_COLORS[categoryIndex]);
    }
  });

  const fontSize = getFontSize(totalDevices);
  const r = getR(totalDevices);
  const r0 = Math.round(r * 0.6);
  const w = r * 2;

  let html = `<div><svg width="${w}" height="${w}" viewbox="0 0 ${w} ${w}" text-anchor="middle" style="font: bold ${fontSize}px sans-serif; display: block">`;

  // Only show stroke separators when there are multiple colors
  const showStroke = counts.length > 1;

  // Draw donut segments
  for (let i = 0; i < counts.length; i++) {
    html += donutSegment(offsets[i] / totalDevices, (offsets[i] + counts[i]) / totalDevices, r, r0, colors[i], showStroke);
  }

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
