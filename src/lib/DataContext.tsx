import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { repository } from '@/data';
import { PARK_IDS } from '@/data/parks';
import { parkStats, ParkStats, rankParks } from '@/lib/parkStats';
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

/** Every park's stats for the park overview, refetched whenever a rating is added. */
export function useAllParkStats() {
  const { version } = useDataVersion();
  const [stats, setStats] = useState<ParkStats[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      PARK_IDS.map(async (id) => {
        const [b, s] = await Promise.all([repository.listBathrooms(id), repository.getRatingSummaries(id)]);
        return parkStats(id, b, s);
      }),
    )
      .then((all) => {
        if (cancelled) return;
        setStats(rankParks(all));
        setError(null);
      })
      .catch((e) => !cancelled && setError(String(e?.message ?? e)));
    return () => {
      cancelled = true;
    };
  }, [version]);

  return { stats, error };
}
