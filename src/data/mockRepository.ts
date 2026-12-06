import AsyncStorage from '@react-native-async-storage/async-storage';
import { NewRating, ParkId, Rating } from '@/types';
import { MOCK_BATHROOMS, MOCK_RATINGS } from './mockBathrooms';
import { BathroomRepository, summarize } from './repository';

const STORAGE_KEY = 'magical-movements/user-ratings/v1';

/** In-memory mock backed by AsyncStorage, so ratings you add survive app restarts. */
export function createMockRepository(): BathroomRepository {
  let userRatings: Rating[] | null = null;

  async function loadUserRatings(): Promise<Rating[]> {
    if (userRatings) return userRatings;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      userRatings = raw ? (JSON.parse(raw) as Rating[]) : [];
    } catch {
      userRatings = [];
    }
    return userRatings;
  }

  async function allRatings() {
    return [...(await loadUserRatings()), ...MOCK_RATINGS];
  }

  return {
    kind: 'mock',
    async listBathrooms(parkId: ParkId) {
      return MOCK_BATHROOMS.filter((b) => b.parkId === parkId);
    },
    async getBathroom(id) {
      return MOCK_BATHROOMS.find((b) => b.id === id) ?? null;
    },
    async listRatings(bathroomId) {
      return (await allRatings())
        .filter((r) => r.bathroomId === bathroomId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async getRatingSummaries(parkId) {
      const ratings = await allRatings();
      const out: Record<string, ReturnType<typeof summarize>> = {};
      for (const b of MOCK_BATHROOMS.filter((x) => x.parkId === parkId)) {
        out[b.id] = summarize(b.id, ratings.filter((r) => r.bathroomId === b.id));
      }
      return out;
    },
    async addRating(input: NewRating) {
      const list = await loadUserRatings();
      const rating: Rating = {
        ...input,
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
      };
      userRatings = [rating, ...list];
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(userRatings));
      return rating;
    },
  };
}
