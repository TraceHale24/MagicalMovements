import { LatLng, Park, Point } from '@/types';

const M_PER_DEG_LAT = 111_320;

export function toLocal(park: { origin: LatLng }, ll: LatLng): Point {
  const cos = Math.cos((park.origin.latitude * Math.PI) / 180);
  return {
    x: (ll.longitude - park.origin.longitude) * M_PER_DEG_LAT * cos,
    y: (ll.latitude - park.origin.latitude) * M_PER_DEG_LAT,
  };
}

export function toLatLng(park: { origin: LatLng }, p: Point): LatLng {
  const cos = Math.cos((park.origin.latitude * Math.PI) / 180);
  return {
    latitude: park.origin.latitude + p.y / M_PER_DEG_LAT,
    longitude: park.origin.longitude + p.x / (M_PER_DEG_LAT * cos),
  };
}

export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

const boundsCache = new WeakMap<Park, { minX: number; maxX: number; minY: number; maxY: number }>();

/** Bounding box of the park outline (falls back to the path network). */
export function parkBounds(park: Park) {
  const cached = boundsCache.get(park);
  if (cached) return cached;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const add = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  if (park.outline.length) park.outline.forEach((p) => add(p.x, p.y));
  else for (let i = 0; i < park.graph.nodes.length; i += 2) add(park.graph.nodes[i], park.graph.nodes[i + 1]);
  const b = { minX, maxX, minY, maxY };
  boundsCache.set(park, b);
  return b;
}

/** True when a point is inside the park's walkway area (with a margin). */
export function isInsidePark(park: Park, p: Point, marginM = 150): boolean {
  const b = parkBounds(park);
  return p.x >= b.minX - marginM && p.x <= b.maxX + marginM && p.y >= b.minY - marginM && p.y <= b.maxY + marginM;
}
