import { Bathroom, Park, Point, RatingSummary } from '@/types';
import { dist } from './geo';

export const WALK_SPEED_MPS = 1.2; // average park walking pace, crowds included
const DEFAULT_WAIT_MIN = 2; // assumed wait when nobody has reported one

export interface Route {
  bathroom: Bathroom;
  path: Point[]; // user -> ... -> bathroom door
  distanceM: number;
  walkMin: number;
  waitMin: number;
  totalMin: number;
}

type Adj = Map<string, { to: string; w: number }[]>;

function buildGraph(park: Park): Adj {
  const byId = new Map(park.nodes.map((n) => [n.id, n]));
  const adj: Adj = new Map(park.nodes.map((n) => [n.id, []]));
  for (const [a, b] of park.edges) {
    const na = byId.get(a)!;
    const nb = byId.get(b)!;
    const w = dist(na, nb);
    adj.get(a)!.push({ to: b, w });
    adj.get(b)!.push({ to: a, w });
  }
  return adj;
}

/** Closest point on segment ab to p, plus where along the segment (0..1) it falls. */
function projectOnSegment(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return { t, point: { x: a.x + t * dx, y: a.y + t * dy } };
}

/**
 * Dijkstra from the user's position. The user is snapped onto the nearest walkway
 * segment, then both ends of that segment become starting points.
 */
function shortestFromUser(park: Park, user: Point) {
  const byId = new Map(park.nodes.map((n) => [n.id, n]));
  const adj = buildGraph(park);

  let best = { d: Infinity, a: '', b: '', point: user };
  for (const [a, b] of park.edges) {
    const pr = projectOnSegment(user, byId.get(a)!, byId.get(b)!);
    const d = dist(user, pr.point);
    if (d < best.d) best = { d, a, b, point: pr.point };
  }

  if (!best.a) {
    // Invalid user point (e.g. NaN); start from the entrance instead.
    const e = byId.get(park.entranceNodeId)!;
    best = { d: 0, a: e.id, b: e.id, point: { x: e.x, y: e.y } };
    user = best.point;
  }

  const distTo = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const visited = new Set<string>();
  for (const id of [best.a, best.b]) {
    distTo.set(id, best.d + dist(best.point, byId.get(id)!));
    prev.set(id, null);
  }

  // Graphs are tiny (<30 nodes), so a linear scan beats a heap here.
  while (true) {
    let u: string | null = null;
    let ud = Infinity;
    for (const [id, d] of distTo) if (!visited.has(id) && d < ud) { u = id; ud = d; }
    if (u === null) break;
    visited.add(u);
    for (const { to, w } of adj.get(u)!) {
      const nd = ud + w;
      if (nd < (distTo.get(to) ?? Infinity)) { distTo.set(to, nd); prev.set(to, u); }
    }
  }

  const pathTo = (nodeId: string): Point[] => {
    const ids: string[] = [];
    for (let cur: string | null | undefined = nodeId; cur; cur = prev.get(cur)) ids.unshift(cur);
    return [user, best.point, ...ids.map((id) => byId.get(id)!)];
  };

  return { distTo, pathTo };
}

/** Ranks every restroom by total time: walking time plus the reported average wait. */
export function rankBathrooms(
  park: Park,
  user: Point,
  bathrooms: Bathroom[],
  summaries: Record<string, RatingSummary>,
): Route[] {
  const { distTo, pathTo } = shortestFromUser(park, user);
  return bathrooms
    .map((b) => {
      const toNode = distTo.get(b.nodeId) ?? Infinity;
      const distanceM = toNode + dist(park.nodes.find((n) => n.id === b.nodeId)!, b);
      const walkMin = distanceM / WALK_SPEED_MPS / 60;
      const waitMin = summaries[b.id]?.avgWaitMinutes ?? DEFAULT_WAIT_MIN;
      return {
        bathroom: b,
        path: [...pathTo(b.nodeId), { x: b.x, y: b.y }],
        distanceM,
        walkMin,
        waitMin,
        totalMin: walkMin + waitMin,
      };
    })
    .sort((a, b) => a.totalMin - b.totalMin);
}
