import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Bathroom, NewRating, Rating, RatingSummary } from '@/types';
import { BathroomRepository } from './repository';

/**
 * Supabase-backed repository. Matches supabase/migrations/0001_init.sql.
 * Enabled automatically when EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are set.
 */

type BathroomRow = {
  id: string; park_id: Bathroom['parkId']; name: string; land: string; description: string;
  x: number; y: number; features: Bathroom['features']; osm_id: string | null;
};
type RatingRow = {
  id: string; bathroom_id: string; overall: number; cleanliness: number; wait_minutes: number;
  comment: string | null; user_name: string | null; created_at: string;
};
type SummaryRow = {
  bathroom_id: string; rating_count: number; avg_overall: number | null;
  avg_cleanliness: number | null; avg_wait_minutes: number | null;
};

const toBathroom = (r: BathroomRow): Bathroom => ({
  id: r.id, parkId: r.park_id, name: r.name, land: r.land, description: r.description,
  x: r.x, y: r.y, features: r.features ?? [], osmId: r.osm_id ?? undefined,
});
const toRating = (r: RatingRow): Rating => ({
  id: r.id, bathroomId: r.bathroom_id, overall: r.overall, cleanliness: r.cleanliness,
  waitMinutes: r.wait_minutes, comment: r.comment ?? undefined, userName: r.user_name ?? undefined,
  createdAt: r.created_at,
});

export function createSupabaseRepository(url: string, anonKey: string): BathroomRepository {
  const client: SupabaseClient = createClient(url, anonKey, {
    auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });

  return {
    kind: 'supabase',
    async listBathrooms(parkId) {
      const { data, error } = await client.from('bathrooms').select('*').eq('park_id', parkId).order('name');
      if (error) throw error;
      return (data as BathroomRow[]).map(toBathroom);
    },
    async getBathroom(id) {
      const { data, error } = await client.from('bathrooms').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data ? toBathroom(data as BathroomRow) : null;
    },
    async listRatings(bathroomId) {
      const { data, error } = await client
        .from('ratings').select('*').eq('bathroom_id', bathroomId)
        .order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return (data as RatingRow[]).map(toRating);
    },
    async getRatingSummaries(parkId) {
      const { data, error } = await client.from('bathroom_rating_summaries').select('*').eq('park_id', parkId);
      if (error) throw error;
      const out: Record<string, RatingSummary> = {};
      for (const r of data as SummaryRow[]) {
        out[r.bathroom_id] = {
          bathroomId: r.bathroom_id, count: r.rating_count, avgOverall: r.avg_overall,
          avgCleanliness: r.avg_cleanliness, avgWaitMinutes: r.avg_wait_minutes,
        };
      }
      return out;
    },
    async addRating(input: NewRating) {
      const { data, error } = await client
        .from('ratings')
        .insert({
          bathroom_id: input.bathroomId, overall: input.overall, cleanliness: input.cleanliness,
          wait_minutes: input.waitMinutes, comment: input.comment ?? null, user_name: input.userName ?? null,
        })
        .select().single();
      if (error) throw error;
      return toRating(data as RatingRow);
    },
  };
}
