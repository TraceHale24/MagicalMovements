import { StyleSheet, Text, View } from 'react-native';
import { colors, featureLabels } from '@/lib/theme';
import { BathroomFeature } from '@/types';

export function FeatureChips({ features }: { features: BathroomFeature[] }) {
  if (!features.length) return null;
  return (
    <View style={styles.row}>
      {features.map((f) => (
        <View key={f} style={styles.chip}>
          <Text style={styles.text}>{featureLabels[f]}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: colors.bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: colors.border },
  text: { fontSize: 11, color: colors.muted, fontWeight: '600' },
});
