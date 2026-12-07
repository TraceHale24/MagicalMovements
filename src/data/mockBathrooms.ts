import { Bathroom, Rating } from '@/types';
import restrooms from './restrooms.json';

/**
 * Restrooms imported from OpenStreetMap by scripts/import-osm.ts (© OpenStreetMap contributors, ODbL).
 * Used directly in mock mode, and turned into supabase/seed.sql for the database.
 */
export const MOCK_BATHROOMS: Bathroom[] = restrooms as Bathroom[];

// Deterministic seed ratings so the app has something to show on first launch.
const comments = [
  'Spotless and the line moved fast.',
  'A little crowded after the parade.',
  'Great AC, a nice break from the heat.',
  'Needed paper towels restocked.',
  'Hidden gem, barely anyone here.',
  'Long line midday, go early.',
  undefined,
];
const names = ['Ashley', 'Marcus', 'Priya', 'Dan', 'Jo', 'Sam', 'Lee'];

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export const MOCK_RATINGS: Rating[] = MOCK_BATHROOMS.flatMap((b, i) => {
  const rand = seeded(i + 7);
  const n = 2 + Math.floor(rand() * 4);
  return Array.from({ length: n }, (_, j) => {
    const overall = 2 + Math.round(rand() * 3);
    return {
      id: `seed-${b.id}-${j}`,
      bathroomId: b.id,
      overall,
      cleanliness: Math.max(1, Math.min(5, overall + Math.round(rand() * 2 - 1))),
      waitMinutes: Math.round(rand() * 10),
      comment: comments[Math.floor(rand() * comments.length)],
      userName: names[Math.floor(rand() * names.length)],
      createdAt: new Date(Date.UTC(2026, 10, 1 + ((i + j) % 30))).toISOString(),
    };
  });
});
