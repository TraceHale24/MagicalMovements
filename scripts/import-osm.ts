/// <reference types="node" />
/**
 * Imports walking paths and restrooms for the four parks from OpenStreetMap.
 *
 *   npm run import:osm                    # downloads fresh data from the Overpass API
 *   npm run import:osm -- path/to.json    # uses a saved Overpass response instead
 *
 * Entrance hints live in src/data/parkMeta.ts.
 * Writes src/data/osm/<park>.json (paths, outline, entrance, lands) and
 * src/data/restrooms.json. Then run `npm run seed:sql` to update supabase/seed.sql.
 *
 * Data © OpenStreetMap contributors, available under the Open Database License (ODbL).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PARK_META, ParkMeta } from '../src/data/parkMeta';
import { toLocal } from '../src/lib/geo';
import type { Bathroom, BathroomFeature, Point } from '../src/types';

const OVERPASS = 'https://overpass-api.de/api/interpreter';

// Paths people walk on. Excludes service roads (backstage), ride tracks (raceway), etc.
const WALKABLE = new Set(['footway', 'pedestrian', 'path', 'steps', 'living_street', 'corridor']);
const BLOCKED_ACCESS = new Set(['private', 'no', 'staff', 'employees']);

// Land outlines in OSM are tagged place=locality. Fix typos and skip small sub-areas.
const LAND_RENAME: Record<string, string> = {
  'Commissionary Lane': 'Commissary Lane',
  'Grand Avenure': 'Grand Avenue',
  'Star Wars: Galaxy’s Edge': "Star Wars: Galaxy's Edge",
};
const LAND_SKIP = new Set(['Tumble Weed', 'Caribe Bazaar', 'France Island']);
const LAND_PLACES = new Set(['locality', 'island']); // AK's Discovery Island is mapped as an island
// Place names too generic to name a restroom after.
const GENERIC_POI = /^(concessions?|snacks?|merchandise|gift shop|restrooms?|toilets?|refreshments?)$/i;
const CLOSED_AREA = 'Closed for construction';

const MERGE_RESTROOMS_M = 30; // separate men's/women's points this close are one restroom
const NAME_FROM_POI_M = 150; // name a restroom after a place this close
// Restrooms farther than this from any guest path are skipped: backstage staff restrooms,
// or places like Rafiki's Planet Watch that you can only reach by train.
const MAX_FROM_PATH_M = 120;

type OsmGeom = { lat: number; lon: number } | null;
interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  tags?: Record<string, string>;
  lat?: number;
  lon?: number;
  geometry?: OsmGeom[];
  center?: { lat: number; lon: number };
  bounds?: { minlat: number; minlon: number; maxlat: number; maxlon: number };
}

function query(): string {
  const ids = PARK_META.map((p) => p.osmWayId).join(',');
  return `[out:json][timeout:180];
way(id:${ids})->.p;
.p out geom;
.p map_to_area->.a;
(
  way(area.a)["highway"];
  nwr(area.a)["amenity"="toilets"];
  nwr(area.a)["name"]["highway"!~"."];
);
out geom;`;
}

async function load(): Promise<OsmElement[]> {
  const file = process.argv[2];
  if (file) return JSON.parse(readFileSync(file, 'utf8')).elements;
  let wait = 15_000;
  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch(OVERPASS, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'magical-movements-osm-import/0.1' },
      body: new URLSearchParams({ data: query() }),
    });
    if (res.ok) return (await res.json()).elements;
    console.warn(`Overpass busy (${res.status}), retrying in ${wait / 1000}s…`);
    await new Promise((r) => setTimeout(r, wait));
    wait *= 2;
  }
  throw new Error('Overpass API unavailable; try again later or pass a saved response file.');
}

// ---------- geometry helpers ----------

const geomPoints = (e: OsmElement) => (e.geometry ?? []).filter((g): g is { lat: number; lon: number } => !!g);

function centerOf(e: OsmElement): { latitude: number; longitude: number } | null {
  if (e.lat != null && e.lon != null) return { latitude: e.lat, longitude: e.lon };
  if (e.center) return { latitude: e.center.lat, longitude: e.center.lon };
  const g = geomPoints(e);
  if (g.length) return { latitude: g.reduce((s, p) => s + p.lat, 0) / g.length, longitude: g.reduce((s, p) => s + p.lon, 0) / g.length };
  if (e.bounds) return { latitude: (e.bounds.minlat + e.bounds.maxlat) / 2, longitude: (e.bounds.minlon + e.bounds.maxlon) / 2 };
  return null;
}

function inPolygon(p: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function polygonArea(poly: Point[]): number {
  let s = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) s += (poly[j].x + poly[i].x) * (poly[j].y - poly[i].y);
  return Math.abs(s / 2);
}

const d = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const r1 = (n: number) => Math.round(n * 10) / 10;

// ---------- per-park import ----------

interface Land {
  name: string;
  poly: Point[];
  area: number;
  center: Point;
}

function importPark(meta: ParkMeta, els: OsmElement[]) {
  const local = (ll: { latitude: number; longitude: number }) => toLocal(meta, ll);
  const outlineEl = els.find((e) => e.type === 'way' && e.id === meta.osmWayId && e.geometry);
  if (!outlineEl) throw new Error(`Outline for ${meta.name} (way ${meta.osmWayId}) not in data`);
  const outline = geomPoints(outlineEl).map((g) => local({ latitude: g.lat, longitude: g.lon }));
  const inPark = (p: Point) => inPolygon(p, outline);

  // Lands, plus any area closed for construction.
  const lands: Land[] = [];
  const closed: Point[][] = [];
  for (const e of els) {
    const name = e.tags?.name;
    if (!name || e.type !== 'way' || !LAND_PLACES.has(e.tags?.place ?? '') || !e.geometry) continue;
    const poly = geomPoints(e).map((g) => local({ latitude: g.lat, longitude: g.lon }));
    const center = { x: poly.reduce((s, p) => s + p.x, 0) / poly.length, y: poly.reduce((s, p) => s + p.y, 0) / poly.length };
    if (!inPark(center)) continue;
    if (name === CLOSED_AREA) closed.push(poly);
    else if (!LAND_SKIP.has(name)) lands.push({ name: LAND_RENAME[name] ?? name, poly, area: polygonArea(poly), center });
  }
  const inClosed = (p: Point) => closed.some((poly) => inPolygon(p, poly));

  const landAt = (p: Point): string => {
    const containing = lands.filter((l) => inPolygon(p, l.poly)).sort((a, b) => a.area - b.area);
    let name = containing[0]?.name ?? [...lands].sort((a, b) => d(a.center, p) - d(b.center, p))[0]?.name ?? meta.name;
    // EPCOT's old "Future World" area is now three neighborhoods, split west / middle / east.
    if (name === 'Future World') name = Math.abs(p.x) < 120 ? 'World Celebration' : p.x < 0 ? 'World Nature' : 'World Discovery';
    // EPCOT: the "Future World" outline reaches into the lagoon-side pavilions (Mexico, Canada);
    // everything south of Showcase Plaza is World Showcase.
    if (meta.id === 'epcot' && p.y < -340) name = 'World Showcase';
    return name;
  };

  // ---- walking paths -> graph ----
  // Ways that meet share an OSM node, which has identical coordinates, so join by coordinates.
  const nodeIndex = new Map<string, number>();
  const nodes: Point[] = [];
  const edgeSet = new Set<string>();
  const edges: [number, number][] = [];
  for (const e of els) {
    const t = e.tags ?? {};
    if (e.type !== 'way' || !WALKABLE.has(t.highway ?? '') || BLOCKED_ACCESS.has(t.access ?? '') || !e.geometry) continue;
    const pts = e.geometry.map((g) => (g ? local({ latitude: g.lat, longitude: g.lon }) : null));
    if (!pts.some((p) => p && inPark(p))) continue;
    const c = centerOf(e);
    if (c && inClosed(local(c))) continue;
    let prev = -1;
    e.geometry.forEach((g, i) => {
      const p = pts[i];
      if (!g || !p) return void (prev = -1);
      const coordKey = `${g.lat},${g.lon}`;
      let idx = nodeIndex.get(coordKey);
      if (idx === undefined) {
        idx = nodes.length;
        nodes.push(p);
        nodeIndex.set(coordKey, idx);
      }
      if (prev !== -1 && prev !== idx) {
        const key = prev < idx ? `${prev}-${idx}` : `${idx}-${prev}`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push([prev, idx]);
        }
      }
      prev = idx;
    });
  }

  // Keep the largest connected network (drops isolated backstage or rooftop bits).
  const adj: number[][] = nodes.map(() => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const comp = new Int32Array(nodes.length).fill(-1);
  const sizes: number[] = [];
  for (let s = 0; s < nodes.length; s++) {
    if (comp[s] !== -1) continue;
    const id = sizes.length;
    let size = 0;
    const stack = [s];
    comp[s] = id;
    while (stack.length) {
      const u = stack.pop()!;
      size++;
      for (const v of adj[u]) if (comp[v] === -1) { comp[v] = id; stack.push(v); }
    }
    sizes.push(size);
  }
  const main = sizes.indexOf(Math.max(...sizes));

  // Drop straight-through points (degree 2, nearly collinear) to keep the bundle small.
  const keep = nodes.map((_, i) => comp[i] === main);
  const removed = new Set<number>();
  for (let i = 0; i < nodes.length; i++) {
    if (!keep[i] || adj[i].length !== 2) continue;
    const [a, b] = adj[i];
    if (a === b || removed.has(a) || removed.has(b)) continue;
    const pa = nodes[a];
    const pb = nodes[b];
    const pi = nodes[i];
    // distance from pi to segment ab
    const dx = pb.x - pa.x;
    const dy = pb.y - pa.y;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((pi.x - pa.x) * dx + (pi.y - pa.y) * dy) / len2));
    if (Math.hypot(pi.x - (pa.x + t * dx), pi.y - (pa.y + t * dy)) < 1.0) {
      removed.add(i);
      adj[a] = adj[a].map((x) => (x === i ? b : x));
      adj[b] = adj[b].map((x) => (x === i ? a : x));
    }
  }
  const finalIndex = new Map<number, number>();
  const flatNodes: number[] = [];
  nodes.forEach((p, i) => {
    if (!keep[i] || removed.has(i)) return;
    finalIndex.set(i, flatNodes.length / 2);
    flatNodes.push(r1(p.x), r1(p.y));
  });
  const flatEdges: number[] = [];
  const seenEdge = new Set<string>();
  finalIndex.forEach((ia, a) => {
    for (const b of adj[a]) {
      const ib = finalIndex.get(b);
      if (ib === undefined) continue;
      const key = ia < ib ? `${ia}-${ib}` : `${ib}-${ia}`;
      if (seenEdge.has(key)) continue;
      seenEdge.add(key);
      flatEdges.push(ia, ib);
    }
  });
  const graphPoints: Point[] = [];
  for (let i = 0; i < flatNodes.length; i += 2) graphPoints.push({ x: flatNodes[i], y: flatNodes[i + 1] });
  const nearestGraphPoint = (p: Point) => graphPoints.reduce((best, q) => (d(q, p) < d(best, p) ? q : best), graphPoints[0]);

  // ---- entrance: walkway nearest the park's entrance hint ----
  const hint = meta.entranceHint;
  const hintPoint = 'near' in hint ? local(hint.near) : lands.find((l) => l.name === hint.land)?.center;
  if (!hintPoint) throw new Error(`Entrance hint for ${meta.name} not found`);
  const entrance = nearestGraphPoint(hintPoint);

  // ---- named places, for restroom names ----
  const landNames = new Set(lands.map((l) => l.name));
  const pois = els
    .filter((e) => {
      const t = e.tags ?? {};
      if (!t.name || landNames.has(t.name) || GENERIC_POI.test(t.name) || t.place || t.highway || t.amenity === 'toilets') return false;
      return !!(t.tourism === 'attraction' || ['restaurant', 'fast_food', 'cafe', 'bar', 'ice_cream', 'theatre'].includes(t.amenity ?? '') || t.shop);
    })
    .map((e) => ({ name: e.tags!.name, p: local(centerOf(e)!), attraction: e.tags!.tourism === 'attraction' }))
    .filter((x) => inPark(x.p));

  // ---- restrooms ----
  type Raw = { osmId: string; p: Point; tags: Record<string, string> };
  const raws: Raw[] = [];
  const seen = new Set<string>();
  for (const e of els) {
    const t = e.tags ?? {};
    if (t.amenity !== 'toilets' || t.portable === 'yes' || BLOCKED_ACCESS.has(t.access ?? '')) continue;
    const key = `${e.type}/${e.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const c = centerOf(e);
    if (!c) continue;
    const p = local(c);
    if (!inPark(p) || inClosed(p)) continue;
    raws.push({ osmId: key, p, tags: t });
  }
  // Merge nearby points (often one per gender) into a single restroom.
  const groups: Raw[][] = [];
  for (const r of raws) {
    const g = groups.find((grp) => grp.some((x) => d(x.p, r.p) < MERGE_RESTROOMS_M));
    if (g) g.push(r);
    else groups.push([r]);
  }

  const distToPaths = (p: Point) => {
    let best = Infinity;
    for (let i = 0; i < flatEdges.length; i += 2) {
      const a = graphPoints[flatEdges[i]];
      const b = graphPoints[flatEdges[i + 1]];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)));
    }
    return best;
  };
  const skipped: string[] = [];
  const reachable = groups.filter((grp) => {
    const c = { x: grp.reduce((s, r) => s + r.p.x, 0) / grp.length, y: grp.reduce((s, r) => s + r.p.y, 0) / grp.length };
    const off = distToPaths(c);
    if (off <= MAX_FROM_PATH_M) return true;
    skipped.push(`${grp[0].osmId} (${Math.round(off)} m from paths, in ${landAt(c)})`);
    return false;
  });

  const usedNames = new Set<string>();
  const restrooms: Bathroom[] = reachable.map((grp) => {
    const p = { x: r1(grp.reduce((s, r) => s + r.p.x, 0) / grp.length), y: r1(grp.reduce((s, r) => s + r.p.y, 0) / grp.length) };
    const tags = Object.assign({}, ...grp.map((r) => r.tags)) as Record<string, string>;
    const has = (k: string) => grp.some((r) => r.tags[k] === 'yes');
    const features: BathroomFeature[] = [];
    if (has('unisex')) features.push('companion');
    if (has('changing_table')) features.push('changing-table');
    if (grp.length >= 3) features.push('large');

    const land = landAt(p);
    // Distinct nearby place names, closest first (the same place is often mapped twice).
    const nearby: string[] = [];
    pois
      .map((x) => ({ ...x, dist: d(x.p, p) - (x.attraction ? 25 : 0) })) // slight preference for rides
      .filter((x) => x.dist < NAME_FROM_POI_M)
      .sort((a, b) => a.dist - b.dist)
      .forEach((x) => !nearby.includes(x.name) && nearby.push(x.name));

    // Prefer the OSM name; otherwise the closest place whose name isn't taken yet.
    const candidates = [
      ...(tags.name && !/^toilets?$/i.test(tags.name) ? [tags.name] : []),
      ...nearby.map((n) => `Restrooms near ${n}`),
      `${land} Restrooms`,
    ];
    let name = candidates.find((c) => !usedNames.has(c)) ?? candidates[0];
    for (let n = 2; usedNames.has(name); n++) name = `${candidates[0]} (${n})`;
    usedNames.add(name);
    const anchor = name.startsWith('Restrooms near ') ? name.slice('Restrooms near '.length) : nearby[0];
    const inLand = `in ${land}${land.endsWith('.') ? '' : '.'}`;

    const description =
      tags.access === 'customers'
        ? `Inside ${anchor ?? 'a building'} ${inLand} May be for its guests only.`
        : anchor
          ? `By ${anchor} ${inLand}`
          : `In ${land}${land.endsWith('.') ? '' : '.'}`;

    const first = grp[0].osmId;
    return {
      id: `${meta.shortName.toLowerCase()}-osm-${first.replace('/', '-')}`,
      parkId: meta.id,
      name,
      land,
      description,
      x: p.x,
      y: p.y,
      features,
      osmId: first,
    };
  });

  return {
    file: {
      generatedAt: new Date().toISOString().slice(0, 10),
      attribution: '© OpenStreetMap contributors (ODbL)',
      entrance: { x: r1(entrance.x), y: r1(entrance.y) },
      outline: outline.map((p) => [r1(p.x), r1(p.y)]).flat(),
      // One label per land: OSM often maps a land twice (place and island), so keep the largest.
      lands: [...lands]
        .sort((a, b) => b.area - a.area)
        .filter((l, i, all) => all.findIndex((o) => o.name === l.name) === i)
        .map((l) => ({ name: l.name, x: r1(l.center.x), y: r1(l.center.y) })),
      nodes: flatNodes,
      edges: flatEdges,
    },
    restrooms: restrooms.sort((a, b) => a.name.localeCompare(b.name)),
    stats: { nodes: flatNodes.length / 2, edges: flatEdges.length / 2, restrooms: restrooms.length, entranceOffM: Math.round(d(entrance, hintPoint)), skipped },
  };
}

async function main() {
  const els = await load();
  mkdirSync('src/data/osm', { recursive: true });
  const all: Bathroom[] = [];
  for (const meta of PARK_META) {
    const { file, restrooms, stats } = importPark(meta, els);
    writeFileSync(`src/data/osm/${meta.id}.json`, JSON.stringify(file));
    all.push(...restrooms);
    console.log(`${meta.name}: ${stats.nodes} path points, ${stats.edges} segments, ${stats.restrooms} restrooms; start point ${stats.entranceOffM} m from the entrance hint`);
    for (const s of stats.skipped) console.log(`  skipped restroom ${s}`);
  }
  writeFileSync('src/data/restrooms.json', JSON.stringify(all, null, 1) + '\n');
  console.log(`Wrote ${all.length} restrooms to src/data/restrooms.json`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
