import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '@/lib/theme';

export function Stars({ value, size = 14 }: { value: number | null; size?: number }) {
  const v = value ?? 0;
  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons
          key={i}
          size={size}
          color={value == null ? colors.border : colors.star}
          name={v >= i - 0.25 ? 'star' : v >= i - 0.75 ? 'star-half' : 'star-outline'}
        />
      ))}
    </View>
  );
}

export function StarInput({ value, onChange, size = 34 }: { value: number; onChange: (v: number) => void; size?: number }) {
  return (
    <View style={[styles.row, { gap: 6 }]}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Pressable key={i} onPress={() => onChange(i)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${i} star${i > 1 ? 's' : ''}`}>
          <Ionicons size={size} color={i <= value ? colors.star : colors.border} name={i <= value ? 'star' : 'star-outline'} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 1 } });
