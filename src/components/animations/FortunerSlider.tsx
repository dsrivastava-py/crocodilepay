import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useApp } from '../../context/AppContext';
import { FONTS, NEO_STYLE } from '../../theme/palettes';
import { playCartoonFeedback } from '../../utils/soundEffects';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface FortunerSliderProps {
  label?: string;
  onComplete: () => void | Promise<void>;
  disabled?: boolean;
}

const THUMB_WIDTH = 92;
const TRACK_HEIGHT = 72;

/**
 * Signature Animation B: "The Sad-to-Happy Toyota Fortuner Approval Slider"
 * Uses built-in PanResponder + Reanimated SharedValues so horizontal dragging
 * works reliably inside Android <Modal> sheets and ScrollViews alike.
 */
export const FortunerSlider: React.FC<FortunerSliderProps> = ({
  label = 'Slide Sad Fortuner to Rev...',
  onComplete,
  disabled = false,
}) => {
  const { theme, profile } = useApp();
  const [phaseLabel, setPhaseLabel] = useState(label);

  const maxSlideSV = useSharedValue(200);
  const translateX = useSharedValue(0);

  const maxSlideRef = useRef(200);
  const isCompletedRef = useRef(false);
  const lastHapticStepRef = useRef(0);
  const disabledRef = useRef(disabled);
  const sfxEnabledRef = useRef(profile?.sfxEnabled ?? true);
  const labelRef = useRef(label);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    disabledRef.current = disabled;
  }, [disabled]);

  useEffect(() => {
    sfxEnabledRef.current = profile?.sfxEnabled ?? true;
  }, [profile?.sfxEnabled]);

  useEffect(() => {
    labelRef.current = label;
    if (!isCompletedRef.current) {
      setPhaseLabel(label);
    }
  }, [label]);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const measured = Math.max(e.nativeEvent.layout.width - THUMB_WIDTH - 12, 40);
    maxSlideRef.current = measured;
    maxSlideSV.value = measured;
  };

  const updatePhaseText = useCallback((pct: number) => {
    if (pct < 0.3) {
      setPhaseLabel(labelRef.current);
    } else if (pct < 0.75) {
      setPhaseLabel('Revving 4x4 Turbo... 💨');
    } else if (pct < 0.96) {
      setPhaseLabel('FULL SEND! HAPPY FORTUNER! ⚡');
    } else {
      setPhaseLabel('NITRO CHOMP LAUNCHED! 🔥');
    }
  }, []);

  const fireComplete = useCallback(async () => {
    playCartoonFeedback('nitro', sfxEnabledRef.current);
    try {
      await onCompleteRef.current();
    } finally {
      setTimeout(() => {
        translateX.value = withSpring(0, { damping: 14, stiffness: 140 });
        isCompletedRef.current = false;
        lastHapticStepRef.current = 0;
        setPhaseLabel(labelRef.current);
      }, 650);
    }
  }, [translateX]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () =>
          !disabledRef.current && !isCompletedRef.current,
        onMoveShouldSetPanResponder: (_, gs) =>
          !disabledRef.current &&
          !isCompletedRef.current &&
          Math.abs(gs.dx) > 4,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, gs) => {
          if (disabledRef.current || isCompletedRef.current) return;
          const limit = maxSlideRef.current;
          const clamped = Math.max(0, Math.min(gs.dx, limit));
          translateX.value = clamped;

          const pct = clamped / limit;
          const step = pct < 0.3 ? 0 : pct < 0.75 ? 1 : 2;
          if (step !== lastHapticStepRef.current) {
            lastHapticStepRef.current = step;
            playCartoonFeedback('rev', sfxEnabledRef.current);
            updatePhaseText(pct);
          }
        },
        onPanResponderRelease: (_, gs) => {
          if (disabledRef.current || isCompletedRef.current) return;
          const limit = maxSlideRef.current;
          const clamped = Math.max(0, Math.min(gs.dx, limit));
          const pct = clamped / limit;
          if (pct >= 0.85) {
            isCompletedRef.current = true;
            translateX.value = withSpring(limit, { damping: 14, stiffness: 220 });
            updatePhaseText(1);
            fireComplete();
          } else {
            translateX.value = withSpring(0, { damping: 14, stiffness: 160 });
            lastHapticStepRef.current = 0;
            updatePhaseText(0);
          }
        },
        onPanResponderTerminate: () => {
          if (isCompletedRef.current) return;
          translateX.value = withSpring(0, { damping: 14, stiffness: 160 });
          lastHapticStepRef.current = 0;
          updatePhaseText(0);
        },
      }),
    [translateX, updatePhaseText, fireComplete]
  );

  const progressFillStyle = useAnimatedStyle(() => {
    const pct = translateX.value / maxSlideSV.value;
    return {
      width: translateX.value + THUMB_WIDTH * 0.55,
      backgroundColor: interpolateColor(
        pct,
        [0, 0.35, 0.75, 1],
        ['#7D5A3B', '#E67E22', '#2ECC71', '#00E5FF']
      ),
    };
  });

  const thumbStyle = useAnimatedStyle(() => {
    const pct = translateX.value / maxSlideSV.value;
    const bounce =
      pct > 0.3
        ? Math.sin(translateX.value * 0.18) * (pct > 0.75 ? 3.5 : 2)
        : 0;
    return {
      transform: [{ translateX: translateX.value }, { translateY: bounce }],
    };
  });

  const sadSmokeStyle = useAnimatedStyle(() => {
    const pct = translateX.value / maxSlideSV.value;
    return {
      opacity: interpolate(pct, [0, 0.32], [0.95, 0], Extrapolation.CLAMP),
    };
  });

  const mudSplashStyle = useAnimatedStyle(() => {
    const pct = translateX.value / maxSlideSV.value;
    return {
      opacity: interpolate(
        pct,
        [0.25, 0.4, 0.72, 0.82],
        [0, 1, 1, 0],
        Extrapolation.CLAMP
      ),
    };
  });

  const nitroFlameStyle = useAnimatedStyle(() => {
    const pct = translateX.value / maxSlideSV.value;
    return {
      opacity: interpolate(pct, [0.74, 0.88], [0, 1], Extrapolation.CLAMP),
      transform: [
        {
          scaleX: interpolate(pct, [0.74, 1], [0.4, 1.3], Extrapolation.CLAMP),
        },
      ],
    };
  });

  const headlightProps = useAnimatedProps(() => {
    const pct = translateX.value / maxSlideSV.value;
    const fill = interpolateColor(
      pct,
      [0, 0.3, 0.55, 0.8, 1],
      ['#95A5A6', '#BDC3C7', '#F1C40F', '#00E5FF', '#00E5FF']
    );
    return { fill };
  });

  const grilleMouthProps = useAnimatedProps(() => {
    const pct = translateX.value / maxSlideSV.value;
    const cy = interpolate(pct, [0, 0.3, 0.65, 1], [37, 41, 44, 52], Extrapolation.CLAMP);
    return {
      d: `M30 43 Q46 ${cy.toFixed(1)} 62 43`,
    };
  });

  const leftBrowProps = useAnimatedProps(() => {
    const pct = translateX.value / maxSlideSV.value;
    const yOuter = interpolate(pct, [0, 0.3, 0.6, 0.9], [34, 30, 27, 25], Extrapolation.CLAMP);
    const yInner = interpolate(pct, [0, 0.3, 0.6, 0.9], [28, 30, 32, 26], Extrapolation.CLAMP);
    return {
      d: `M17 ${yOuter.toFixed(1)} L31 ${yInner.toFixed(1)}`,
    };
  });

  const rightBrowProps = useAnimatedProps(() => {
    const pct = translateX.value / maxSlideSV.value;
    const yInner = interpolate(pct, [0, 0.3, 0.6, 0.9], [28, 30, 32, 26], Extrapolation.CLAMP);
    const yOuter = interpolate(pct, [0, 0.3, 0.6, 0.9], [34, 30, 27, 25], Extrapolation.CLAMP);
    return {
      d: `M61 ${yInner.toFixed(1)} L75 ${yOuter.toFixed(1)}`,
    };
  });

  const wheelDotProps = useAnimatedProps(() => {
    const pct = translateX.value / maxSlideSV.value;
    return {
      r: interpolate(pct, [0, 1], [2.5, 4], Extrapolation.CLAMP),
    };
  });

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.track,
        {
          backgroundColor: theme.mudTrack,
          borderColor: theme.ink,
          opacity: disabled ? 0.55 : 1,
        },
      ]}
    >
      <View style={styles.treadOverlay} pointerEvents="none">
        {Array.from({ length: 12 }).map((_, i) => (
          <View key={i} style={styles.treadMark} />
        ))}
      </View>

      <Animated.View style={[styles.progressFill, progressFillStyle]} />

      <View style={styles.labelContainer} pointerEvents="none">
        <Text style={styles.trackLabel} numberOfLines={1}>
          {phaseLabel}
        </Text>
      </View>

      <View style={styles.flagBox} pointerEvents="none">
        <Text style={styles.flagEmoji}>🏁</Text>
      </View>

      <Animated.View
        {...panResponder.panHandlers}
        style={[styles.thumb, thumbStyle]}
      >
        <Animated.View style={[styles.effectLeft, sadSmokeStyle]}>
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Circle cx="16" cy="14" r="5" fill="#BDC3C7" opacity={0.85} />
            <Circle cx="8" cy="11" r="4" fill="#95A5A6" opacity={0.7} />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.effectLeft, mudSplashStyle]}>
          <Svg width={26} height={26} viewBox="0 0 26 26">
            <Circle cx="18" cy="18" r="4" fill="#5C4028" />
            <Circle cx="10" cy="12" r="3" fill="#8B623D" />
            <Circle cx="15" cy="7" r="2.5" fill="#F1C40F" />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.effectLeft, nitroFlameStyle]}>
          <Svg width={30} height={26} viewBox="0 0 30 26">
            <Path
              d="M28 8 L4 13 L28 18 L20 13 Z"
              fill="#00E5FF"
              stroke="#14241B"
              strokeWidth="1.5"
            />
            <Path d="M28 10 L12 13 L28 16 Z" fill="#FFFFFF" />
          </Svg>
        </Animated.View>

        <Svg width={THUMB_WIDTH} height={60} viewBox="0 0 92 60">
          <Rect x="27" y="4" width="38" height="4" rx="2" fill="#14241B" />
          <Circle cx="34" cy="4" r="2.5" fill="#F1C40F" stroke="#14241B" strokeWidth="1" />
          <Circle cx="46" cy="4" r="2.5" fill="#F1C40F" stroke="#14241B" strokeWidth="1" />
          <Circle cx="58" cy="4" r="2.5" fill="#F1C40F" stroke="#14241B" strokeWidth="1" />

          <Path
            d="M22 24 L28 9 L64 9 L70 24 Z"
            fill="#F8FAF9"
            stroke="#14241B"
            strokeWidth="2.5"
          />
          <Path
            d="M26 22 L30 12 L62 12 L66 22 Z"
            fill="#2C3E50"
            stroke="#14241B"
            strokeWidth="2"
          />

          <Rect
            x="12"
            y="22"
            width="68"
            height="27"
            rx="7"
            fill="#F8FAF9"
            stroke="#14241B"
            strokeWidth="2.5"
          />

          <Rect x="6" y="20" width="7" height="6" rx="2" fill="#F8FAF9" stroke="#14241B" strokeWidth="2" />
          <Rect x="79" y="20" width="7" height="6" rx="2" fill="#F8FAF9" stroke="#14241B" strokeWidth="2" />

          <AnimatedRect
            x="16"
            y="29"
            width="14"
            height="8"
            rx="3"
            stroke="#14241B"
            strokeWidth="2"
            animatedProps={headlightProps}
          />
          <AnimatedRect
            x="62"
            y="29"
            width="14"
            height="8"
            rx="3"
            stroke="#14241B"
            strokeWidth="2"
            animatedProps={headlightProps}
          />

          <AnimatedPath
            stroke="#14241B"
            strokeWidth="2.5"
            strokeLinecap="round"
            animatedProps={leftBrowProps}
          />
          <AnimatedPath
            stroke="#14241B"
            strokeWidth="2.5"
            strokeLinecap="round"
            animatedProps={rightBrowProps}
          />

          <Rect x="32" y="29" width="28" height="10" rx="2" fill="#14241B" />
          <Rect x="36" y="32" width="20" height="2" fill="#BDC3C7" />

          <AnimatedPath
            fill="none"
            stroke="#14241B"
            strokeWidth="3"
            strokeLinecap="round"
            animatedProps={grilleMouthProps}
          />

          <Rect x="15" y="47" width="15" height="11" rx="3" fill="#14241B" />
          <Rect x="62" y="47" width="15" height="11" rx="3" fill="#14241B" />
          <AnimatedCircle cx="22.5" cy="52" fill="#95A5A6" animatedProps={wheelDotProps} />
          <AnimatedCircle cx="69.5" cy="52" fill="#95A5A6" animatedProps={wheelDotProps} />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    height: TRACK_HEIGHT,
    borderRadius: 22,
    borderWidth: NEO_STYLE.borderWidth,
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  treadOverlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    opacity: 0.2,
  },
  treadMark: {
    width: 6,
    height: 26,
    backgroundColor: '#14241B',
    borderRadius: 2,
    transform: [{ skewX: '-18deg' }],
  },
  progressFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 18,
  },
  labelContainer: {
    position: 'absolute',
    left: THUMB_WIDTH + 6,
    right: 44,
    alignItems: 'center',
  },
  trackLabel: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 12.5,
    color: '#FFFFFF',
    textShadowColor: '#14241B',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  flagBox: {
    position: 'absolute',
    right: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flagEmoji: {
    fontSize: 22,
  },
  thumb: {
    position: 'absolute',
    left: 6,
    width: THUMB_WIDTH,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  effectLeft: {
    position: 'absolute',
    left: -18,
    bottom: 8,
  },
});
