import { createMockRepository } from './mockRepository';
import { BathroomRepository } from './repository';
import { createSupabaseRepository } from './supabaseRepository';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** Uses Supabase when its env vars are set, otherwise the built-in mock data. */
export const repository: BathroomRepository =
  url && key ? createSupabaseRepository(url, key) : createMockRepository();

export type { BathroomRepository } from './repository';
