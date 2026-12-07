import { Bathroom, ParkId, RatingSummary } from '@/types';

export interface ParkStats {
  parkId: ParkId;
  restrooms: number;
  ratedRestrooms: number;
  ratings: number;
  /** Average of every rating in the park (so busy restrooms count for more); null if none yet. */
  avgOverall: number | null;
  avgCleanliness: number | null;
  best: { bathroom: Bathroom; summary: RatingSummary } | null;
}

/** Rolls a park's restroom summaries up into one score for the park overview. */
export function parkStats(parkId: ParkId, bathrooms: Bathroom[], summaries: Record<string, RatingSummary>): ParkStats {
  let ratings = 0;
  let overallSum = 0;
  let cleanSum = 0;
  let rated = 0;
  let best: ParkStats['best'] = null;
  for (const b of bathrooms) {
    const s = summaries[b.id];
    if (!s?.count || s.avgOverall == null) continue;
    rated++;
    ratings += s.count;
    overallSum += s.avgOverall * s.count;
    cleanSum += (s.avgCleanliness ?? s.avgOverall) * s.count;
    // Best restroom: highest average, more ratings wins a tie.
    if (!best || s.avgOverall > best.summary.avgOverall! || (s.avgOverall === best.summary.avgOverall && s.count > best.summary.count)) {
      best = { bathroom: b, summary: s };
    }
  }
  return {
    parkId,
    restrooms: bathrooms.length,
    ratedRestrooms: rated,
    ratings,
    avgOverall: ratings ? overallSum / ratings : null,
    avgCleanliness: ratings ? cleanSum / ratings : null,
    best,
  };
}

/** Highest average first; parks with no ratings yet go last. */
export function rankParks(stats: ParkStats[]): ParkStats[] {
  return [...stats].sort((a, b) => (b.avgOverall ?? -1) - (a.avgOverall ?? -1) || b.ratings - a.ratings);
}
