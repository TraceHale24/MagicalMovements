import { Bathroom, NewRating, ParkId, Rating, RatingSummary } from '@/types';

/**
 * The single data contract the UI talks to. The mock and Supabase
 * implementations both satisfy it, so swapping backends touches no screens.
 */
export interface BathroomRepository {
  readonly kind: 'mock' | 'supabase';
  listBathrooms(parkId: ParkId): Promise<Bathroom[]>;
  getBathroom(id: string): Promise<Bathroom | null>;
  listRatings(bathroomId: string): Promise<Rating[]>;
  getRatingSummaries(parkId: ParkId): Promise<Record<string, RatingSummary>>;
  addRating(rating: NewRating): Promise<Rating>;
}

export function summarize(bathroomId: string, ratings: Rating[]): RatingSummary {
  const n = ratings.length;
  const avg = (f: (r: Rating) => number) => (n ? ratings.reduce((s, r) => s + f(r), 0) / n : null);
  return {
    bathroomId,
    count: n,
    avgOverall: avg((r) => r.overall),
    avgCleanliness: avg((r) => r.cleanliness),
    avgWaitMinutes: avg((r) => r.waitMinutes),
  };
}
