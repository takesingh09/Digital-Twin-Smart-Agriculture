/**
 * Pure calculation logic for greenhouse microclimate and sensor evaluation.
 */

export interface TelemetryReading {
  tempC: number;
  humidityPct: number;
  soilMoisturePct: number;
  co2Ppm: number;
}

/**
 * Calculates Vapor Pressure Deficit (VPD) in kiloPascals (kPa).
 * Formula: VPD = SVP * (1 - RH / 100)
 * where SVP = 0.61078 * exp((17.27 * T) / (T + 237.3))
 */
export function calculateVPD(tempC: number, humidityPct: number): number {
  const svp = 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
  const vpd = svp * (1 - Math.max(0, Math.min(100, humidityPct)) / 100);
  return Number(vpd.toFixed(2));
}

/**
 * Evaluates whether substrate moisture is within optimal target range (50% - 75%).
 */
export function evaluateMoistureStatus(moisturePct: number): 'critically_dry' | 'low' | 'optimal' | 'saturated' {
  if (moisturePct < 40) return 'critically_dry';
  if (moisturePct < 50) return 'low';
  if (moisturePct <= 75) return 'optimal';
  return 'saturated';
}

/**
 * Calculates health index for a greenhouse bay given current microclimate vs target range.
 */
export function calculateBayHealthScore(
  tempC: number,
  humidityPct: number,
  soilMoisturePct: number,
  targets: { temp: [number, number]; humidity: [number, number]; moisture: [number, number] }
): number {
  let score = 100;

  // Temperature penalty
  if (tempC < targets.temp[0]) score -= (targets.temp[0] - tempC) * 4;
  else if (tempC > targets.temp[1]) score -= (tempC - targets.temp[1]) * 4;

  // Humidity penalty
  if (humidityPct < targets.humidity[0]) score -= (targets.humidity[0] - humidityPct) * 1.5;
  else if (humidityPct > targets.humidity[1]) score -= (humidityPct - targets.humidity[1]) * 2.0;

  // Moisture penalty
  if (soilMoisturePct < targets.moisture[0]) score -= (targets.moisture[0] - soilMoisturePct) * 2.5;
  else if (soilMoisturePct > targets.moisture[1]) score -= (soilMoisturePct - targets.moisture[1]) * 2.0;

  return Math.max(0, Math.min(100, Math.round(score)));
}
