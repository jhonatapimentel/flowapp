import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { UserProvider, useUser } from '../src/context/UserContext';
import { TransactionProvider } from '../src/context/TransactionContext';
import { SavingsProvider } from '../src/context/SavingsContext';
import { CardProvider } from '../src/context/CardContext';

function ThemedApp() {
  const { themeMode } = useUser();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return (
    <UserProvider>
      <TransactionProvider>
        <SavingsProvider>
          <CardProvider>
            <ThemedApp />
          </CardProvider>
        </SavingsProvider>
      </TransactionProvider>
    </UserProvider>
  );
}
