/**
 * Root Layout — AlertIQ CIRO App
 * Stack navigator with auth protection
 */

import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { useColorScheme, StatusBar } from 'react-native';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme !== 'light';

  useEffect(() => {
    // Hide splash screen after a brief delay
    const timer = setTimeout(() => {
      SplashScreen.hideAsync();
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const customDarkTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: '#0A0E1A',
      card: '#111827',
      text: '#F9FAFB',
      border: '#374151',
      primary: '#3B82F6',
    },
  };

  const customLightTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: '#F3F4F6',
      card: '#FFFFFF',
      text: '#111827',
      border: '#E5E7EB',
      primary: '#2563EB',
    },
  };

  return (
    <ThemeProvider value={isDark ? customDarkTheme : customLightTheme}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={isDark ? '#0A0E1A' : '#F3F4F6'}
      />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: {
            backgroundColor: isDark ? '#0A0E1A' : '#F3F4F6',
          },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="crisis/[id]"
          options={{
            headerShown: true,
            title: 'Crisis Detail',
            headerStyle: { backgroundColor: isDark ? '#111827' : '#FFFFFF' },
            headerTintColor: isDark ? '#F9FAFB' : '#111827',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="crisis/simulation"
          options={{
            headerShown: true,
            title: 'Simulation',
            headerStyle: { backgroundColor: isDark ? '#111827' : '#FFFFFF' },
            headerTintColor: isDark ? '#F9FAFB' : '#111827',
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="crisis/action-plan"
          options={{
            headerShown: true,
            title: 'Action Plan',
            headerStyle: { backgroundColor: isDark ? '#111827' : '#FFFFFF' },
            headerTintColor: isDark ? '#F9FAFB' : '#111827',
          }}
        />
        <Stack.Screen
          name="crisis/outcome"
          options={{
            headerShown: true,
            title: 'Outcome Report',
            headerStyle: { backgroundColor: isDark ? '#111827' : '#FFFFFF' },
            headerTintColor: isDark ? '#F9FAFB' : '#111827',
          }}
        />
        <Stack.Screen
          name="agent/trace"
          options={{
            headerShown: true,
            title: 'Agent Trace',
            headerStyle: { backgroundColor: isDark ? '#111827' : '#FFFFFF' },
            headerTintColor: isDark ? '#F9FAFB' : '#111827',
          }}
        />
        <Stack.Screen
          name="agent/workflow"
          options={{
            headerShown: true,
            title: 'Workflow Pipeline',
            headerStyle: { backgroundColor: isDark ? '#111827' : '#FFFFFF' },
            headerTintColor: isDark ? '#F9FAFB' : '#111827',
          }}
        />
      </Stack>
    </ThemeProvider>
  );
}
