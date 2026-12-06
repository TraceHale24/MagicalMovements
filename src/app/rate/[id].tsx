import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StarInput } from '@/components/Stars';
import { repository } from '@/data';
import { useDataVersion } from '@/lib/DataContext';
import { colors } from '@/lib/theme';

const WAITS = [0, 2, 5, 10, 15, 20];

export default function RateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bump } = useDataVersion();
  const [overall, setOverall] = useState(0);
  const [cleanliness, setCleanliness] = useState(0);
  const [wait, setWait] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = overall > 0 && cleanliness > 0 && wait !== null && !saving;

  const submit = async () => {
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    try {
      await repository.addRating({
        bathroomId: id,
        overall,
        cleanliness,
        waitMinutes: wait!,
        comment: comment.trim() || undefined,
        userName: name.trim() || undefined,
      });
      bump();
      // Opened from a link there may be no screen to go back to, so fall back to the restroom.
      if (router.canGoBack()) router.back();
      else router.replace({ pathname: '/bathroom/[id]', params: { id } });
    } catch (e: any) {
      setError(e?.message ?? 'Could not save your rating.');
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Overall</Text>
        <StarInput value={overall} onChange={setOverall} />

        <Text style={styles.label}>Cleanliness</Text>
        <StarInput value={cleanliness} onChange={setCleanliness} />

        <Text style={styles.label}>How long did you wait?</Text>
        <View style={styles.chips}>
          {WAITS.map((w) => (
            <Pressable key={w} onPress={() => setWait(w)} style={[styles.chip, wait === w && styles.chipOn]}>
              <Text style={[styles.chipText, wait === w && styles.chipTextOn]}>{w === 0 ? 'No wait' : w === 20 ? '20+ min' : `${w} min`}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Comments (optional)</Text>
        <TextInput
          style={[styles.input, { minHeight: 90 }]}
          multiline
          placeholder="Clean? Crowded? Hidden gem?"
          placeholderTextColor={colors.muted}
          value={comment}
          onChangeText={setComment}
          maxLength={500}
        />

        <Text style={styles.label}>Your name (optional)</Text>
        <TextInput style={styles.input} placeholder="Guest" placeholderTextColor={colors.muted} value={name} onChangeText={setName} maxLength={40} />

        {error && <Text style={styles.error}>{error}</Text>}

        <Pressable onPress={submit} disabled={!canSubmit} style={[styles.submit, !canSubmit && { opacity: 0.4 }]}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Submit rating</Text>}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 10, paddingBottom: 40, maxWidth: 600, width: '100%', alignSelf: 'center' },
  label: { fontSize: 14, fontWeight: '800', color: colors.text, marginTop: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.user, borderColor: colors.user },
  chipText: { fontWeight: '700', color: colors.muted, fontSize: 13 },
  chipTextOn: { color: '#fff' },
  input: { backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 12, fontSize: 15, color: colors.text, textAlignVertical: 'top' },
  error: { color: colors.bad },
  submit: { marginTop: 16, backgroundColor: colors.user, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  submitText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
