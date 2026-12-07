export type ParkId = 'magic-kingdom' | 'epcot' | 'hollywood-studios' | 'animal-kingdom';

/** Local park coordinates in meters: x = east, y = north, relative to the park origin. */
export interface Point {
  x: number;
  y: number;
}

export interface LatLng {
  latitude: number;
  longitude: number;
}

/**
 * Walking paths of a park, imported from OpenStreetMap (scripts/import-osm.ts).
 * Flat arrays keep the bundled JSON small: nodes = [x0, y0, x1, y1, ...] in meters,
 * edges = [a0, b0, a1, b1, ...] as node indexes.
 */
export interface WalkGraph {
  nodes: number[];
  edges: number[];
}

export interface Park {
  id: ParkId;
  name: string;
  shortName: string;
  color: string;
  accent: string;
  icon: string; // Ionicons name
  origin: LatLng; // lat/lng of local (0,0)
  entrance: Point; // where routing starts when you're not in the park
  graph: WalkGraph;
  outline: Point[]; // park boundary, for the web map
  lands: { name: string; x: number; y: number }[];
}

export type BathroomFeature = 'companion' | 'baby-care' | 'changing-table' | 'large' | 'air-conditioned';

export interface Bathroom {
  id: string;
  parkId: ParkId;
  name: string;
  land: string;
  description: string;
  x: number;
  y: number;
  features: BathroomFeature[];
  /** OpenStreetMap element this restroom came from, e.g. "node/123". */
  osmId?: string;
}

export interface Rating {
  id: string;
  bathroomId: string;
  overall: number; // 1-5
  cleanliness: number; // 1-5
  waitMinutes: number;
  comment?: string;
  createdAt: string; // ISO
  userName?: string;
}

export interface NewRating {
  bathroomId: string;
  overall: number;
  cleanliness: number;
  waitMinutes: number;
  comment?: string;
  userName?: string;
}

export interface RatingSummary {
  bathroomId: string;
  count: number;
  avgOverall: number | null;
  avgCleanliness: number | null;
  avgWaitMinutes: number | null;
}
