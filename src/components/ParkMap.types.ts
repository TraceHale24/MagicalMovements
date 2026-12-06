import { Bathroom, Park, Point } from '@/types';

export interface ParkMapProps {
  park: Park;
  bathrooms: Bathroom[];
  user: Point;
  route?: Point[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onSetLocation?: (p: Point) => void;
  height?: number;
}
