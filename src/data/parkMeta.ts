import { LatLng, ParkId } from '@/types';

/** Hand-maintained details for each park. Paths and restrooms come from OpenStreetMap. */
export interface ParkMeta {
  id: ParkId;
  name: string;
  shortName: string;
  color: string;
  accent: string;
  icon: string; // Ionicons name
  origin: LatLng; // lat/lng of local (0,0); all park coordinates are meters from here
  osmWayId: number; // the park's outline in OpenStreetMap (tourism=theme_park)
  /**
   * Near the main gate; routing starts at the walkway closest to it when you're not in the park.
   * Either a point (the park's transit station in OSM) or the name of the entry land.
   */
  entranceHint: { near: LatLng } | { land: string };
}

export const PARK_META: ParkMeta[] = [
  {
    id: 'magic-kingdom',
    name: 'Magic Kingdom',
    shortName: 'MK',
    color: '#3B5BDB',
    accent: '#DBE4FF',
    icon: 'sparkles',
    origin: { latitude: 28.4194, longitude: -81.5812 },
    osmWayId: 297428432,
    entranceHint: { near: { latitude: 28.415953, longitude: -81.582252 } }, // monorail station
  },
  {
    id: 'epcot',
    name: 'EPCOT',
    shortName: 'EP',
    color: '#7048E8',
    accent: '#E5DBFF',
    icon: 'planet',
    origin: { latitude: 28.3753, longitude: -81.5494 },
    osmWayId: 805298160,
    entranceHint: { near: { latitude: 28.3769122, longitude: -81.5495638 } }, // monorail station, main gate
  },
  {
    id: 'hollywood-studios',
    name: 'Hollywood Studios',
    shortName: 'HS',
    color: '#E8590C',
    accent: '#FFE8CC',
    icon: 'film',
    origin: { latitude: 28.3568, longitude: -81.5596 },
    osmWayId: 806728401,
    entranceHint: { near: { latitude: 28.3590822, longitude: -81.5571197 } }, // Skyliner station
  },
  {
    id: 'animal-kingdom',
    name: 'Animal Kingdom',
    shortName: 'AK',
    color: '#2B8A3E',
    accent: '#D3F9D8',
    icon: 'leaf',
    origin: { latitude: 28.3576, longitude: -81.5903 },
    osmWayId: 297441457,
    entranceHint: { land: 'Oasis' }, // the entry garden just inside the gate
  },
];
