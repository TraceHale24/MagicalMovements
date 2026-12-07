import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DataProvider } from '@/lib/DataContext';
import { colors } from '@/lib/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <DataProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: colors.text,
            headerStyle: { backgroundColor: colors.bg },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.bg },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="park/[parkId]" options={{ title: '' }} />
          <Stack.Screen name="bathroom/[id]" options={{ title: 'Restroom' }} />
          <Stack.Screen name="overview" options={{ title: 'Park Overview' }} />
          <Stack.Screen name="cats-favorites" options={{ title: "Cat's Favorites" }} />
          <Stack.Screen name="rate/[id]" options={{ presentation: 'modal', title: 'Rate Restroom' }} />
        </Stack>
      </DataProvider>
    </SafeAreaProvider>
  );
}
