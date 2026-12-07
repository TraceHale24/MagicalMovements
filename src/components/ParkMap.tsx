import { Ionicons } from '@expo/vector-icons';
import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import MapView, { MapPressEvent, Marker, Polyline, Region } from 'react-native-maps';
import { parkBounds, toLatLng, toLocal } from '@/lib/geo';
import { colors } from '@/lib/theme';
import { ParkMapProps } from './ParkMap.types';
import { RestroomPin } from './RestroomPin';

const PAD_M = 60; // meters of breathing room around the park's walkways

/**
 * iOS / Android version: a real map (Apple Maps on iOS, Google Maps on Android) with
 * restroom pins, your position and the route drawn on top. Tap the map to drop your
 * location; tap a pin to route to it.
 */
export function ParkMap({ park, bathrooms, user, route, selectedId, onSelect, onSetLocation, height = 340 }: ParkMapProps) {
  const [satellite, setSatellite] = useState(false);

  const initialRegion = useMemo<Region>(() => {
    const b = parkBounds(park);
    const sw = toLatLng(park, { x: b.minX - PAD_M, y: b.minY - PAD_M });
    const ne = toLatLng(park, { x: b.maxX + PAD_M, y: b.maxY + PAD_M });
    return {
      latitude: (sw.latitude + ne.latitude) / 2,
      longitude: (sw.longitude + ne.longitude) / 2,
      latitudeDelta: ne.latitude - sw.latitude,
      longitudeDelta: ne.longitude - sw.longitude,
    };
  }, [park]);

  // Switching parks keeps this map on screen and glides the camera to the new park.
  const mapRef = useRef<ComponentRef<typeof MapView>>(null);
  const shownParkId = useRef(park.id);
  useEffect(() => {
    if (shownParkId.current === park.id) return;
    shownParkId.current = park.id;
    mapRef.current?.animateToRegion(initialRegion, 700);
  }, [park.id, initialRegion]);

  const handleMapPress = (e: MapPressEvent) => {
    // Pressing a marker also reports a map press on some platforms; let the marker handle it.
    if (e.nativeEvent.action === 'marker-press') return;
    onSetLocation?.(toLocal(park, e.nativeEvent.coordinate));
  };

  return (
    <View style={[styles.wrap, { height }]}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={initialRegion}
        mapType={satellite ? 'hybrid' : 'standard'}
        onPress={handleMapPress}
        showsCompass={false}
        toolbarEnabled={false}
        pitchEnabled={false}
        rotateEnabled={false}
      >
        {route && route.length > 1 && (
          <Polyline
            coordinates={route.map((p) => toLatLng(park, p))}
            strokeColor={colors.user}
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
          />
        )}

        {bathrooms.map((b) => {
          const sel = b.id === selectedId;
          return (
            <Marker
              // Re-key on selection so the custom view re-renders with tracking off.
              key={`${b.id}-${sel ? 1 : 0}`}
              coordinate={toLatLng(park, b)}
              onPress={() => onSelect?.(b.id)}
              tracksViewChanges={false}
              anchor={{ x: 0.5, y: 0.5 }}
              zIndex={sel ? 2 : 1}
              accessibilityLabel={b.name}
            >
              <RestroomPin color={park.color} selected={sel} />
            </Marker>
          );
        })}

        <Marker coordinate={toLatLng(park, user)} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} zIndex={3} accessibilityLabel="You are here">
          <View style={styles.userHalo}>
            <View style={styles.userDot} />
          </View>
        </Marker>
      </MapView>

      <Pressable
        onPress={() => setSatellite((s) => !s)}
        style={styles.toggle}
        accessibilityRole="button"
        accessibilityLabel={satellite ? 'Show standard map' : 'Show satellite map'}
      >
        <Ionicons name={satellite ? 'map-outline' : 'earth'} size={18} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 18, overflow: 'hidden', backgroundColor: colors.border },
  userHalo: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(28,126,214,0.2)', alignItems: 'center', justifyContent: 'center' },
  userDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.user, borderWidth: 3, borderColor: '#fff' },
  toggle: {
    position: 'absolute', top: 10, right: 10, width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3,
  },
});
