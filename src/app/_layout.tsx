/**
 * Root Layout — AlertIQ CIRO App
 * Stack navigator with auth protection
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import {
    DarkTheme,
    DefaultTheme,
    ThemeProvider,
} from "@react-navigation/native";
import { Redirect, Stack, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { StatusBar, useColorScheme } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useAuthStore } from "@/store/authStore";

const ONBOARDING_KEY = "alertiq_seen_onboarding";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme !== "light";
  const segments = useSegments();
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(
    null,
  );
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        await useAuthStore.getState().initializeSoftRole();
        const seen = await AsyncStorage.getItem(ONBOARDING_KEY);
        setHasSeenOnboarding(seen === "1");
      } catch {
        setHasSeenOnboarding(false);
      } finally {
        setIsReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (isReady) {
      SplashScreen.hideAsync();
    }
  }, [isReady]);

  const isOnboardingRoute = segments[0] === "onboarding";

  if (!isReady || hasSeenOnboarding === null) {
    return null;
  }

  if (!hasSeenOnboarding && !isOnboardingRoute) {
    return <Redirect href="/onboarding" />;
  }

  const customDarkTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: "#0A0E1A",
      card: "#111827",
      text: "#F9FAFB",
      border: "#374151",
      primary: "#3B82F6",
    },
  };

  const customLightTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: "#F3F4F6",
      card: "#FFFFFF",
      text: "#111827",
      border: "#E5E7EB",
      primary: "#2563EB",
    },
  };

  return (
    <SafeAreaProvider>
      <ThemeProvider value={isDark ? customDarkTheme : customLightTheme}>
        <StatusBar
          barStyle={isDark ? "light-content" : "dark-content"}
          backgroundColor={isDark ? "#0A0E1A" : "#F3F4F6"}
        />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: "slide_from_right",
            contentStyle: {
              backgroundColor: isDark ? "#0A0E1A" : "#F3F4F6",
            },
          }}
        >
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="crisis/[id]"
            options={{
              headerShown: true,
              title: "Crisis Detail",
              headerStyle: { backgroundColor: isDark ? "#111827" : "#FFFFFF" },
              headerTintColor: isDark ? "#F9FAFB" : "#111827",
              animation: "slide_from_bottom",
            }}
          />
          <Stack.Screen
            name="crisis/simulation"
            options={{
              headerShown: true,
              title: "Simulation",
              headerStyle: { backgroundColor: isDark ? "#111827" : "#FFFFFF" },
              headerTintColor: isDark ? "#F9FAFB" : "#111827",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="crisis/action-plan"
            options={{
              headerShown: true,
              title: "Action Plan",
              headerStyle: { backgroundColor: isDark ? "#111827" : "#FFFFFF" },
              headerTintColor: isDark ? "#F9FAFB" : "#111827",
            }}
          />
          <Stack.Screen
            name="crisis/outcome"
            options={{
              headerShown: true,
              title: "Outcome Report",
              headerStyle: { backgroundColor: isDark ? "#111827" : "#FFFFFF" },
              headerTintColor: isDark ? "#F9FAFB" : "#111827",
            }}
          />
          <Stack.Screen
            name="agent/trace"
            options={{
              headerShown: true,
              title: "Agent Trace",
              headerStyle: { backgroundColor: isDark ? "#111827" : "#FFFFFF" },
              headerTintColor: isDark ? "#F9FAFB" : "#111827",
            }}
          />
          <Stack.Screen
            name="agent/workflow"
            options={{
              headerShown: true,
              title: "Workflow Pipeline",
              headerStyle: { backgroundColor: isDark ? "#111827" : "#FFFFFF" },
              headerTintColor: isDark ? "#F9FAFB" : "#111827",
            }}
          />
        </Stack>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
