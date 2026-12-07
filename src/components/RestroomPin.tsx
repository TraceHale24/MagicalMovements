import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { colors } from '@/lib/theme';

export const PIN_SIZE = 26;
export const PIN_SIZE_SELECTED = 34;

/** A restroom on the map: a toilet in a circle of the park's color, blue and bigger when selected. */
export function RestroomPin({ color, selected }: { color: string; selected?: boolean }) {
  const size = selected ? PIN_SIZE_SELECTED : PIN_SIZE;
  return (
    <View
      style={[
        styles.pin,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: selected ? colors.user : color },
      ]}
    >
      <MaterialCommunityIcons name="toilet" size={selected ? 19 : 14} color="#fff" />
    </View>
  );
}

const styles = StyleSheet.create({
  pin: {
    alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: '#fff',
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 2,
  },
});
