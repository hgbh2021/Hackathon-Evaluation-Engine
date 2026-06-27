/**
 * Calculate weighted average score from criterion scores.
 *
 * @param {Array<{score: number, weight: number}>} scores
 * @returns {number} Weighted average (1-10 scale)
 */
export function calculateWeightedScore(scores) {
  if (!scores.length) return 0;

  let totalWeight = 0;
  let weightedSum = 0;

  for (const { score, weight } of scores) {
    weightedSum += score * weight;
    totalWeight += weight;
  }

  if (totalWeight === 0) return 0;

  return Math.round((weightedSum / totalWeight) * 100) / 100;
}
