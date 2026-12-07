import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stars } from '@/components/Stars';
import { getPark } from '@/data/parks';
import { useAllParkStats } from '@/lib/DataContext';
import { ParkStats } from '@/lib/parkStats';
import { colors } from '@/lib/theme';

const MEDALS = ['#F5B301', '#A7AFBE', '#CD7F32'];

/** All four parks ranked by how guests rate their restrooms. */
export default function Overview() {
  const { stats, error } = useAllParkStats();

  if (error) return <Text style={styles.error}>{`Couldn't load ratings: ${error}`}</Text>;
  if (!stats) return <ActivityIndicator style={{ marginTop: 60 }} color="#7048E8" />;

  const totalRatings = stats.reduce((n, s) => n + s.ratings, 0);
  const totalRestrooms = stats.reduce((n, s) => n + s.restrooms, 0);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Which park has the best restrooms?</Text>
      <Text style={styles.sub}>
        {totalRatings
          ? `Ranked by the average of ${totalRatings} rating${totalRatings === 1 ? '' : 's'} across ${totalRestrooms} restrooms.`
          : 'No ratings yet. Rate a restroom to start the rankings.'}
      </Text>
      {stats.map((s, i) => (
        <ParkCard key={s.parkId} stats={s} rank={s.avgOverall == null ? null : i + 1} />
      ))}
    </ScrollView>
  );
}

function ParkCard({ stats: s, rank }: { stats: ParkStats; rank: number | null }) {
  const park = getPark(s.parkId)!;
  // Back to the park screen already open, or a fresh one if the overview was opened on its own.
  const openPark = () => router.dismissTo({ pathname: '/park/[parkId]', params: { parkId: park.id } });

  return (
    <Pressable
      onPress={openPark}
      accessibilityRole="button"
      accessibilityLabel={`${park.name}${s.avgOverall != null ? `, ${s.avgOverall.toFixed(1)} stars` : ', no ratings yet'}`}
      style={({ pressed }) => [styles.card, { borderColor: park.color, opacity: pressed ? 0.9 : 1 }]}
    >
      <View style={styles.top}>
        <View style={[styles.rank, { backgroundColor: rank && rank <= 3 ? MEDALS[rank - 1] : colors.border }]}>
          {rank === 1 ? <Ionicons name="trophy" size={16} color="#fff" /> : <Text style={styles.rankText}>{rank ?? '–'}</Text>}
        </View>
        <View style={[styles.icon, { backgroundColor: park.accent }]}>
          <Ionicons name={park.icon as keyof typeof Ionicons.glyphMap} size={18} color={park.color} />
        </View>
        <Text style={styles.name} numberOfLines={1}>{park.name}</Text>
        <Text style={[styles.score, { color: park.color }]}>{s.avgOverall != null ? s.avgOverall.toFixed(1) : '–'}</Text>
      </View>

      <View style={styles.starsRow}>
        <Stars value={s.avgOverall} size={16} />
        <Text style={styles.meta}>
          {s.ratings ? `${s.ratings} rating${s.ratings === 1 ? '' : 's'}` : 'No ratings yet'}
          {` · ${s.ratedRestrooms} of ${s.restrooms} restrooms rated`}
        </Text>
      </View>

      {s.avgCleanliness != null && (
        <View style={styles.barRow}>
          <Text style={styles.barLabel}>Cleanliness</Text>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${(s.avgCleanliness / 5) * 100}%`, backgroundColor: park.color }]} />
          </View>
          <Text style={styles.barValue}>{s.avgCleanliness.toFixed(1)}</Text>
        </View>
      )}

      {s.best && (
        <Pressable
          onPress={() => router.push({ pathname: '/bathroom/[id]', params: { id: s.best!.bathroom.id } })}
          style={[styles.best, { backgroundColor: park.accent }]}
          accessibilityRole="button"
        >
          <Ionicons name="ribbon" size={16} color={park.color} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.bestKicker, { color: park.color }]}>BEST RESTROOM</Text>
            <Text style={styles.bestName} numberOfLines={1}>{s.best.bathroom.name}</Text>
          </View>
          <Text style={styles.bestScore}>
            {s.best.summary.avgOverall!.toFixed(1)} <Ionicons name="star" size={12} color={colors.star} />
          </Text>
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  error: { color: colors.bad, padding: 20 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  sub: { fontSize: 14, color: colors.muted, marginBottom: 4 },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 16, gap: 10, borderWidth: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rank: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  rankText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  icon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1, fontSize: 18, fontWeight: '800', color: colors.text },
  score: { fontSize: 28, fontWeight: '800' },
  starsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  meta: { fontSize: 12, color: colors.muted },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { fontSize: 12, color: colors.muted, width: 74 },
  barTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  barValue: { fontSize: 12, fontWeight: '700', color: colors.text, width: 24, textAlign: 'right' },
  best: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, padding: 10 },
  bestKicker: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  bestName: { fontSize: 14, fontWeight: '700', color: colors.text },
  bestScore: { fontSize: 14, fontWeight: '800', color: colors.text },
});
