import { CAT_REVIEWS, CatReview } from '@/data/catReviews';
import { Bathroom, ParkId } from '@/types';

export interface CatPick {
  parkId: ParkId;
  bathroom: Bathroom;
  review: CatReview;
}

/** Small seeded random generator, so the same seed always gives the same picks. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Today's date as a number, e.g. 20261206, so the picks stay put for the day. */
export function todaySeed(d = new Date()) {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

/**
 * Cat's favorite in each park: a random restroom (for now) with a review.
 * Every park gets a different review.
 */
export function pickCatsFavorites(byPark: { parkId: ParkId; bathrooms: Bathroom[] }[], seed: number): CatPick[] {
  const rand = seeded(seed);
  const reviews = [...CAT_REVIEWS];
  // Shuffle the reviews so each park draws a different one.
  for (let i = reviews.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [reviews[i], reviews[j]] = [reviews[j], reviews[i]];
  }
  const picks: CatPick[] = [];
  for (const { parkId, bathrooms } of byPark) {
    if (!bathrooms.length) continue;
    const bathroom = bathrooms[Math.floor(rand() * bathrooms.length)];
    picks.push({ parkId, bathroom, review: reviews[picks.length % reviews.length] });
  }
  return picks;
}
