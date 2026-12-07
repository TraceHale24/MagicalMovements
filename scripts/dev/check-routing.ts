/// <reference types="node" />
/** Sanity check: every restroom is reachable from each park's entrance, with plausible distances. */
import { MOCK_BATHROOMS } from '../../src/data/mockBathrooms';
import { PARKS } from '../../src/data/parks';
import { rankBathrooms } from '../../src/lib/routing';

let ok = true;
for (const park of PARKS) {
  const rooms = MOCK_BATHROOMS.filter((b) => b.parkId === park.id);
  const t0 = performance.now();
  const routes = rankBathrooms(park, park.entrance, rooms, {});
  const ms = performance.now() - t0;
  const unreachable = rooms.length - routes.length;
  const far = routes.filter((r) => r.distanceM > 3000);
  // Straight-line vs walking distance: walking should never be shorter.
  const shorter = routes.filter((r) => r.distanceM + 1 < Math.hypot(r.bathroom.x - park.entrance.x, r.bathroom.y - park.entrance.y));
  // How far each restroom sits from the nearest path (last path point -> door).
  const offPath = routes.map((r) => Math.hypot(r.path.at(-1)!.x - r.path.at(-2)!.x, r.path.at(-1)!.y - r.path.at(-2)!.y));
  console.log(
    `${park.name}: ${routes.length}/${rooms.length} reachable, ${ms.toFixed(1)} ms, ` +
      `nearest ${routes[0]?.bathroom.name} ${Math.round(routes[0]?.distanceM)} m, farthest ${Math.round(Math.max(...routes.map((r) => r.distanceM)))} m, ` +
      `max restroom-to-path ${Math.round(Math.max(...offPath))} m`,
  );
  if (unreachable || far.length || shorter.length) {
    ok = false;
    console.log('  PROBLEM', { unreachable, far: far.map((r) => r.bathroom.name), shorter: shorter.map((r) => r.bathroom.name) });
  }
  // Second run from a different spot to make sure snapping/caching holds up.
  const mid = routes[Math.floor(routes.length / 2)]?.bathroom;
  if (mid) {
    const again = rankBathrooms(park, { x: mid.x + 5, y: mid.y + 5 }, rooms, {});
    console.log(`  from ${mid.name}: nearest is ${again[0].bathroom.name} (${Math.round(again[0].distanceM)} m)`);
  }
}
process.exit(ok ? 0 : 1);
