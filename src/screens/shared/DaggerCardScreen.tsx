import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { DeviceMotion } from 'expo-sensors';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../../components/AppHeader';
import { NeoCard } from '../../components/NeoCard';
import { useApp } from '../../context/AppContext';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { updateUserProfile } from '../../services/firebase';
import { CARD_SKINS, FONTS } from '../../theme/palettes';
import { CardSkinId } from '../../types';
import { formatUsdMask } from '../../utils/currency';
import { getCardLastFour } from '../../utils/roles';
import { playCartoonFeedback } from '../../utils/soundEffects';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

// Custom Dagger Edition Card Artwork Slot (1024x640 PNG in assets/dagger-card.png)
const DAGGER_CARD_ART = require('../../../assets/dagger-card.png');

/**
 * Shared Tab 2: Rich Glassmorphic + Neo-Brutalist 3D "Crocodile Pay Dagger Edition" Card
 * - Dynamic per user: Every Croc Holder sees THEIR OWN embossed Display Name,
 *   unique card number (`4920 •••• •••• XXXX`), live `$` Swamp Volume, and member date
 *   dynamically layered over the same shared Dagger Edition card template.
 * - Multi-layered frosted glassmorphism (`BlurView`) + holographic specular sheen
 * - Gyroscope (`DeviceMotion` 32ms, safely guarded) + Touch Pan 3D tilt (±18deg) + Tap-to-Flip 180°
 */
export const DaggerCardScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const isFocused = useIsFocused();
  const { profile, theme, requests } = useApp();
  const [isFlipped, setIsFlipped] = useState(false);

  const rotateX = useSharedValue(0);
  const rotateY = useSharedValue(0);
  const flipDeg = useSharedValue(0);

  const activeSkinId: CardSkinId = profile?.cardSkinId || 'dagger_obsidian';
  const skin = CARD_SKINS[activeSkinId] || CARD_SKINS.dagger_obsidian;
  const isCrocodile = profile?.activeMode === 'crocodile';

  const stats = useMemo(() => {
    let paidVolume = 0;
    let paidCount = 0;
    let totalCount = 0;
    for (const r of requests) {
      if (r.status === 'EXPIRED') continue;
      totalCount += 1;
      if (r.status === 'PAID') {
        paidVolume += r.amount;
        paidCount += 1;
      }
    }
    const approvalRate =
      totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 100;
    return { paidVolume, paidCount, approvalRate };
  }, [requests]);

  const cardHolderName = (profile?.displayName || 'SWAMP MEMBER').toUpperCase();
  const cardLastFour = useMemo(() => getCardLastFour(profile?.uid), [profile?.uid]);
  const memberSince = useMemo(() => {
    const d = new Date(profile?.createdAt || Date.now());
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yy = String(d.getFullYear()).slice(-2);
    return `${mm}/${yy}`;
  }, [profile?.createdAt]);

  const tierBadge = useMemo(() => {
    if (isCrocodile) return 'APEX CROCODILE';
    if (stats.paidVolume >= 2000) return 'PLATINUM HOLDER';
    return 'DAGGER HOLDER';
  }, [isCrocodile, stats.paidVolume]);

  // Hardware Gyroscope Tilt (throttled to 32ms ~30Hz, safely guarded for devices without gyroscope)
  useEffect(() => {
    if (!isFocused) return;
    let sub: { remove: () => void } | null = null;
    try {
      DeviceMotion.setUpdateInterval(32);
      sub = DeviceMotion.addListener((motion) => {
        if (!motion.rotation) return;
        const beta = motion.rotation.beta ?? 0;
        const gamma = motion.rotation.gamma ?? 0;
        const targetX = Math.max(-14, Math.min(14, (beta - 0.5) * 18));
        const targetY = Math.max(-16, Math.min(16, gamma * 22));
        rotateX.value = withSpring(targetX, { damping: 18, stiffness: 120 });
        rotateY.value = withSpring(targetY, { damping: 18, stiffness: 120 });
      });
    } catch {
      // Sensor unavailable on this device — touch pan tilt still works
    }

    return () => {
      sub?.remove();
    };
  }, [isFocused, rotateX, rotateY]);

  // Interactive Finger Pan Tilt (±18deg)
  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      rotateY.value = interpolate(
        e.translationX,
        [-140, 140],
        [-18, 18],
        Extrapolation.CLAMP
      );
      rotateX.value = interpolate(
        e.translationY,
        [-110, 110],
        [18, -18],
        Extrapolation.CLAMP
      );
    })
    .onEnd(() => {
      rotateX.value = withSpring(0, { damping: 14, stiffness: 130 });
      rotateY.value = withSpring(0, { damping: 14, stiffness: 130 });
    });

  const handleFlip = () => {
    playCartoonFeedback('chomp', profile?.sfxEnabled ?? true);
    const next = !isFlipped;
    setIsFlipped(next);
    flipDeg.value = withTiming(next ? 180 : 0, { duration: 480 });
  };

  const frontStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1100 },
      { rotateX: `${rotateX.value}deg` },
      { rotateY: `${rotateY.value + flipDeg.value}deg` },
    ],
    opacity: flipDeg.value > 90 ? 0 : 1,
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1100 },
      { rotateX: `${rotateX.value}deg` },
      { rotateY: `${rotateY.value + flipDeg.value + 180}deg` },
    ],
    opacity: flipDeg.value > 90 ? 1 : 0,
  }));

  const sheenStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: interpolate(
          rotateY.value,
          [-18, 18],
          [-170, 170],
          Extrapolation.CLAMP
        ),
      },
      { rotate: '24deg' },
    ],
  }));

  const handleCopyCode = async () => {
    if (!profile?.pairingCode) return;
    await Clipboard.setStringAsync(profile.pairingCode);
    playCartoonFeedback('tap', profile.sfxEnabled);
    Alert.alert('Copied!', `Swamp ID "${profile.pairingCode}" copied.`);
  };

  const handleSelectSkin = async (skinId: CardSkinId) => {
    if (!profile) return;
    playCartoonFeedback('tap', profile.sfxEnabled);
    await updateUserProfile(profile.uid, { cardSkinId: skinId });
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.canvas }]}
      edges={['top']}
    >
      {/* Ambient Emerald & Gold Glow Orbs behind the Glass Card */}
      <LinearGradient
        colors={[
          'rgba(46, 204, 113, 0.28)',
          'rgba(241, 196, 15, 0.16)',
          'transparent',
        ]}
        style={styles.ambientOrb}
        pointerEvents="none"
      />

      <AppHeader
        title="Dagger Edition"
        subtitle="Tilt or drag for 3D glass holo • Tap to flip"
        onPressProfile={() => navigation.navigate('ProfileModal')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Interactive 3D Glassmorphic Card Stage */}
        <GestureDetector gesture={panGesture}>
          <Pressable onPress={handleFlip} style={styles.stage}>
            {/* FRONT FACE */}
            <Animated.View
              style={[
                styles.cardFace,
                styles.cardShadow,
                { borderColor: theme.ink },
                frontStyle,
              ]}
            >
              <LinearGradient
                colors={skin.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <ImageBackground
                source={DAGGER_CARD_ART}
                resizeMode="cover"
                imageStyle={{ opacity: 0.42, borderRadius: 21 }}
                style={styles.cardInner}
              >
                {/* Frosted Glass Rim & Specular Sheen */}
                <View style={styles.glassRim} pointerEvents="none" />
                <Animated.View
                  style={[styles.sheen, sheenStyle]}
                  pointerEvents="none"
                >
                  <LinearGradient
                    colors={[
                      'transparent',
                      'rgba(255,255,255,0.28)',
                      'rgba(46,204,113,0.22)',
                      'rgba(241,196,15,0.18)',
                      'transparent',
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                  />
                </Animated.View>

                {/* Top Header Row: Brand + Frosted Tier Badge */}
                <View style={styles.cardTopRow}>
                  <View>
                    <Text style={[styles.cardEdition, { color: skin.accent }]}>
                      CROCODILE PAY
                    </Text>
                    <Text style={[styles.cardSub, { color: skin.textColor }]}>
                      DAGGER EDITION
                    </Text>
                  </View>

                  <BlurView
                    experimentalBlurMethod="dimezisBlurView"
                    intensity={30}
                    tint="dark"
                    style={styles.tierGlass}
                  >
                    <Text style={[styles.tierText, { color: skin.accent }]}>
                      {tierBadge}
                    </Text>
                  </BlurView>
                </View>

                {/* Middle Row: Metallic EMV Chip + Contactless + Live $ Volume */}
                <View style={styles.midRow}>
                  <View style={styles.chipRow}>
                    <Svg width={42} height={30} viewBox="0 0 42 30">
                      <Rect
                        x="1"
                        y="1"
                        width="40"
                        height="28"
                        rx="6"
                        fill="#F1C40F"
                        stroke="#14241B"
                        strokeWidth="2"
                      />
                      <Path
                        d="M14 1 V29 M28 1 V29 M1 15 H14 M28 15 H41"
                        stroke="#8B623D"
                        strokeWidth="1.6"
                      />
                    </Svg>
                    <Svg
                      width={20}
                      height={20}
                      viewBox="0 0 24 24"
                      style={{ marginLeft: 8, opacity: 0.8 }}
                    >
                      <Path
                        d="M8 9a4 4 0 0 1 0 6M12 6a8 8 0 0 1 0 12M16 3a12 12 0 0 1 0 18"
                        fill="none"
                        stroke="#F8FAF9"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </Svg>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.volLabel}>SWAMP VOLUME</Text>
                    <Text style={[styles.volValue, { color: skin.textColor }]}>
                      {formatUsdMask(stats.paidVolume)}
                    </Text>
                  </View>
                </View>

                {/* Dynamic Personalized Card Number */}
                <Text style={styles.cardNumber}>
                  4920  ••••  ••••  {cardLastFour}
                </Text>

                {/* Bottom Frosted Glass Strip: Dynamic Croc Holder Name + Valid Thru */}
                <BlurView
                  experimentalBlurMethod="dimezisBlurView"
                  intensity={35}
                  tint="dark"
                  style={styles.bottomGlassStrip}
                >
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <Text style={styles.holderLabel}>CARDHOLDER</Text>
                    <Text
                      style={[styles.holderVal, { color: skin.textColor }]}
                      numberOfLines={1}
                    >
                      {cardHolderName}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.holderLabel}>SINCE</Text>
                    <Text style={[styles.sinceVal, { color: skin.accent }]}>
                      {memberSince}
                    </Text>
                  </View>
                </BlurView>
              </ImageBackground>
            </Animated.View>

            {/* BACK FACE (180° Flipped) */}
            <Animated.View
              pointerEvents={isFlipped ? 'auto' : 'none'}
              style={[
                styles.cardFace,
                styles.cardBackAbsolute,
                { borderColor: theme.ink },
                backStyle,
              ]}
            >
              <LinearGradient
                colors={skin.gradient}
                start={{ x: 1, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.glassRim} pointerEvents="none" />

              {/* Crocodile-Scale Magnetic Strip */}
              <View style={styles.magStrip}>
                <Text style={styles.magScales}>
                  ▲▼▲▼▲▼▲▼▲▼▲▼▲▼▲▼▲▼▲▼▲▼
                </Text>
              </View>

              <View style={styles.backContent}>
                <Text style={[styles.backLabel, { color: skin.accent }]}>
                  {isCrocodile
                    ? 'SWAMP PAIRING CODE'
                    : `LINKED TO 🐊 ${(profile?.pairedCrocodileName || 'CROCODILE').toUpperCase()}`}
                </Text>
                <Pressable onPress={handleCopyCode} style={styles.codeBar}>
                  <Text style={styles.codeVal}>
                    {profile?.pairingCode || '------'}
                  </Text>
                  <Text style={styles.copyTag}>COPY ID 📋</Text>
                </Pressable>
                <Text style={styles.backHint}>
                  Personalized for {cardHolderName} • Tap anywhere to flip back
                </Text>
              </View>
            </Animated.View>
          </Pressable>
        </GestureDetector>

        {/* Frosted Glass Live Cardholder Metrics Strip */}
        <View style={styles.glassKpiRow}>
          <NeoCard backgroundColor="transparent" style={styles.glassKpiCard}>
            <BlurView
              experimentalBlurMethod="dimezisBlurView"
              intensity={38}
              tint={theme.isDark ? 'dark' : 'light'}
              style={styles.glassKpiInner}
            >
              <Text style={[styles.kpiLabel, { color: theme.mutedInk }]}>
                CHOMPS PAID
              </Text>
              <Text style={[styles.kpiValue, { color: theme.ink }]}>
                {stats.paidCount}
              </Text>
            </BlurView>
          </NeoCard>

          <NeoCard backgroundColor="transparent" style={styles.glassKpiCard}>
            <BlurView
              experimentalBlurMethod="dimezisBlurView"
              intensity={38}
              tint={theme.isDark ? 'dark' : 'light'}
              style={styles.glassKpiInner}
            >
              <Text style={[styles.kpiLabel, { color: theme.mutedInk }]}>
                APPROVAL RATE
              </Text>
              <Text style={[styles.kpiValue, { color: '#27AE60' }]}>
                {stats.approvalRate}%
              </Text>
            </BlurView>
          </NeoCard>
        </View>

        {/* Skin Switcher Panel */}
        <View style={{ marginTop: 16 }}>
          <NeoCard backgroundColor={theme.surface}>
            <Text style={[styles.panelTitle, { color: theme.ink }]}>
              ✨ Dagger Card Finishes
            </Text>
            <View style={styles.skinRow}>
              {(Object.keys(CARD_SKINS) as CardSkinId[]).map((id) => {
                const s = CARD_SKINS[id];
                const selected = activeSkinId === id;
                return (
                  <Pressable
                    key={id}
                    onPress={() => handleSelectSkin(id)}
                    style={[
                      styles.skinChip,
                      {
                        backgroundColor: s.gradient[1],
                        borderColor: selected ? theme.primary : theme.ink,
                        borderWidth: selected ? 3.5 : 2,
                      },
                    ]}
                  >
                    <Text style={styles.skinChipText}>{s.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </NeoCard>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  ambientOrb: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 360,
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 120,
    paddingTop: 4,
  },
  stage: {
    width: '100%',
    height: 238,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFace: {
    width: '100%',
    height: 232,
    borderRadius: 24,
    borderWidth: 3,
    overflow: 'hidden',
    backfaceVisibility: 'hidden',
  },
  cardShadow: {
    elevation: 14,
  },
  cardBackAbsolute: {
    position: 'absolute',
    top: 3,
    left: 0,
    right: 0,
  },
  cardInner: {
    flex: 1,
    padding: 18,
    justifyContent: 'space-between',
  },
  glassRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  sheen: {
    position: 'absolute',
    top: -70,
    bottom: -70,
    width: 130,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardEdition: {
    fontFamily: FONTS.display,
    fontSize: 18,
    letterSpacing: 1,
  },
  cardSub: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 9.5,
    letterSpacing: 2.2,
    opacity: 0.88,
  },
  tierGlass: {
    overflow: 'hidden',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.32)',
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  tierText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 9.5,
    letterSpacing: 0.8,
  },
  midRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  volLabel: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 9,
    color: 'rgba(248,250,249,0.72)',
    letterSpacing: 1,
  },
  volValue: {
    fontFamily: FONTS.display,
    fontSize: 28,
  },
  cardNumber: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 14,
    color: 'rgba(248, 250, 249, 0.9)',
    letterSpacing: 2.2,
  },
  bottomGlassStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.26)',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  holderLabel: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 8.5,
    color: 'rgba(248,250,249,0.68)',
    letterSpacing: 1.1,
  },
  holderVal: {
    fontFamily: FONTS.display,
    fontSize: 16,
    letterSpacing: 1,
  },
  sinceVal: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 13,
  },
  magStrip: {
    height: 44,
    backgroundColor: '#05080A',
    marginTop: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#2ECC71',
  },
  magScales: {
    color: '#2ECC71',
    opacity: 0.48,
    letterSpacing: 2,
    fontSize: 11,
  },
  backContent: {
    flex: 1,
    padding: 18,
    justifyContent: 'center',
  },
  backLabel: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 10.5,
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  codeBar: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 2.5,
    borderColor: '#14241B',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  codeVal: {
    fontFamily: FONTS.display,
    fontSize: 22,
    color: '#14241B',
    letterSpacing: 2,
  },
  copyTag: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 10,
    color: '#27AE60',
  },
  backHint: {
    fontFamily: FONTS.body,
    fontSize: 11,
    color: 'rgba(248,250,249,0.8)',
    marginTop: 10,
  },
  glassKpiRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  glassKpiCard: {
    flex: 1,
    padding: 0,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
  glassKpiInner: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  kpiLabel: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 9.5,
    letterSpacing: 0.8,
  },
  kpiValue: {
    fontFamily: FONTS.display,
    fontSize: 24,
    marginTop: 2,
  },
  panelTitle: {
    fontFamily: FONTS.display,
    fontSize: 18,
    marginBottom: 12,
  },
  skinRow: {
    flexDirection: 'row',
    gap: 8,
  },
  skinChip: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  skinChipText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 11,
    color: '#FFFFFF',
    textAlign: 'center',
  },
});
