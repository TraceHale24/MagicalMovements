import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { repository } from '@/data';
import { MOCK_BATHROOMS } from '@/data/mockBathrooms';
import { PARKS } from '@/data/parks';
import { resolveStartPark } from '@/lib/startPark';
import { colors } from '@/lib/theme';

/**
 * Launch screen. Jumps straight to the park you're in (by GPS) or the last park you
 * used; the park picker only shows when neither is known, e.g. on first launch.
 */
export default function Home() {
  const [resolving, setResolving] = useState(true);

  useEffect(() => {
    let cancelled = false;
    resolveStartPark().then((id) => {
      if (cancelled) return;
      if (id) router.replace({ pathname: '/park/[parkId]', params: { parkId: id } });
      else setResolving(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (resolving) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#7048E8" />
        <Text style={styles.loadingText}>Finding your park…</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.kicker}>{"CAT'S MAGICAL MOVEMENTS"}</Text>
        <Text style={styles.title}>Find the fastest restroom in the park.</Text>
        <Text style={styles.sub}>Pick your park to see every restroom, how people rate them, and the quickest way there.</Text>

        <View style={styles.grid}>
          {PARKS.map((p) => {
            const count = MOCK_BATHROOMS.filter((b) => b.parkId === p.id).length;
            return (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  onPress={() => router.replace({ pathname: '/park/[parkId]', params: { parkId: p.id } })}
                  style={({ pressed }) => [styles.card, { backgroundColor: p.color, opacity: pressed ? 0.85 : 1 }]}
                >
                  <View style={styles.iconBubble}>
                    <Ionicons name={p.icon as keyof typeof Ionicons.glyphMap} size={22} color={p.color} />
                  </View>
                  <Text style={styles.cardTitle}>{p.name}</Text>
                  <Text style={styles.cardSub}>{repository.kind === 'mock' ? `${count} restrooms` : 'Restrooms'}</Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" style={styles.arrow} />
                </Pressable>
            );
          })}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/overview')}
          style={({ pressed }) => [styles.overview, { opacity: pressed ? 0.85 : 1 }]}
        >
          <Ionicons name="trophy" size={20} color="#F5B301" />
          <View style={{ flex: 1 }}>
            <Text style={styles.overviewTitle}>Park Overview</Text>
            <Text style={styles.overviewSub}>See which park has the best-rated restrooms</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/cats-favorites')}
          style={({ pressed }) => [styles.overview, { opacity: pressed ? 0.85 : 1 }]}
        >
          <Ionicons name="heart" size={20} color="#D6336C" />
          <View style={{ flex: 1 }}>
            <Text style={styles.overviewTitle}>{"Cat's Favorites"}</Text>
            <Text style={styles.overviewSub}>{"Cat's top restroom in every park, with reviews"}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>

        {repository.kind === 'mock' && (
          <View style={styles.note}>
            <Ionicons name="information-circle-outline" size={16} color={colors.muted} />
            <Text style={styles.noteText}>Using sample ratings. Connect the Supabase database to save real ones.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: colors.bg },
  loadingText: { color: colors.muted, fontSize: 14 },
  content: { padding: 20, paddingBottom: 40, maxWidth: 720, width: '100%', alignSelf: 'center' },
  kicker: { fontSize: 12, fontWeight: '800', letterSpacing: 1.5, color: '#7048E8', marginTop: 8 },
  title: { fontSize: 30, fontWeight: '800', color: colors.text, marginTop: 6, lineHeight: 36 },
  sub: { fontSize: 15, color: colors.muted, marginTop: 8, lineHeight: 21 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 24 },
  overview: {
    flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, padding: 16, borderRadius: 16,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
  },
  overviewTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  overviewSub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  card: { flexGrow: 1, flexBasis: '45%', minHeight: 150, borderRadius: 20, padding: 16, justifyContent: 'flex-end' },
  iconBubble: { position: 'absolute', top: 16, left: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  cardTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  cardSub: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 2 },
  arrow: { position: 'absolute', top: 18, right: 16 },
  note: { flexDirection: 'row', gap: 8, marginTop: 24, padding: 12, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  noteText: { flex: 1, fontSize: 12, color: colors.muted, lineHeight: 17 },
});
