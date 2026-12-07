import { Bathroom, Park, Point, RatingSummary, WalkGraph } from '@/types';
import { dist } from './geo';

export const WALK_SPEED_MPS = 1.2; // average park walking pace, crowds included
const DEFAULT_WAIT_MIN = 2; // assumed wait when nobody has reported one

export interface Route {
  bathroom: Bathroom;
  path: Point[]; // user -> along the paths -> restroom door
  distanceM: number;
  walkMin: number;
  waitMin: number;
  totalMin: number;
}

/** Adjacency in compressed form: neighbors of node i are adjTo[adjStart[i] .. adjStart[i+1]). */
interface Compiled {
  n: number;
  xs: Float64Array;
  ys: Float64Array;
  edgeA: Int32Array;
  edgeB: Int32Array;
  adjStart: Int32Array;
  adjTo: Int32Array;
  adjW: Float64Array;
}

const compiledCache = new WeakMap<WalkGraph, Compiled>();

function compile(g: WalkGraph): Compiled {
  const cached = compiledCache.get(g);
  if (cached) return cached;
  const n = g.nodes.length / 2;
  const m = g.edges.length / 2;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    xs[i] = g.nodes[2 * i];
    ys[i] = g.nodes[2 * i + 1];
  }
  const edgeA = new Int32Array(m);
  const edgeB = new Int32Array(m);
  const degree = new Int32Array(n + 1);
  for (let e = 0; e < m; e++) {
    edgeA[e] = g.edges[2 * e];
    edgeB[e] = g.edges[2 * e + 1];
    degree[edgeA[e]]++;
    degree[edgeB[e]]++;
  }
  const adjStart = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) adjStart[i + 1] = adjStart[i] + degree[i];
  const fill = adjStart.slice(0, n);
  const adjTo = new Int32Array(2 * m);
  const adjW = new Float64Array(2 * m);
  for (let e = 0; e < m; e++) {
    const a = edgeA[e];
    const b = edgeB[e];
    const w = Math.hypot(xs[a] - xs[b], ys[a] - ys[b]);
    adjTo[fill[a]] = b;
    adjW[fill[a]++] = w;
    adjTo[fill[b]] = a;
    adjW[fill[b]++] = w;
  }
  const c = { n, xs, ys, edgeA, edgeB, adjStart, adjTo, adjW };
  compiledCache.set(g, c);
  return c;
}

interface Snap {
  a: number; // edge endpoints
  b: number;
  point: Point; // closest point on the path network
  off: number; // straight-line distance from the original point to `point`
}

/** Closest point on any path segment. */
function snap(c: Compiled, p: Point): Snap | null {
  let best: Snap | null = null;
  for (let e = 0; e < c.edgeA.length; e++) {
    const a = c.edgeA[e];
    const b = c.edgeB[e];
    const ax = c.xs[a];
    const ay = c.ys[a];
    const dx = c.xs[b] - ax;
    const dy = c.ys[b] - ay;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / len2));
    const qx = ax + t * dx;
    const qy = ay + t * dy;
    const off = Math.hypot(p.x - qx, p.y - qy);
    if (!best || off < best.off) best = { a, b, point: { x: qx, y: qy }, off };
  }
  return best;
}

// Restrooms don't move, so their snaps are computed once per graph.
const restroomSnapCache = new WeakMap<WalkGraph, Map<string, Snap | null>>();
function snapRestroom(g: WalkGraph, c: Compiled, b: Bathroom) {
  let m = restroomSnapCache.get(g);
  if (!m) restroomSnapCache.set(g, (m = new Map()));
  const key = `${b.id}:${b.x}:${b.y}`;
  if (!m.has(key)) m.set(key, snap(c, b));
  return m.get(key)!;
}

/** Minimal binary heap of (node, distance) pairs. */
class Heap {
  private nodes: number[] = [];
  private keys: number[] = [];
  get size() {
    return this.nodes.length;
  }
  push(node: number, key: number) {
    let i = this.nodes.length;
    this.nodes.push(node);
    this.keys.push(key);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.keys[p] <= key) break;
      this.nodes[i] = this.nodes[p];
      this.keys[i] = this.keys[p];
      i = p;
    }
    this.nodes[i] = node;
    this.keys[i] = key;
  }
  pop(): [number, number] {
    const top: [number, number] = [this.nodes[0], this.keys[0]];
    const lastN = this.nodes.pop()!;
    const lastK = this.keys.pop()!;
    const len = this.nodes.length;
    if (len) {
      let i = 0;
      while (true) {
        const l = 2 * i + 1;
        if (l >= len) break;
        const r = l + 1;
        const c = r < len && this.keys[r] < this.keys[l] ? r : l;
        if (this.keys[c] >= lastK) break;
        this.nodes[i] = this.nodes[c];
        this.keys[i] = this.keys[c];
        i = c;
      }
      this.nodes[i] = lastN;
      this.keys[i] = lastK;
    }
    return top;
  }
}

/** Dijkstra from the user's snapped position along the path network. */
function shortestFrom(c: Compiled, start: Snap) {
  const d = new Float64Array(c.n).fill(Infinity);
  const prev = new Int32Array(c.n).fill(-1);
  const heap = new Heap();
  for (const s of [start.a, start.b]) {
    const sd = Math.hypot(start.point.x - c.xs[s], start.point.y - c.ys[s]);
    if (sd < d[s]) {
      d[s] = sd;
      heap.push(s, sd);
    }
  }
  while (heap.size) {
    const [u, du] = heap.pop();
    if (du > d[u]) continue;
    for (let k = c.adjStart[u]; k < c.adjStart[u + 1]; k++) {
      const v = c.adjTo[k];
      const nd = du + c.adjW[k];
      if (nd < d[v]) {
        d[v] = nd;
        prev[v] = u;
        heap.push(v, nd);
      }
    }
  }
  const pathTo = (node: number): Point[] => {
    const out: Point[] = [];
    for (let cur = node; cur !== -1; cur = prev[cur]) out.push({ x: c.xs[cur], y: c.ys[cur] });
    return out.reverse();
  };
  return { d, pathTo };
}

/** Ranks every restroom by total time: walking time along the paths plus the reported average wait. */
export function rankBathrooms(
  park: Park,
  user: Point,
  bathrooms: Bathroom[],
  summaries: Record<string, RatingSummary>,
): Route[] {
  const c = compile(park.graph);
  const valid = Number.isFinite(user.x) && Number.isFinite(user.y);
  const from = valid ? user : park.entrance;
  const start = snap(c, from);
  if (!start) return [];
  const { d, pathTo } = shortestFrom(c, start);
  const lead = start.off; // walking from where you stand onto the nearest path

  // Same edge as the user: walk straight along it, no graph search needed.
  const sameEdge = (s: Snap) => (s.a === start.a && s.b === start.b) || (s.a === start.b && s.b === start.a);

  return bathrooms
    .map((b) => {
      const s = snapRestroom(park.graph, c, b);
      let distanceM = Infinity;
      let path: Point[] = [];
      if (s) {
        const viaA = d[s.a] + Math.hypot(s.point.x - c.xs[s.a], s.point.y - c.ys[s.a]);
        const viaB = d[s.b] + Math.hypot(s.point.x - c.xs[s.b], s.point.y - c.ys[s.b]);
        const direct = sameEdge(s) ? dist(start.point, s.point) : Infinity;
        const along = Math.min(viaA, viaB, direct);
        distanceM = lead + along + s.off;
        const middle = along === direct ? [] : pathTo(viaA <= viaB ? s.a : s.b);
        path = [from, start.point, ...middle, s.point, { x: b.x, y: b.y }];
      }
      const walkMin = distanceM / WALK_SPEED_MPS / 60;
      const waitMin = summaries[b.id]?.avgWaitMinutes ?? DEFAULT_WAIT_MIN;
      return { bathroom: b, path, distanceM, walkMin, waitMin, totalMin: walkMin + waitMin };
    })
    .filter((r) => Number.isFinite(r.distanceM))
    .sort((a, b) => a.totalMin - b.totalMin);
}
