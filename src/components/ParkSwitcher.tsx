import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { PARKS } from '@/data/parks';
import { colors } from '@/lib/theme';
import { ParkId } from '@/types';

const LABELS: Record<ParkId, string> = {
  'magic-kingdom': 'Magic Kingdom',
  epcot: 'EPCOT',
  'hollywood-studios': 'Hollywood Studios',
  'animal-kingdom': 'Animal Kingdom',
};

/** Pills for jumping between parks without going back to a park list. */
export function ParkSwitcher({ current }: { current: ParkId }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {PARKS.map((p) => {
        const on = p.id === current;
        return (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            // Update this screen in place rather than opening a new one.
            onPress={() => !on && router.setParams({ parkId: p.id, focus: undefined })}
            style={[styles.pill, on ? { backgroundColor: p.color, borderColor: p.color } : null]}
          >
            <Ionicons name={p.icon as keyof typeof Ionicons.glyphMap} size={14} color={on ? '#fff' : p.color} />
            <Text style={[styles.text, { color: on ? '#fff' : colors.text }]}>{LABELS[p.id]}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 2 },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card,
  },
  text: { fontSize: 13, fontWeight: '700' },
});
