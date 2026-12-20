import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  Fredoka_600SemiBold,
  Fredoka_700Bold,
  useFonts as useFredoka,
} from '@expo-google-fonts/fredoka';
import {
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts as useJakarta,
} from '@expo-google-fonts/plus-jakarta-sans';
import { PaymentOutcomeModal } from './src/components/animations/PaymentOutcomeModal';
import { SplashBabyCroc } from './src/components/animations/SplashBabyCroc';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { RecoveryModal } from './src/components/RecoveryModal';
import { AppProvider, useApp } from './src/context/AppContext';
import { RootNavigator } from './src/navigation/RootNavigator';

SplashScreen.preventAutoHideAsync().catch(() => {});

const AppShell: React.FC = () => {
  const { theme } = useApp();
  const [showSplash, setShowSplash] = useState(true);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: theme.canvas }]}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
      <PaymentOutcomeModal />
      <RecoveryModal />
      {showSplash && <SplashBabyCroc onFinish={handleSplashFinish} />}
    </View>
  );
};

export default function App() {
  const [fredokaLoaded, fredokaError] = useFredoka({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
  });
  const [jakartaLoaded, jakartaError] = useJakarta({
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const fontsReady =
    (fredokaLoaded || Boolean(fredokaError)) &&
    (jakartaLoaded || Boolean(jakartaError));

  useEffect(() => {
    if (fontsReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsReady]);

  if (!fontsReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <AppProvider>
            <AppShell />
          </AppProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
