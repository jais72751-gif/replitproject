import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useCallback, useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import MedicineReminderAlert from "@/components/MedicineReminderAlert";
import { AppProvider, Medicine, useApp } from "@/context/AppContext";
import { useMedicineReminder } from "@/hooks/useMedicineReminder";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

/** Lives inside AppProvider so it can read medicines from context */
function ReminderSystem() {
  const { medicines, markMedicineTaken, language } = useApp();
  const [activeMedicine, setActiveMedicine] = useState<Medicine | null>(null);

  const handleReminder = useCallback((medicine: Medicine) => {
    setActiveMedicine(medicine);
  }, []);

  useMedicineReminder({ medicines, onReminder: handleReminder });

  return (
    <MedicineReminderAlert
      medicine={activeMedicine}
      langCode={language.code}
      onTaken={(id) => {
        markMedicineTaken(id);
        setActiveMedicine(null);
      }}
      onDismiss={() => setActiveMedicine(null)}
    />
  );
}

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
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
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <AppProvider>
                <ReminderSystem />
                <RootLayoutNav />
              </AppProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
