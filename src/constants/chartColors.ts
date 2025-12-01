/**
 * Accessible Chart Color Palette
 * 
 * WCAG AA standards for contrast:
 * - Graphics/UI components: minimum 3:1 contrast ratio
 * - Text: minimum 4.5:1 contrast ratio
 * 
 * Colors should be tested against both white (#ffffff) and light gray (#f5f5f5) backgrounds
 */

export const CHART_COLORS = {
  // Primary data series colors - high saturation, good contrast
  blue: '#0066CC',
  teal: '#008B8B',
  purple: '#7B1FA2',
  orange: '#D84315',
  green: '#2E7D32',
  pink: '#C2185B',
  navy: '#1A237E',
  brown: '#5D4037',
  
  // Secondary/accent colors
  gold: '#F57C00',
  crimson: '#B71C1C',
  indigo: '#283593',
  emerald: '#00695C',
  
  // Special purpose colors
  alert: '#D32F2F',
  warning: '#F57C00',
  success: '#388E3C',
  info: '#1976D2',

  // Neutral colors
  darkGray: '#757575',      // Medium-dark gray for secondary data
  mediumGray: '#616161',    // Medium gray for less important data
} as const;

/**
 * Chart-specific color mappings for consistent data visualization
 */
export const CHART_COLOR_MAP = {
  // Temperature chart
  temperatureCelsius: CHART_COLORS.blue,
  temperatureFahrenheit: CHART_COLORS.teal,
  
  // Depth chart
  depth: CHART_COLORS.blue,
  depthMm: CHART_COLORS.purple,
  msl: CHART_COLORS.navy,
  alert: CHART_COLORS.alert,
  
  // Battery & Signal chart
  batteryVoltage: CHART_COLORS.navy,
  signalStrength: CHART_COLORS.darkGray,
  
  // Barometric pressure
  barometricPressure: CHART_COLORS.gold,
  
  // Rainfall chart
  rainfall: CHART_COLORS.pink,
  intensity: CHART_COLORS.teal,
  tips: CHART_COLORS.purple,
} as const;

/**
 * Device comparison color palette
 * Colors chosen for high contrast and differentiation on charts
 */
export const DEVICE_COMPARISON_COLORS = [
  '#2196F3', // Primary device (bright blue)
  '#FF9800', // Comparison 1 (orange)
  '#4CAF50', // Comparison 2 (green)
  '#9C27B0', // Comparison 3 (purple)
  '#F44336', // Comparison 4 (red) - if needed
  '#00BCD4', // Comparison 5 (cyan) - if needed
] as const;

/**
 * Get comparison color for a device by index
 */
export const getDeviceComparisonColor = (index: number): string => {
  return DEVICE_COMPARISON_COLORS[index % DEVICE_COMPARISON_COLORS.length];
};

/**
 * Get color by key with fallback
 */
export const getChartColor = (key: keyof typeof CHART_COLOR_MAP): string => {
  return CHART_COLOR_MAP[key] || CHART_COLORS.blue;
};
