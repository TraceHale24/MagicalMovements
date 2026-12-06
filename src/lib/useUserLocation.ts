import * as Location from 'expo-location';
import { useEffect, useMemo, useState } from 'react';
import { Park, Point } from '@/types';
import { isInsidePark, toLocal } from './geo';

export type LocationSource = 'gps' | 'manual' | 'simulated';

/**
 * Live GPS position in park coordinates. When you are not in the park (or GPS is
 * denied), it falls back to the park entrance so routing still works; tapping the
 * map sets a manual position, which overrides both.
 */
export function useUserLocation(park: Park) {
  const [gps, setGps] = useState<Point | null>(null);
  // A manual pin belongs to the park it was dropped in, so switching parks drops it.
  const [pin, setPin] = useState<{ parkId: string; point: Point } | null>(null);
  const manual = pin?.parkId === park.id ? pin.point : null;
  const [permission, setPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');

  useEffect(() => {
    let sub: Location.LocationSubscription | undefined;
    let cancelled = false;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;
        if (status !== 'granted') {
          setPermission('denied');
          return;
        }
        setPermission('granted');
        sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, distanceInterval: 5 },
          (loc) => setGps(toLocal(park, loc.coords)),
        );
        if (cancelled) sub.remove();
      } catch {
        if (!cancelled) setPermission('denied');
      }
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [park]);

  return useMemo(() => {
    const entrance = park.nodes.find((n) => n.id === park.entranceNodeId)!;
    let point: Point = { x: entrance.x, y: entrance.y };
    let source: LocationSource = 'simulated';
    if (manual) {
      point = manual;
      source = 'manual';
    } else if (gps && isInsidePark(park, gps)) {
      point = gps;
      source = 'gps';
    }
    return {
      point,
      source,
      permission,
      setManual: (p: Point) => setPin({ parkId: park.id, point: p }),
      clearManual: () => setPin(null),
    };
  }, [park, gps, manual, permission]);
}
