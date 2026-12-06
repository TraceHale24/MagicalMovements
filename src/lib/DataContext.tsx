import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { repository } from '@/data';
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

  return { bathrooms, summaries, loading, error };
}
