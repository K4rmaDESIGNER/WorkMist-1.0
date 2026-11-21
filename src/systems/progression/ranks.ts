import type { AttributesMap, RankTier } from "../../types/user";

const RANK_ORDER: RankTier[] = ["E", "D", "C", "B", "A", "S"];

export function calculateAttributeAverage(attributes: AttributesMap): number {
  const values = Object.values(attributes);
  if (values.length === 0) return 0;
  const sum = values.reduce((acc, val) => acc + (Number.isFinite(val) ? val : 0), 0);
  return Number((sum / values.length).toFixed(3));
}

export function calculateRankFromAttributes(attributes: AttributesMap): {
  rank: RankTier;
  average: number;
  nextRank: RankTier | null;
  nextRankThreshold: number | null;
} {
  const average = calculateAttributeAverage(attributes);

  if (average >= 75) {
    return { rank: "S", average, nextRank: null, nextRankThreshold: null };
  }
  if (average >= 45) {
    return { rank: "A", average, nextRank: "S", nextRankThreshold: 75 };
  }
  if (average >= 25) {
    return { rank: "B", average, nextRank: "A", nextRankThreshold: 45 };
  }
  if (average >= 12) {
    return { rank: "C", average, nextRank: "B", nextRankThreshold: 25 };
  }
  if (average >= 5) {
    return { rank: "D", average, nextRank: "C", nextRankThreshold: 12 };
  }
  return { rank: "E", average, nextRank: "D", nextRankThreshold: 5 };
}

export function isRankAllowed(userRank: RankTier, requiredRank: RankTier): boolean {
  return RANK_ORDER.indexOf(userRank) >= RANK_ORDER.indexOf(requiredRank);
}