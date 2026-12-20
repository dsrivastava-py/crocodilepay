import React, { useEffect } from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Ellipse,
  Path,
  Polygon,
  Rect,
} from 'react-native-svg';
import { FONTS } from '../../theme/palettes';

const { height: SCREEN_H } = Dimensions.get('window');

interface SplashBabyCrocProps {
  onFinish: () => void;
}

/**
 * Signature Animation A: "The Baby Croc Swamp Shuffle"
 * A chubby cartoon baby crocodile in oversized sunglasses & gold chain dances
 * for ~1.4s, then chomps vertically to wipe open the app.
 */
export const SplashBabyCroc: React.FC<SplashBabyCrocProps> = ({ onFinish }) => {
  const bounceY = useSharedValue(0);
  const tilt = useSharedValue(0);
  const jawOpen = useSharedValue(0);
  const topJawWipe = useSharedValue(0);
  const bottomJawWipe = useSharedValue(0);
  const fadeOut = useSharedValue(1);

  useEffect(() => {
    // Rhythmic two-step hip-hop bounce
    bounceY.value = withRepeat(
      withSequence(
        withTiming(-16, { duration: 190, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 190, easing: Easing.in(Easing.quad) })
      ),
      4,
      false
    );

    tilt.value = withRepeat(
      withSequence(
        withTiming(-7, { duration: 190 }),
        withTiming(7, { duration: 190 })
      ),
      4,
      true
    );

    jawOpen.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 220 }),
        withTiming(0, { duration: 220 })
      ),
      3,
      false
    );

    // At 1.35s, perform vertical jaw-chomp wipe open
    topJawWipe.value = withDelay(
      1350,
      withTiming(-SCREEN_H * 0.55, {
        duration: 420,
        easing: Easing.inOut(Easing.cubic),
      })
    );

    bottomJawWipe.value = withDelay(
      1350,
      withTiming(SCREEN_H * 0.55, {
        duration: 420,
        easing: Easing.inOut(Easing.cubic),
      })
    );

    fadeOut.value = withDelay(
      1580,
      withTiming(0, { duration: 220 }, (finished) => {
        if (finished) {
          runOnJS(onFinish)();
        }
      })
    );
  }, [bounceY, tilt, jawOpen, topJawWipe, bottomJawWipe, fadeOut, onFinish]);

  const dancerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: bounceY.value },
      { rotate: `${tilt.value}deg` },
    ],
  }));

  const lowerJawStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: jawOpen.value * 8 }],
  }));

  const topCurtainStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: topJawWipe.value }],
  }));

  const bottomCurtainStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bottomJawWipe.value }],
  }));

  const rootStyle = useAnimatedStyle(() => ({
    opacity: fadeOut.value,
  }));

  return (
    <Animated.View style={[styles.overlay, rootStyle]} pointerEvents="none">
      {/* Upper Jaw Curtain */}
      <Animated.View style={[styles.curtainTop, topCurtainStyle]}>
        <View style={styles.teethRowBottom}>
          {Array.from({ length: 8 }).map((_, idx) => (
            <View key={idx} style={styles.toothDown} />
          ))}
        </View>
      </Animated.View>

      {/* Lower Jaw Curtain */}
      <Animated.View style={[styles.curtainBottom, bottomCurtainStyle]}>
        <View style={styles.teethRowTop}>
          {Array.from({ length: 8 }).map((_, idx) => (
            <View key={idx} style={styles.toothUp} />
          ))}
        </View>
      </Animated.View>

      {/* Center Dancing Baby Crocodile */}
      <View style={styles.centerStage}>
        <Animated.View style={dancerStyle}>
          <Svg width={210} height={210} viewBox="0 0 200 200">
            {/* Ground shadow */}
            <Ellipse cx="100" cy="182" rx="58" ry="10" fill="#14241B" opacity={0.18} />

            {/* Tail */}
            <Path
              d="M44 134 Q18 130 22 110 Q38 118 52 120 Z"
              fill="#27AE60"
              stroke="#14241B"
              strokeWidth="4"
            />

            {/* Chubby Body */}
            <Ellipse
              cx="100"
              cy="126"
              rx="50"
              ry="44"
              fill="#2ECC71"
              stroke="#14241B"
              strokeWidth="4.5"
            />
            {/* Belly Scales */}
            <Ellipse
              cx="100"
              cy="132"
              rx="30"
              ry="28"
              fill="#D8F1DF"
              stroke="#14241B"
              strokeWidth="3"
            />

            {/* Gold Chain */}
            <Path
              d="M66 112 Q100 138 134 112"
              fill="none"
              stroke="#F1C40F"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <Path
              d="M66 112 Q100 138 134 112"
              fill="none"
              stroke="#14241B"
              strokeWidth="2"
              strokeDasharray="6,6"
            />
            <Circle
              cx="100"
              cy="127"
              r="11"
              fill="#F1C40F"
              stroke="#14241B"
              strokeWidth="3"
            />

            {/* Dancing Arms */}
            <Path
              d="M52 118 Q32 98 42 84"
              fill="none"
              stroke="#2ECC71"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <Path
              d="M52 118 Q32 98 42 84"
              fill="none"
              stroke="#14241B"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <Path
              d="M148 118 Q168 98 158 84"
              fill="none"
              stroke="#2ECC71"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <Path
              d="M148 118 Q168 98 158 84"
              fill="none"
              stroke="#14241B"
              strokeWidth="4"
              strokeLinecap="round"
            />

            {/* Little Feet */}
            <Ellipse
              cx="76"
              cy="168"
              rx="16"
              ry="10"
              fill="#27AE60"
              stroke="#14241B"
              strokeWidth="4"
            />
            <Ellipse
              cx="124"
              cy="168"
              rx="16"
              ry="10"
              fill="#27AE60"
              stroke="#14241B"
              strokeWidth="4"
            />

            {/* Head */}
            <Ellipse
              cx="100"
              cy="76"
              rx="48"
              ry="34"
              fill="#2ECC71"
              stroke="#14241B"
              strokeWidth="4.5"
            />

            {/* Oversized Sunglasses */}
            <Rect
              x="56"
              y="56"
              width="38"
              height="22"
              rx="6"
              fill="#0F1419"
              stroke="#14241B"
              strokeWidth="3.5"
            />
            <Rect
              x="106"
              y="56"
              width="38"
              height="22"
              rx="6"
              fill="#0F1419"
              stroke="#14241B"
              strokeWidth="3.5"
            />
            <Rect x="94" y="63" width="12" height="6" fill="#14241B" />
            <Path
              d="M64 62 L78 62"
              stroke="#39E58C"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <Path
              d="M114 62 L128 62"
              stroke="#39E58C"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {/* Upper Teeth */}
            <Polygon points="72,92 78,101 84,92" fill="#FFFFFF" stroke="#14241B" strokeWidth="2" />
            <Polygon points="94,92 100,102 106,92" fill="#FFFFFF" stroke="#14241B" strokeWidth="2" />
            <Polygon points="116,92 122,101 128,92" fill="#FFFFFF" stroke="#14241B" strokeWidth="2" />
          </Svg>

          {/* Animated Snapping Chin Strip */}
          <Animated.View style={[styles.snappingJaw, lowerJawStyle]}>
            <View style={styles.jawPill} />
          </Animated.View>
        </Animated.View>

        <Text style={styles.brand}>CROCODILE PAY</Text>
        <Text style={styles.sub}>SWAMP SHUFFLE LOADING...</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  curtainTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '51%',
    backgroundColor: '#EBF7EE',
    borderBottomWidth: 4,
    borderBottomColor: '#14241B',
    justifyContent: 'flex-end',
  },
  curtainBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '51%',
    backgroundColor: '#D8F1DF',
    borderTopWidth: 4,
    borderTopColor: '#14241B',
    justifyContent: 'flex-start',
  },
  teethRowBottom: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: -14,
  },
  teethRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: -14,
  },
  toothDown: {
    width: 24,
    height: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#14241B',
    transform: [{ rotate: '45deg' }],
  },
  toothUp: {
    width: 24,
    height: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#14241B',
    transform: [{ rotate: '45deg' }],
  },
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  snappingJaw: {
    position: 'absolute',
    top: 96,
    alignSelf: 'center',
  },
  jawPill: {
    width: 54,
    height: 8,
    borderRadius: 6,
    backgroundColor: '#1E8449',
    borderWidth: 2,
    borderColor: '#14241B',
  },
  brand: {
    fontFamily: FONTS.display,
    fontSize: 32,
    color: '#14241B',
    marginTop: 8,
    letterSpacing: 1,
  },
  sub: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 12,
    color: '#27AE60',
    marginTop: 4,
    letterSpacing: 1.5,
  },
});
