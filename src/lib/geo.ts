import { LatLng, Park, Point } from '@/types';

const M_PER_DEG_LAT = 111_320;

export function toLocal(park: Park, ll: LatLng): Point {
  const cos = Math.cos((park.origin.latitude * Math.PI) / 180);
  return {
    x: (ll.longitude - park.origin.longitude) * M_PER_DEG_LAT * cos,
    y: (ll.latitude - park.origin.latitude) * M_PER_DEG_LAT,
  };
}

export function toLatLng(park: Park, p: Point): LatLng {
  const cos = Math.cos((park.origin.latitude * Math.PI) / 180);
  return {
    latitude: park.origin.latitude + p.y / M_PER_DEG_LAT,
    longitude: park.origin.longitude + p.x / (M_PER_DEG_LAT * cos),
  };
}

export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function parkBounds(park: Park) {
  const xs = park.nodes.map((n) => n.x);
  const ys = park.nodes.map((n) => n.y);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/** True when a point is inside the park's walkway area (with a margin). */
export function isInsidePark(park: Park, p: Point, marginM = 250): boolean {
  const b = parkBounds(park);
  return p.x >= b.minX - marginM && p.x <= b.maxX + marginM && p.y >= b.minY - marginM && p.y <= b.maxY + marginM;
}
