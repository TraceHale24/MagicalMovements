import { Linking, Platform } from 'react-native';
import { LatLng } from '@/types';

/** Opens walking directions in Apple Maps (iOS) or Google Maps (Android/web). */
export function openWalkingDirections(dest: LatLng, label: string) {
  const ll = `${dest.latitude},${dest.longitude}`;
  const url =
    Platform.OS === 'ios'
      ? `http://maps.apple.com/?daddr=${ll}&dirflg=w&q=${encodeURIComponent(label)}`
      : `https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=walking`;
  return Linking.openURL(url);
}
