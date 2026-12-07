import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { repository } from '@/data';
import { PARK_IDS } from '@/data/parks';
import { parkStats, rankParks } from '@/lib/parkStats';
import { Bathroom, ParkId, RatingSummary } from '@/types';

/** A version counter: bumping it makes every data hook refetch (e.g. after a new rating). */
const VersionContext = createContext<{ version: number; bump: () => void }>({ version: 0, bump: () => {} });

export function DataProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const bump = useCallback(() => setVersion((v) => v + 1), []);
  return <VersionContext.Provider value={{ version, bump }}>{children}</VersionContext.Provider>;
}

export const useDataVersion = () => useContext(VersionContext);

export function useParkData(parkId: ParkId) {
  const { version } = useDataVersion();
  const [bathrooms, setBathrooms] = useState<Bathroom[]>([]);
  const [summaries, setSummaries] = useState<Record<string, RatingSummary>>({});
  const [error, setError] = useState<string | null>(null);
  const key = `${parkId}:${version}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = loadedKey !== key;

  useEffect(() => {
    let cancelled = false;
    Promise.all([repository.listBathrooms(parkId), repository.getRatingSummaries(parkId)])
      .then(([b, s]) => {
        if (cancelled) return;
        setBathrooms(b);
        setSummaries(s);
        setError(null);
      })
      .catch((e) => !cancelled && setError(String(e?.message ?? e)))
      .finally(() => !cancelled && setLoadedKey(key));
    return () => {
      cancelled = true;
    };
  }, [parkId, key]);

  // Until the new park loads, don't hand back the previous park's restrooms.
  const current = useMemo(() => bathrooms.filter((b) => b.parkId === parkId), [bathrooms, parkId]);
  return { bathrooms: current, summaries, loading, error };
}

/** Every park's restrooms and rating summaries, refetched whenever a rating is added. */
export function useAllParks() {
  const { version } = useDataVersion();
  const [parks, setParks] = useState<{ parkId: ParkId; bathrooms: Bathroom[]; summaries: Record<string, RatingSummary> }[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      PARK_IDS.map(async (parkId) => {
        const [bathrooms, summaries] = await Promise.all([repository.listBathrooms(parkId), repository.getRatingSummaries(parkId)]);
        return { parkId, bathrooms, summaries };
      }),
    )
      .then((all) => {
        if (cancelled) return;
        setParks(all);
        setError(null);
      })
      .catch((e) => !cancelled && setError(String(e?.message ?? e)));
    return () => {
      cancelled = true;
    };
  }, [version]);

  return { parks, error };
}

/** Every park's stats for the park overview, best-rated first. */
export function useAllParkStats() {
  const { parks, error } = useAllParks();
  const stats = useMemo(
    () => (parks ? rankParks(parks.map((p) => parkStats(p.parkId, p.bathrooms, p.summaries))) : null),
    [parks],
  );
  return { stats, error };
}
