import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { setBaseUrl } from '@workspace/api-client-react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SessionProvider, useSession } from '@/lib/session';
import { useColors } from '@/hooks/useColors';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

// Expo bundles run outside the web proxy and need absolute URLs to reach
// the shared API server.
setBaseUrl(`https://${process.env.EXPO_PUBLIC_DOMAIN}`);

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function SessionGate({ children }: { children: React.ReactNode }) {
  const { ready, error, retry } = useSession();
  const colors = useColors();

  if (error) {
    return (
      <View style={[styles.gate, { backgroundColor: colors.background }]}>
        <Text style={[styles.gateTitle, { color: colors.foreground }]}>
          We couldn’t connect
        </Text>
        <Text style={[styles.gateText, { color: colors.mutedForeground }]}>{error}</Text>
        <Pressable
          onPress={retry}
          style={({ pressed }) => [
            styles.gateButton,
            { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
          ]}
          testID="button-retry-session"
        >
          <Text style={{ color: colors.primaryForeground, fontFamily: 'Inter_600SemiBold' }}>
            Try again
          </Text>
        </Pressable>
      </View>
    );
  }

  if (!ready) {
    return <View style={[styles.gate, { backgroundColor: colors.background }]} />;
  }

  return <>{children}</>;
}

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerBackTitle: 'Back' }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="explainer/[id]" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <SessionProvider>
            <GestureHandlerRootView>
              <KeyboardProvider>
                <SessionGate>
                  <RootLayoutNav />
                </SessionGate>
              </KeyboardProvider>
            </GestureHandlerRootView>
          </SessionProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  gate: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 32 },
  gateTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  gateText: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  gateButton: { borderRadius: 6, paddingHorizontal: 18, paddingVertical: 10, marginTop: 6 },
});
