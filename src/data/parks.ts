import { Park, ParkId, Point } from '@/types';
import animalKingdom from './osm/animal-kingdom.json';
import epcot from './osm/epcot.json';
import hollywoodStudios from './osm/hollywood-studios.json';
import magicKingdom from './osm/magic-kingdom.json';
import { PARK_META } from './parkMeta';

/**
 * Parks = hand-maintained details (parkMeta.ts) + paths, outline, entrance and lands
 * imported from OpenStreetMap (scripts/import-osm.ts). © OpenStreetMap contributors (ODbL).
 */
interface OsmParkFile {
  entrance: Point;
  outline: number[];
  lands: { name: string; x: number; y: number }[];
  nodes: number[];
  edges: number[];
}

const OSM: Record<ParkId, OsmParkFile> = {
  'magic-kingdom': magicKingdom,
  epcot,
  'hollywood-studios': hollywoodStudios,
  'animal-kingdom': animalKingdom,
};

const pairs = (flat: number[]): Point[] => {
  const out: Point[] = [];
  for (let i = 0; i < flat.length; i += 2) out.push({ x: flat[i], y: flat[i + 1] });
  return out;
};

export const PARKS: Park[] = PARK_META.map((m) => {
  const o = OSM[m.id];
  return {
    id: m.id,
    name: m.name,
    shortName: m.shortName,
    color: m.color,
    accent: m.accent,
    icon: m.icon,
    origin: m.origin,
    entrance: o.entrance,
    outline: pairs(o.outline),
    lands: o.lands,
    graph: { nodes: o.nodes, edges: o.edges },
  };
});

export const getPark = (id: string): Park | undefined => PARKS.find((p) => p.id === id);
export const PARK_IDS = PARKS.map((p) => p.id) as ParkId[];
