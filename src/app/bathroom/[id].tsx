import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FeatureChips } from '@/components/FeatureChips';
import { Stars } from '@/components/Stars';
import { repository } from '@/data';
import { summarize } from '@/data/repository';
import { getPark } from '@/data/parks';
import { useDataVersion } from '@/lib/DataContext';
import { toLatLng } from '@/lib/geo';
import { openWalkingDirections } from '@/lib/openDirections';
import { colors, fmtMin } from '@/lib/theme';
import { Bathroom, Rating } from '@/types';

export default function BathroomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { version } = useDataVersion();
  const [bathroom, setBathroom] = useState<Bathroom | null | undefined>(undefined);
  const [ratings, setRatings] = useState<Rating[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([repository.getBathroom(id), repository.listRatings(id)]).then(([b, r]) => {
      if (cancelled) return;
      setBathroom(b);
      setRatings(r);
    });
    return () => { cancelled = true; };
  }, [id, version]);

  if (bathroom === undefined) return <ActivityIndicator style={{ marginTop: 60 }} />;
  if (!bathroom) return <Text style={{ padding: 20 }}>Restroom not found.</Text>;

  const park = getPark(bathroom.parkId)!;
  const s = summarize(bathroom.id, ratings);

  return (
    <>
      <Stack.Screen options={{ title: park.name }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={[styles.land, { color: park.color }]}>{bathroom.land.toUpperCase()}</Text>
          <Text style={styles.name}>{bathroom.name}</Text>
          <Text style={styles.desc}>{bathroom.description}</Text>
          <FeatureChips features={bathroom.features} />
        </View>

        <View style={styles.stats}>
          <Stat label="Overall" value={s.avgOverall?.toFixed(1) ?? '–'} stars={s.avgOverall} />
          <Stat label="Cleanliness" value={s.avgCleanliness?.toFixed(1) ?? '–'} stars={s.avgCleanliness} />
          <Stat label="Avg wait" value={s.avgWaitMinutes != null ? fmtMin(s.avgWaitMinutes) : '–'} />
        </View>

        <View style={styles.actions}>
          <Pressable
            style={[styles.btn, { backgroundColor: park.color }]}
            onPress={() => router.push({ pathname: '/rate/[id]', params: { id: bathroom.id } })}
          >
            <Ionicons name="star" size={16} color="#fff" />
            <Text style={styles.btnText}>Rate it</Text>
          </Pressable>
          <Pressable
            style={[styles.btn, styles.btnAlt]}
            onPress={() => router.dismissTo({ pathname: '/park/[parkId]', params: { parkId: park.id, focus: bathroom.id } })}
          >
            <Ionicons name="navigate" size={16} color={colors.user} />
            <Text style={[styles.btnText, { color: colors.user }]}>Route here</Text>
          </Pressable>
        </View>
        <Pressable onPress={() => openWalkingDirections(toLatLng(park, bathroom), bathroom.name)} style={styles.mapsLink}>
          <Ionicons name="map-outline" size={14} color={colors.muted} />
          <Text style={styles.mapsText}>Open walking directions in Maps</Text>
        </Pressable>

        <Text style={styles.section}>Reviews ({ratings.length})</Text>
        {ratings.length === 0 && <Text style={styles.empty}>No reviews yet. Be the first!</Text>}
        {ratings.map((r) => (
          <View key={r.id} style={styles.review}>
            <View style={styles.reviewTop}>
              <Stars value={r.overall} />
              <Text style={styles.reviewMeta}>
                {r.userName ?? 'Guest'} · {new Date(r.createdAt).toLocaleDateString()}
              </Text>
            </View>
            <Text style={styles.reviewSub}>Clean {r.cleanliness}/5 · Waited {fmtMin(r.waitMinutes)}</Text>
            {r.comment ? <Text style={styles.reviewText}>{r.comment}</Text> : null}
          </View>
        ))}
      </ScrollView>
    </>
  );
}

function Stat({ label, value, stars }: { label: string; value: string; stars?: number | null }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      {stars !== undefined && <Stars value={stars} size={11} />}
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 16, gap: 8 },
  land: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  name: { fontSize: 22, fontWeight: '800', color: colors.text },
  desc: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 16, padding: 12, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 20, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 11, color: colors.muted, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 14 },
  btnAlt: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.user },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  mapsLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  mapsText: { fontSize: 13, color: colors.muted, textDecorationLine: 'underline' },
  section: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 8 },
  empty: { color: colors.muted },
  review: { backgroundColor: colors.card, borderRadius: 14, padding: 14, gap: 4 },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reviewMeta: { fontSize: 12, color: colors.muted },
  reviewSub: { fontSize: 12, color: colors.muted },
  reviewText: { fontSize: 14, color: colors.text, lineHeight: 20, marginTop: 2 },
});
