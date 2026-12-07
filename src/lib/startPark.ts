import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { getPark, PARKS } from '@/data/parks';
import { ParkId } from '@/types';
import { isInsidePark, toLocal } from './geo';

const LAST_PARK_KEY = 'magical-movements/last-park/v1';

export async function saveLastPark(id: ParkId) {
  try {
    await AsyncStorage.setItem(LAST_PARK_KEY, id);
  } catch {
    // Not critical: worst case the picker shows next launch.
  }
}

async function loadLastPark(): Promise<ParkId | null> {
  try {
    const id = await AsyncStorage.getItem(LAST_PARK_KEY);
    return id && getPark(id) ? (id as ParkId) : null;
  } catch {
    return null;
  }
}

const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);

/** The park the device is in right now, if any. Gives up after a few seconds so launch never hangs. */
async function detectParkFromGps(): Promise<ParkId | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const pos =
      (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 }).catch(() => null)) ??
      (await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), 4000));
    if (!pos) return null;
    return PARKS.find((p) => isInsidePark(p, toLocal(p, pos.coords), 400))?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Park to open on launch: where you are now, else the last park you used, else none (show the picker).
 * The whole location check is capped, because a permission prompt or a stuck location service
 * can otherwise leave launch waiting forever.
 */
export async function resolveStartPark(): Promise<ParkId | null> {
  return (await withTimeout(detectParkFromGps(), 5000)) ?? (await loadLastPark());
}
