import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { AuthScreen } from '../screens/AuthScreen';
import { VerifyEmailScreen } from '../screens/VerifyEmailScreen';
import { HolderLedgerScreen } from '../screens/crocodile/HolderLedgerScreen';
import { SwampDashboardScreen } from '../screens/crocodile/SwampDashboardScreen';
import { HolderActivityScreen } from '../screens/crocholder/HolderActivityScreen';
import { QrScannerScreen } from '../screens/crocholder/QrScannerScreen';
import { DaggerCardScreen } from '../screens/shared/DaggerCardScreen';
import { ProfileModalScreen } from '../screens/shared/ProfileModalScreen';
import { FONTS, NEO_STYLE } from '../theme/palettes';
import { AvatarId } from '../types';
import { playCartoonFeedback } from '../utils/soundEffects';

export type RootStackParamList = {
  MainTabs: undefined;
  HolderLedger: {
    holderUid: string;
    holderName: string;
    holderAvatarId: AvatarId;
    holderTagline: string;
  };
  HolderActivity: undefined;
  ProfileModal: undefined;
};

type MainTabParamList = {
  PrimaryTab: undefined;
  DaggerCardTab: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const FloatingNeoTabBar: React.FC<BottomTabBarProps> = ({
  state,
  navigation,
}) => {
  const { profile, theme } = useApp();
  const isCrocodile = profile?.activeMode === 'crocodile';

  return (
    <View style={styles.dockWrap} pointerEvents="box-none">
      <View style={[styles.dockShadow, { backgroundColor: theme.ink }]} />
      <View
        style={[
          styles.dockFrame,
          {
            borderColor: theme.ink,
            backgroundColor: theme.isDark
              ? 'rgba(26, 40, 33, 0.78)'
              : 'rgba(255, 255, 255, 0.78)',
          },
        ]}
      >
        <BlurView
          experimentalBlurMethod="dimezisBlurView"
          intensity={50}
          tint={theme.isDark ? 'dark' : 'light'}
          style={styles.dockBlur}
        >
          {state.routes.map((route, idx) => {
            const focused = state.index === idx;
            const isPrimary = route.name === 'PrimaryTab';
            const label = isPrimary
              ? isCrocodile
                ? '🐊 Swamp'
                : '📷 Scan'
              : '🗡️ Dagger Card';

            return (
              <Pressable
                key={route.key}
                onPress={() => {
                  playCartoonFeedback('tap', profile?.sfxEnabled ?? true);
                  navigation.navigate(route.name);
                }}
                style={[
                  styles.tabPill,
                  focused && {
                    backgroundColor: theme.primary,
                    borderColor: theme.ink,
                    borderWidth: 2,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: focused ? '#14241B' : theme.ink },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </BlurView>
      </View>
    </View>
  );
};

const MainTabs: React.FC = () => {
  const { profile } = useApp();
  const isCrocodile = profile?.activeMode === 'crocodile';

  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <FloatingNeoTabBar {...props} />}
    >
      <Tab.Screen
        name="PrimaryTab"
        component={isCrocodile ? SwampDashboardScreen : QrScannerScreen}
      />
      <Tab.Screen name="DaggerCardTab" component={DaggerCardScreen} />
    </Tab.Navigator>
  );
};

export const RootNavigator: React.FC = () => {
  const { firebaseUser, emailVerified, profile, authLoading, theme } = useApp();

  if (authLoading) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.canvas }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!firebaseUser || !profile) {
    return <AuthScreen />;
  }

  if (!emailVerified) {
    return <VerifyEmailScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="HolderLedger" component={HolderLedgerScreen} />
      <Stack.Screen name="HolderActivity" component={HolderActivityScreen} />
      <Stack.Screen
        name="ProfileModal"
        component={ProfileModalScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockWrap: {
    position: 'absolute',
    left: 22,
    right: 22,
    bottom: 20,
    paddingRight: 4,
    paddingBottom: 4,
  },
  dockShadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 0,
    bottom: 0,
    borderRadius: 24,
  },
  dockFrame: {
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 24,
    overflow: 'hidden',
  },
  dockBlur: {
    flexDirection: 'row',
    padding: 6,
    gap: 8,
  },
  tabPill: {
    flex: 1,
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 13.5,
  },
});
