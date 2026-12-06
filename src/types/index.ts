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

export interface WalkwayNode extends Point {
  id: string;
  label?: string;
}

export interface Park {
  id: ParkId;
  name: string;
  shortName: string;
  color: string;
  accent: string;
  icon: string; // Ionicons name
  origin: LatLng; // lat/lng of local (0,0)
  entranceNodeId: string;
  nodes: WalkwayNode[];
  edges: [string, string][];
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
  /** Walkway node this restroom's door connects to. */
  nodeId: string;
  features: BathroomFeature[];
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
