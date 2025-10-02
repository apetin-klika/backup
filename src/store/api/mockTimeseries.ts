const now = Date.now();
const hour = 60 * 60 * 1000;
const days = 7;
const totalPoints = days * 24;

function randomValue(min: number, max: number, nullChance = 0.1) {
  if (Math.random() < nullChance) return 'null';
  return (Math.random() * (max - min) + min).toFixed(2);
}

export const mockTimeseries = {
  h2oTemp: Array.from({ length: totalPoints }, (_, i) => ({
    ts: now - (totalPoints - 1 - i) * hour,
    value: randomValue(-10, 40, 0.15), // -10°C to 40°C, 15% nulls
  })),
  depth1: Array.from({ length: totalPoints }, (_, i) => ({
    ts: now - (totalPoints - 1 - i) * hour,
    value: randomValue(0, 100, 0.1), // 0 to 100, 10% nulls
  })),
  NAVD88D1: Array.from({ length: totalPoints }, (_, i) => ({
    ts: now - (totalPoints - 1 - i) * hour,
    value: randomValue(10, 40, 0.2), // 10 to 40, 20% nulls
  })),
  baro: Array.from({ length: totalPoints }, (_, i) => ({
    ts: now - (totalPoints - 1 - i) * hour,
    value: randomValue(950, 1100, 0.12), // 950 to 1100, 12% nulls
  })),
  battery: Array.from({ length: totalPoints }, (_, i) => ({
    ts: now - (totalPoints - 1 - i) * hour,
    value: randomValue(2.5, 5.0, 0.08), // 2.5V to 5.0V, 8% nulls
  })),
  rssi: Array.from({ length: totalPoints }, (_, i) => ({
    ts: now - (totalPoints - 1 - i) * hour,
    value: randomValue(-120, -10, 0.18), // -120 to -10, 18% nulls
  })),
  ffi1: Array.from({ length: totalPoints }, (_, i) => ({
    ts: now - (totalPoints - 1 - i) * hour,
    value: Math.random() < 0.15 ? 'null' : Math.random() < 0.5 ? '0' : '1', // 0 or 1, 15% nulls
  })),
  drInd: Array.from({ length: totalPoints }, (_, i) => ({
    ts: now - (totalPoints - 1 - i) * hour,
    value: Math.random() < 0.2 ? 'null' : Math.random() < 0.7 ? '0' : '1', // 0 or 1, 20% nulls
  })),
  depthInd: Array.from({ length: totalPoints }, (_, i) => ({
    ts: now - (totalPoints - 1 - i) * hour,
    value: Math.random() < 0.1 ? 'null' : Math.random() < 0.8 ? '0' : '1', // 0 or 1, 10% nulls
  })),
  rainfall: Array.from({ length: totalPoints }, (_, i) => ({
    ts: now - (totalPoints - 1 - i) * hour,
    value: randomValue(0, 2, 0.12), // 0 to 2 inches, 12% nulls
  })),
  intensity: Array.from({ length: totalPoints }, (_, i) => ({
    ts: now - (totalPoints - 1 - i) * hour,
    value: randomValue(0, 1.5, 0.15), // 0 to 1.5 inches/hour, 15% nulls
  })),
  tips: Array.from({ length: totalPoints }, (_, i) => ({
    ts: now - (totalPoints - 1 - i) * hour,
    value: Math.random() < 0.1 ? 'null' : Math.floor(Math.random() * 10).toString(), // 0-9 tips, 10% nulls
  })),
};

export default mockTimeseries;
