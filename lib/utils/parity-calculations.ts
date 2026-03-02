/**
 * Parity calculation utilities
 * Auto-calculates survival rates, piglet metrics, and performance stats
 */

export interface ParityMetrics {
  totalPigletsBorn: number;
  pigletsWeaned: number;
  survivalRatePercent: number;
  farrowingSuccessRatePercent: number;
  stillbirthRate: number;
}

export interface SowLifetimeStats {
  totalParities: number;
  totalPigletsborn: number;
  totalPigletsWeaned: number;
  avgPigletsPerParity: number;
  avgPigletsWeanedPerParity: number;
  overallSurvivalRatePercent: number;
}

/**
 * Calculate parity-level metrics
 */
export function calculateParityMetrics(
  pigletsborn: number,
  stillbirths: number,
  pigletDeaths: number
): ParityMetrics {
  const totalPigletsBorn = pigletsborn + stillbirths;
  const pigletsWeaned = pigletsborn - pigletDeaths;

  // Survival rate: piglets that survived to weaning / piglets born alive
  const survivalRatePercent =
    pigletsborn > 0
      ? Math.round((pigletsWeaned / pigletsborn) * 100 * 100) / 100
      : 0;

  // Farrowing success rate: piglets born alive / total piglets born
  const farrowingSuccessRatePercent =
    totalPigletsBorn > 0
      ? Math.round((pigletsborn / totalPigletsBorn) * 100 * 100) / 100
      : 0;

  // Stillbirth rate
  const stillbirthRate =
    totalPigletsBorn > 0
      ? Math.round((stillbirths / totalPigletsBorn) * 100 * 100) / 100
      : 0;

  return {
    totalPigletsBorn,
    pigletsWeaned,
    survivalRatePercent,
    farrowingSuccessRatePercent,
    stillbirthRate,
  };
}

/**
 * Calculate sow lifetime statistics
 */
export function calculateSowLifetimeStats(
  parities: Array<{
    pigletsborn: number;
    stillbirths: number;
    pigletDeaths: number;
  }>
): SowLifetimeStats {
  if (parities.length === 0) {
    return {
      totalParities: 0,
      totalPigletsborn: 0,
      totalPigletsWeaned: 0,
      avgPigletsPerParity: 0,
      avgPigletsWeanedPerParity: 0,
      overallSurvivalRatePercent: 0,
    };
  }

  const totalPigletsborn = parities.reduce(
    (sum, p) => sum + (p.pigletsborn || 0),
    0
  );
  const totalPigletsWeaned = parities.reduce(
    (sum, p) => sum + (p.pigletsborn - p.pigletDeaths || 0),
    0
  );

  const avgPigletsPerParity =
    Math.round((totalPigletsborn / parities.length) * 100) / 100;
  const avgPigletsWeanedPerParity =
    Math.round((totalPigletsWeaned / parities.length) * 100) / 100;

  const overallSurvivalRatePercent =
    totalPigletsborn > 0
      ? Math.round((totalPigletsWeaned / totalPigletsborn) * 100 * 100) / 100
      : 0;

  return {
    totalParities: parities.length,
    totalPigletsborn,
    totalPigletsWeaned,
    avgPigletsPerParity,
    avgPigletsWeanedPerParity,
    overallSurvivalRatePercent,
  };
}

/**
 * Format percentage with 2 decimals and % symbol
 */
export function formatPercentage(value: number): string {
  return `${value.toFixed(2)}%`;
}

/**
 * Get performance rating based on survival rate
 */
export function getPerformanceRating(survivalRate: number): string {
  if (survivalRate >= 95) return "Excellent";
  if (survivalRate >= 85) return "Good";
  if (survivalRate >= 75) return "Average";
  if (survivalRate >= 60) return "Below Average";
  return "Poor";
}
