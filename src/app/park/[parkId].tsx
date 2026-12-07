import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FeatureChips } from '@/components/FeatureChips';
import { ParkSwitcher } from '@/components/ParkSwitcher';
import { ParkMap } from '@/components/ParkMap';
import { Stars } from '@/components/Stars';
import { getPark } from '@/data/parks';
import { useParkData } from '@/lib/DataContext';
import { saveLastPark } from '@/lib/startPark';
import { rankBathrooms, Route } from '@/lib/routing';
import { colors, fmtDist, fmtMin } from '@/lib/theme';
import { useUserLocation } from '@/lib/useUserLocation';
import { BathroomFeature, Park } from '@/types';

type SortMode = 'fastest' | 'closest' | 'rated';
const SORTS: { key: SortMode; label: string }[] = [
  { key: 'fastest', label: 'Fastest' },
  { key: 'closest', label: 'Closest' },
  { key: 'rated', label: 'Top Rated' },
];
const FILTERS: { key: BathroomFeature; label: string }[] = [
  { key: 'companion', label: 'Companion' },
  { key: 'baby-care', label: 'Baby Care' },
  { key: 'air-conditioned', label: 'A/C' },
];

export default function ParkScreen() {
  const { parkId, focus } = useLocalSearchParams<{ parkId: string; focus?: string }>();
  const park = getPark(parkId);
  if (!park) return <Text style={{ padding: 20 }}>Park not found.</Text>;
  // Not keyed by park: switching parks updates this screen in place so the map can glide over.
  return <ParkView park={park} focus={focus} />;
}

function ParkView({ park, focus }: { park: Park; focus?: string }) {
  const { bathrooms, summaries, loading, error } = useParkData(park.id);
  const loc = useUserLocation(park);
  const [sort, setSort] = useState<SortMode>('fastest');
  const [filters, setFilters] = useState<BathroomFeature[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(focus ?? null);

  // A new park starts with nothing selected (the fastest restroom is shown).
  const [prevParkId, setPrevParkId] = useState(park.id);
  if (park.id !== prevParkId) {
    setPrevParkId(park.id);
    setSelectedId(null);
  }

  useEffect(() => {
    saveLastPark(park.id);
  }, [park.id]);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // "Route here" from a detail screen arrives as a new `focus` param: select it and scroll up to the map.
  const [prevFocus, setPrevFocus] = useState(focus);
  if (focus !== prevFocus) {
    setPrevFocus(focus);
    if (focus) setSelectedId(focus);
  }
  useEffect(() => {
    if (focus) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [focus]);

  const routes = useMemo(() => rankBathrooms(park, loc.point, bathrooms, summaries), [park, loc.point, bathrooms, summaries]);
  const fastest = routes[0];

  const list = useMemo(() => {
    const filtered = routes.filter((r) => filters.every((f) => r.bathroom.features.includes(f)));
    if (sort === 'closest') return [...filtered].sort((a, b) => a.distanceM - b.distanceM);
    if (sort === 'rated') return [...filtered].sort((a, b) => (summaries[b.bathroom.id]?.avgOverall ?? 0) - (summaries[a.bathroom.id]?.avgOverall ?? 0));
    return filtered;
  }, [routes, filters, sort, summaries]);

  const selected: Route | undefined = routes.find((r) => r.bathroom.id === selectedId) ?? fastest;

  const toggleFilter = (f: BathroomFeature) =>
    setFilters((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));

  return (
    <>
      <Stack.Screen
        options={{
          title: park.name,
          headerTitleStyle: { color: park.color, fontWeight: '800' },
          headerRight: () => (
            <View style={styles.headerIcons}>
              <Pressable onPress={() => router.push('/cats-favorites')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Cat's Favorites">
                <Ionicons name="heart-outline" size={22} color="#D6336C" />
              </Pressable>
              <Pressable onPress={() => router.push('/overview')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Park overview: compare parks">
                <Ionicons name="trophy-outline" size={22} color={park.color} />
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
        <ParkSwitcher current={park.id} />
        {/* The map stays mounted while a park's restrooms load, so switching parks is one smooth move. */}
        <ParkMap
          park={park}
          bathrooms={bathrooms}
          user={loc.point}
          route={selected?.path}
          selectedId={selected?.bathroom.id}
          onSelect={setSelectedId}
          onSetLocation={loc.setManual}
        />

        <Text style={styles.credit} onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')} accessibilityRole="link">
          Paths and restrooms © OpenStreetMap contributors
        </Text>

        <View style={styles.locRow}>
          <Ionicons name={loc.source === 'gps' ? 'navigate' : loc.source === 'manual' ? 'pin' : 'walk-outline'} size={14} color={colors.user} />
          <Text style={styles.locText}>
            {loc.source === 'gps' && 'Using your live location'}
            {loc.source === 'manual' && 'Using the spot you tapped'}
            {loc.source === 'simulated' && (loc.permission === 'denied' ? 'Location off: starting from the entrance' : "You're not in the park: starting from the entrance")}
            {' · Tap the map to move'}
          </Text>
          {loc.source === 'manual' && (
            <Pressable onPress={loc.clearManual} hitSlop={8}>
              <Text style={styles.reset}>Reset</Text>
            </Pressable>
          )}
        </View>

        {loading && !bathrooms.length ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={park.color} />
        ) : error ? (
          <Text style={styles.error}>{`Couldn't load restrooms: ${error}`}</Text>
        ) : (
          <>
            {selected && (
              <Pressable
                style={[styles.hero, { borderColor: park.color }]}
                onPress={() => router.push({ pathname: '/bathroom/[id]', params: { id: selected.bathroom.id } })}
              >
                <View style={styles.heroTop}>
                  <View style={[styles.badge, { backgroundColor: selected === fastest ? park.color : colors.user }]}>
                    <Ionicons name={selected === fastest ? 'flash' : 'navigate'} size={12} color="#fff" />
                    <Text style={styles.badgeText}>{selected === fastest ? 'FASTEST' : 'SELECTED'}</Text>
                  </View>
                  <Text style={[styles.heroTime, { color: park.color }]}>{fmtMin(selected.totalMin)}</Text>
                </View>
                <Text style={styles.heroName}>{selected.bathroom.name}</Text>
                <Text style={styles.heroMeta}>
                  {fmtMin(selected.walkMin)} walk ({fmtDist(selected.distanceM)}) + {selected.waitMin < 1 ? 'no wait' : `~${fmtMin(selected.waitMin)} wait`}
                </Text>
                <Text style={styles.heroLink}>View details & ratings ›</Text>
              </Pressable>
            )}

            <View style={styles.segment}>
              {SORTS.map((s) => (
                <Pressable key={s.key} onPress={() => setSort(s.key)} style={[styles.segBtn, sort === s.key && { backgroundColor: park.color }]}>
                  <Text style={[styles.segText, sort === s.key && { color: '#fff' }]}>{s.label}</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.filters}>
              {FILTERS.map((f) => {
                const on = filters.includes(f.key);
                return (
                  <Pressable key={f.key} onPress={() => toggleFilter(f.key)} style={[styles.filter, on && { backgroundColor: park.accent, borderColor: park.color }]}>
                    <Text style={[styles.filterText, on && { color: park.color }]}>{f.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {list.map((r) => {
              const s = summaries[r.bathroom.id];
              const isSel = r.bathroom.id === selected?.bathroom.id;
              return (
                <Pressable key={r.bathroom.id} onPress={() => setSelectedId(r.bathroom.id)} style={[styles.row, isSel && { borderColor: colors.user }]}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.rowName}>{r.bathroom.name}</Text>
                    <Text style={styles.rowLand}>{r.bathroom.land}</Text>
                    <View style={styles.rowRating}>
                      <Stars value={s?.avgOverall ?? null} />
                      <Text style={styles.rowCount}>{s?.count ? `${s.avgOverall!.toFixed(1)} (${s.count})` : 'No ratings yet'}</Text>
                    </View>
                    <FeatureChips features={r.bathroom.features} />
                  </View>
                  <View style={styles.rowRight}>
                    <Text style={styles.rowTime}>{fmtMin(r.totalMin)}</Text>
                    <Text style={styles.rowDist}>{fmtDist(r.distanceM)}</Text>
                    <Pressable hitSlop={10} onPress={() => router.push({ pathname: '/bathroom/[id]', params: { id: r.bathroom.id } })}>
                      <Ionicons name="chevron-forward-circle" size={26} color={park.color} />
                    </Pressable>
                  </View>
                </Pressable>
              );
            })}
            {!list.length && <Text style={styles.empty}>No restrooms match those filters.</Text>}
          </>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  error: { color: colors.bad, padding: 20 },
  headerIcons: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  credit: { fontSize: 10, color: colors.muted, textAlign: 'right', marginTop: -8, textDecorationLine: 'underline' },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -4 },
  locText: { flex: 1, fontSize: 12, color: colors.muted },
  reset: { fontSize: 12, fontWeight: '700', color: colors.user },
  hero: { backgroundColor: colors.card, borderRadius: 18, padding: 16, borderWidth: 2, gap: 4 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  heroTime: { fontSize: 26, fontWeight: '800' },
  heroName: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 4 },
  heroMeta: { fontSize: 13, color: colors.muted },
  heroLink: { fontSize: 13, fontWeight: '700', color: colors.user, marginTop: 4 },
  segment: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: colors.border },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  segText: { fontWeight: '700', color: colors.muted, fontSize: 13 },
  filters: { flexDirection: 'row', gap: 8 },
  filter: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  filterText: { fontSize: 12, fontWeight: '700', color: colors.muted },
  row: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 16, padding: 14, gap: 12, borderWidth: 2, borderColor: 'transparent' },
  rowName: { fontSize: 15, fontWeight: '700', color: colors.text },
  rowLand: { fontSize: 12, color: colors.muted },
  rowRating: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowCount: { fontSize: 12, color: colors.muted },
  rowRight: { alignItems: 'flex-end', justifyContent: 'space-between' },
  rowTime: { fontSize: 17, fontWeight: '800', color: colors.text },
  rowDist: { fontSize: 12, color: colors.muted },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 20 },
});
