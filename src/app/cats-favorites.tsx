import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stars } from '@/components/Stars';
import { getPark } from '@/data/parks';
import { CatPick, pickCatsFavorites, todaySeed } from '@/lib/catsFavorites';
import { useAllParks } from '@/lib/DataContext';
import { colors } from '@/lib/theme';

const CAT_PINK = '#D6336C';

/** Cat's favorite restroom in every park, each with a short review. Random for now. */
export default function CatsFavorites() {
  const { parks, error } = useAllParks();
  // Same picks all day; "Pick new favorites" moves on to another set.
  const [shuffle, setShuffle] = useState(0);
  const picks = useMemo(() => (parks ? pickCatsFavorites(parks, todaySeed() + shuffle * 7919) : null), [parks, shuffle]);

  if (error) return <Text style={styles.error}>{`Couldn't load restrooms: ${error}`}</Text>;
  if (!picks || !parks) return <ActivityIndicator style={{ marginTop: 60 }} color={CAT_PINK} />;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons name="heart" size={26} color="#fff" />
        </View>
        <Text style={styles.title}>{"Cat's Favorites"}</Text>
        <Text style={styles.sub}>{"One hand-picked restroom in every park, personally approved by Cat."}</Text>
      </View>

      {picks.map((pick) => (
        <PickCard key={pick.parkId} pick={pick} crowd={parks.find((p) => p.parkId === pick.parkId)?.summaries[pick.bathroom.id]?.avgOverall ?? null} />
      ))}

      <Pressable
        onPress={() => setShuffle((n) => n + 1)}
        style={({ pressed }) => [styles.shuffle, { opacity: pressed ? 0.8 : 1 }]}
        accessibilityRole="button"
      >
        <Ionicons name="shuffle" size={18} color={CAT_PINK} />
        <Text style={styles.shuffleText}>Pick new favorites</Text>
      </Pressable>
    </ScrollView>
  );
}

function PickCard({ pick, crowd }: { pick: CatPick; crowd: number | null }) {
  const park = getPark(pick.parkId)!;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/bathroom/[id]', params: { id: pick.bathroom.id } })}
      style={({ pressed }) => [styles.card, { opacity: pressed ? 0.9 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel={`${park.name}: ${pick.bathroom.name}. Cat says: ${pick.review.text}`}
    >
      <View style={[styles.parkBar, { backgroundColor: park.color }]}>
        <Ionicons name={park.icon as keyof typeof Ionicons.glyphMap} size={14} color="#fff" />
        <Text style={styles.parkName}>{park.name}</Text>
      </View>
      <View style={styles.body}>
        <Text style={styles.name}>{pick.bathroom.name}</Text>
        <Text style={styles.land}>{pick.bathroom.land}</Text>

        <View style={styles.quote}>
          <Text style={styles.quoteText}>{`“${pick.review.text}”`}</Text>
          <View style={styles.byline}>
            <Stars value={pick.review.stars} size={14} />
            <Text style={styles.bylineText}>— Cat</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.crowd}>{crowd != null ? `Everyone else: ${crowd.toFixed(1)} ★` : 'No one else has rated it yet'}</Text>
          <Text style={[styles.link, { color: park.color }]}>See it ›</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 14, maxWidth: 720, width: '100%', alignSelf: 'center' },
  error: { color: colors.bad, padding: 20 },
  hero: { alignItems: 'center', gap: 6, paddingVertical: 8 },
  heroIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: CAT_PINK, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  sub: { fontSize: 14, color: colors.muted, textAlign: 'center' },
  card: { backgroundColor: colors.card, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  parkBar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8 },
  parkName: { color: '#fff', fontWeight: '800', fontSize: 13, letterSpacing: 0.3 },
  body: { padding: 14, gap: 4 },
  name: { fontSize: 17, fontWeight: '800', color: colors.text },
  land: { fontSize: 13, color: colors.muted },
  quote: { marginTop: 8, backgroundColor: '#FFF0F6', borderRadius: 12, padding: 12, gap: 8, borderLeftWidth: 4, borderLeftColor: CAT_PINK },
  quoteText: { fontSize: 15, fontStyle: 'italic', color: colors.text, lineHeight: 21 },
  byline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bylineText: { fontSize: 13, fontWeight: '700', color: CAT_PINK },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  crowd: { fontSize: 12, color: colors.muted },
  link: { fontSize: 13, fontWeight: '700' },
  shuffle: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14,
    borderRadius: 14, borderWidth: 1.5, borderColor: CAT_PINK, backgroundColor: colors.card,
  },
  shuffleText: { fontSize: 15, fontWeight: '700', color: CAT_PINK },
});
