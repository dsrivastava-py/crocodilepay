import React, { useEffect } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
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
import { useApp } from '../../context/AppContext';
import { FONTS, NEO_STYLE } from '../../theme/palettes';
import { formatUsdMask } from '../../utils/currency';
import { NeoButton } from '../NeoButton';
import { NeoCard } from '../NeoCard';

/**
 * Signature Animation C:
 * - Victory Chomp Dance (PAID): Two crocodiles in Hawaiian shirts dancing beside
 *   a bouncing Fortuner flashing high beams amidst raining `$` bills.
 * - Cancelled / Failed (UNPAID_CANCELLED / UNPAID_FAILED): Tiny crocodile peeking
 *   from behind a bush holding a "NO CHOMP TODAY" sign beside a deflated tire.
 */
export const PaymentOutcomeModal: React.FC = () => {
  const { celebration, dismissCelebration, theme } = useApp();

  const danceBounce = useSharedValue(0);
  const rainY = useSharedValue(-40);
  const beamFlash = useSharedValue(0.35);
  const tireSquish = useSharedValue(1);

  useEffect(() => {
    if (!celebration) return;

    danceBounce.value = withRepeat(
      withSequence(
        withTiming(-12, { duration: 240, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 240, easing: Easing.in(Easing.quad) })
      ),
      -1,
      false
    );

    rainY.value = withRepeat(
      withTiming(160, { duration: 1500, easing: Easing.linear }),
      -1,
      false
    );

    beamFlash.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 200 }),
        withTiming(0.25, { duration: 200 })
      ),
      -1,
      false
    );

    tireSquish.value = withSequence(
      withTiming(1, { duration: 150 }),
      withTiming(0.58, { duration: 600, easing: Easing.out(Easing.bounce) })
    );
  }, [celebration, danceBounce, rainY, beamFlash, tireSquish]);

  const dancerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: danceBounce.value }],
  }));

  const rainStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: rainY.value }],
  }));

  const beamStyle = useAnimatedStyle(() => ({
    opacity: beamFlash.value,
  }));

  const deflatedTireStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: tireSquish.value }],
  }));

  if (!celebration) return null;

  const isSuccess = celebration.type === 'PAID';

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.modalWrap}>
          <NeoCard
            backgroundColor={isSuccess ? '#EBF7EE' : '#FFF4F3'}
            style={styles.card}
          >
            {isSuccess ? (
              <View style={styles.stage}>
                {/* Raining $ bills */}
                <Animated.View
                  style={[styles.rainLayer, rainStyle]}
                  pointerEvents="none"
                >
                  <Text style={styles.bill}>💵 $ 💵 $ 💵</Text>
                </Animated.View>

                {/* High Beam Glow */}
                <Animated.View style={[styles.beamGlow, beamStyle]} />

                {/* Two Hawaiian-shirt Crocs + Bouncing Fortuner */}
                <Animated.View style={dancerStyle}>
                  <Svg width={250} height={140} viewBox="0 0 250 140">
                    {/* Left Hawaiian Croc */}
                    <Ellipse cx="44" cy="96" rx="22" ry="26" fill="#FF5E57" stroke="#14241B" strokeWidth="3" />
                    <Circle cx="36" cy="92" r="4" fill="#F1C40F" />
                    <Circle cx="52" cy="100" r="4" fill="#2ECC71" />
                    <Ellipse cx="44" cy="58" rx="20" ry="15" fill="#2ECC71" stroke="#14241B" strokeWidth="3" />
                    <Circle cx="38" cy="52" r="3" fill="#14241B" />
                    <Circle cx="50" cy="52" r="3" fill="#14241B" />
                    <Path d="M34 62 Q44 68 54 62" stroke="#14241B" strokeWidth="2.5" fill="none" />

                    {/* Center Happy Fortuner */}
                    <Rect x="86" y="54" width="78" height="44" rx="10" fill="#F8FAF9" stroke="#14241B" strokeWidth="3.5" />
                    <Rect x="98" y="34" width="54" height="24" rx="7" fill="#2C3E50" stroke="#14241B" strokeWidth="3.5" />
                    <Rect x="92" y="66" width="16" height="10" rx="3" fill="#00E5FF" stroke="#14241B" strokeWidth="2" />
                    <Rect x="142" y="66" width="16" height="10" rx="3" fill="#00E5FF" stroke="#14241B" strokeWidth="2" />
                    <Path d="M110 82 Q125 94 140 82" stroke="#14241B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                    <Rect x="94" y="96" width="16" height="16" rx="4" fill="#14241B" />
                    <Rect x="140" y="96" width="16" height="16" rx="4" fill="#14241B" />

                    {/* Right Hawaiian Croc */}
                    <Ellipse cx="206" cy="96" rx="22" ry="26" fill="#3498DB" stroke="#14241B" strokeWidth="3" />
                    <Circle cx="198" cy="92" r="4" fill="#F1C40F" />
                    <Circle cx="214" cy="100" r="4" fill="#FF5E57" />
                    <Ellipse cx="206" cy="58" rx="20" ry="15" fill="#2ECC71" stroke="#14241B" strokeWidth="3" />
                    <Circle cx="200" cy="52" r="3" fill="#14241B" />
                    <Circle cx="212" cy="52" r="3" fill="#14241B" />
                    <Path d="M196 62 Q206 68 216 62" stroke="#14241B" strokeWidth="2.5" fill="none" />
                  </Svg>
                </Animated.View>
              </View>
            ) : (
              <View style={styles.stage}>
                <Svg width={240} height={136} viewBox="0 0 240 136">
                  {/* Bush */}
                  <Circle cx="60" cy="98" r="28" fill="#1E8449" stroke="#14241B" strokeWidth="3" />
                  <Circle cx="92" cy="102" r="24" fill="#27AE60" stroke="#14241B" strokeWidth="3" />
                  {/* Peeking Tiny Croc Eyes */}
                  <Circle cx="66" cy="74" r="9" fill="#2ECC71" stroke="#14241B" strokeWidth="2.5" />
                  <Circle cx="84" cy="74" r="9" fill="#2ECC71" stroke="#14241B" strokeWidth="2.5" />
                  <Circle cx="66" cy="74" r="3" fill="#14241B" />
                  <Circle cx="84" cy="74" r="3" fill="#14241B" />

                  {/* Cardboard Sign */}
                  <Rect x="108" y="28" width="114" height="54" rx="8" fill="#E6C999" stroke="#14241B" strokeWidth="3" />
                  <Rect x="160" y="82" width="8" height="36" fill="#8B623D" stroke="#14241B" strokeWidth="2.5" />
                  <Polygon points="108,55 96,60 108,65" fill="#2ECC71" stroke="#14241B" strokeWidth="2" />
                </Svg>
                <View style={styles.signTextBox}>
                  <Text style={styles.signText}>NO CHOMP</Text>
                  <Text style={styles.signText}>TODAY</Text>
                </View>

                {/* Deflating tire badge */}
                <Animated.View style={[styles.flatTirePill, deflatedTireStyle]}>
                  <Text style={styles.flatTireText}>🛞 PSSSSSHH... TIRE FLAT</Text>
                </Animated.View>
              </View>
            )}

            <Text style={styles.heading}>
              {isSuccess
                ? 'VICTORY CHOMP! 🎉'
                : celebration.type === 'FAILED'
                ? 'PAYMENT FAILED ⚠️'
                : 'NO CHOMP TODAY 🛑'}
            </Text>

            <Text style={styles.amount}>{formatUsdMask(celebration.amount)}</Text>
            <Text style={styles.merchant}>{celebration.merchantName}</Text>

            {celebration.subtitle ? (
              <Text style={styles.subtitle}>{celebration.subtitle}</Text>
            ) : null}

            {celebration.txnId ? (
              <View style={styles.txnPill}>
                <Text style={styles.txnText}>UPI REF: {celebration.txnId}</Text>
              </View>
            ) : null}

            <View style={{ marginTop: 18, width: '100%' }}>
              <NeoButton
                label={isSuccess ? 'Awesome! Back to Swamp' : 'Got It'}
                variant={isSuccess ? 'primary' : 'alert'}
                onPress={dismissCelebration}
              />
            </View>
          </NeoCard>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 20, 25, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalWrap: {
    width: '100%',
    maxWidth: 380,
  },
  card: {
    alignItems: 'center',
    paddingVertical: 22,
    paddingHorizontal: 18,
  },
  stage: {
    width: '100%',
    height: 155,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  rainLayer: {
    position: 'absolute',
    top: 0,
  },
  bill: {
    fontSize: 22,
    letterSpacing: 8,
  },
  beamGlow: {
    position: 'absolute',
    top: 26,
    width: 170,
    height: 70,
    borderRadius: 40,
    backgroundColor: '#00E5FF',
  },
  signTextBox: {
    position: 'absolute',
    top: 44,
    right: 44,
    alignItems: 'center',
  },
  signText: {
    fontFamily: FONTS.display,
    fontSize: 13,
    color: '#14241B',
    lineHeight: 15,
  },
  flatTirePill: {
    position: 'absolute',
    bottom: 4,
    backgroundColor: '#FF5E57',
    borderWidth: 2,
    borderColor: '#14241B',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  flatTireText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 10,
    color: '#FFFFFF',
  },
  heading: {
    fontFamily: FONTS.display,
    fontSize: 24,
    color: '#14241B',
    marginTop: 8,
  },
  amount: {
    fontFamily: FONTS.display,
    fontSize: 40,
    color: '#2ECC71',
    marginTop: 2,
  },
  merchant: {
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
    color: '#14241B',
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: '#4A6355',
    textAlign: 'center',
    marginTop: 4,
  },
  txnPill: {
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: NEO_STYLE.borderWidth,
    borderColor: '#14241B',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  txnText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 11,
    color: '#14241B',
  },
});
