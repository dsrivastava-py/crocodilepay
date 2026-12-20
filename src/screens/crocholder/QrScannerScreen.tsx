import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../../components/AppHeader';
import { CountdownPill } from '../../components/CountdownPill';
import { FortunerSlider } from '../../components/animations/FortunerSlider';
import { NeoButton } from '../../components/NeoButton';
import { NeoCard } from '../../components/NeoCard';
import { useApp } from '../../context/AppContext';
import { RootStackParamList } from '../../navigation/RootNavigator';
import {
  createPaymentRequest,
  getUserProfileOnce,
  updatePaymentRequestStatus,
} from '../../services/firebase';
import { notifyCrocodileNewRequest } from '../../services/oneSignal';
import { FONTS, NEO_STYLE } from '../../theme/palettes';
import { ParsedUpiQr } from '../../types';
import { formatUsdMask, sanitizeAmountInput } from '../../utils/currency';
import { playCartoonFeedback } from '../../utils/soundEffects';
import { buildFinalUpiIntentUrl, parseUpiQrString } from '../../utils/upiParser';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const QUICK_CHIPS = [10, 20, 50, 100];

export const QrScannerScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const isFocused = useIsFocused();
  const { profile, theme, requests } = useApp();
  const [permission, requestPermission] = useCameraPermissions();

  const [torchOn, setTorchOn] = useState(false);
  const [scanErrorToast, setScanErrorToast] = useState<string | null>(null);
  const [parsedQr, setParsedQr] = useState<ParsedUpiQr | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);

  // Manual UPI ID Fallback Modal (for damaged/unscannable shop QRs)
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualVpa, setManualVpa] = useState('');
  const [manualMerchant, setManualMerchant] = useState('');

  // Nudge Crocodile cooldown (30s)
  const [nudgeCooldown, setNudgeCooldown] = useState(0);

  const scanLockRef = useRef(false);
  const jawScale = useSharedValue(1);
  const radarPulse = useSharedValue(1);

  const activeWaitingRequest = useMemo(
    () =>
      requests.find(
        (r) => r.status === 'PENDING' || r.status === 'PROCESSING'
      ) || null,
    [requests]
  );

  useEffect(() => {
    if (!parsedQr && !activeWaitingRequest && !manualModalOpen) {
      scanLockRef.current = false;
    }
  }, [parsedQr, activeWaitingRequest, manualModalOpen]);

  useEffect(() => {
    if (nudgeCooldown <= 0) return;
    const t = setInterval(() => {
      setNudgeCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [nudgeCooldown]);

  useEffect(() => {
    if (activeWaitingRequest) {
      radarPulse.value = withRepeat(
        withSequence(
          withTiming(1.12, { duration: 600, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.95, { duration: 600, easing: Easing.inOut(Easing.quad) })
        ),
        -1,
        true
      );
    }
  }, [activeWaitingRequest, radarPulse]);

  const jawAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: jawScale.value }],
  }));

  const radarAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: radarPulse.value }],
  }));

  const summary = useMemo(() => {
    let totalRequested = 0;
    let totalPaid = 0;
    for (const r of requests) {
      if (r.status === 'EXPIRED') continue;
      totalRequested += r.amount;
      if (r.status === 'PAID') totalPaid += r.amount;
    }
    return { totalRequested, totalPaid };
  }, [requests]);

  const isCameraActive =
    isFocused &&
    !parsedQr &&
    !manualModalOpen &&
    !activeWaitingRequest &&
    !!permission?.granted;

  const showToast = (msg: string) => {
    setScanErrorToast(msg);
    setTimeout(() => {
      setScanErrorToast(null);
      scanLockRef.current = false;
    }, 2200);
  };

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (scanLockRef.current || parsedQr || activeWaitingRequest) return;
    scanLockRef.current = true;

    const check = parseUpiQrString(result.data);
    if (!check.ok) {
      playCartoonFeedback('sad_hiss', profile?.sfxEnabled ?? true);
      showToast(check.error);
      return;
    }

    playCartoonFeedback('chomp', profile?.sfxEnabled ?? true);
    jawScale.value = withSequence(
      withTiming(0.84, { duration: 110 }),
      withTiming(1, { duration: 160 })
    );

    setParsedQr(check.data);
    setAmountInput(check.data.am ? String(check.data.am) : '');
    setComment(check.data.tn || '');
  };

  const handleManualSubmit = () => {
    const cleanVpa = manualVpa.trim();
    const cleanName = manualMerchant.trim() || 'Merchant';
    const syntheticUri = `upi://pay?pa=${encodeURIComponent(cleanVpa)}&pn=${encodeURIComponent(cleanName)}&cu=INR`;
    const check = parseUpiQrString(syntheticUri);
    if (!check.ok) {
      Alert.alert('Invalid UPI ID', check.error);
      return;
    }
    setManualModalOpen(false);
    setManualVpa('');
    setManualMerchant('');
    setParsedQr(check.data);
    setAmountInput('');
    setComment('');
  };

  const handleAddChip = (delta: number) => {
    playCartoonFeedback('tap', profile?.sfxEnabled ?? true);
    const current = Number(amountInput) || 0;
    setAmountInput(String(current + delta));
  };

  const handleDispatchRequest = async () => {
    if (!profile || sending || activeWaitingRequest) return;
    if (!profile.pairedCrocodileUid) {
      Alert.alert(
        'Not Paired Yet!',
        'Ask the designated Crocodile to sign in & verify their email once so auto-pairing activates.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Open Profile',
            onPress: () => navigation.navigate('ProfileModal'),
          },
        ]
      );
      return;
    }

    if (!parsedQr) return;
    const numericAmount = Number(amountInput);
    if (!Number.isFinite(numericAmount) || numericAmount < 1) {
      Alert.alert('Invalid Amount', 'Please enter an amount of at least $1.');
      return;
    }

    setSending(true);
    try {
      const finalUpiIntentUrl = buildFinalUpiIntentUrl(
        parsedQr,
        numericAmount,
        comment
      );

      const crocProfile = await getUserProfileOnce(
        profile.pairedCrocodileUid
      ).catch(() => null);

      const created = await createPaymentRequest({
        crocHolder: profile,
        crocodileUid: profile.pairedCrocodileUid,
        crocodileName:
          crocProfile?.displayName || profile.pairedCrocodileName || 'Crocodile',
        merchantDetails: {
          upiId: parsedQr.pa,
          merchantName: parsedQr.pn,
          merchantCode: parsedQr.mc,
          rawQrString: parsedQr.rawQrString,
          finalUpiIntentUrl,
        },
        amount: numericAmount,
        comment,
      });

      await notifyCrocodileNewRequest(created, crocProfile?.oneSignalPlayerId);

      setParsedQr(null);
      setAmountInput('');
      setComment('');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not dispatch request.';
      Alert.alert('Dispatch Error', msg);
    } finally {
      setSending(false);
    }
  };

  const handleNudgeCrocodile = async () => {
    if (!activeWaitingRequest || nudgeCooldown > 0) return;
    playCartoonFeedback('chomp', profile?.sfxEnabled ?? true);
    setNudgeCooldown(30);
    const crocProfile = await getUserProfileOnce(
      activeWaitingRequest.crocodileUid
    ).catch(() => null);
    await notifyCrocodileNewRequest(
      activeWaitingRequest,
      crocProfile?.oneSignalPlayerId
    );
    Alert.alert(
      'Crocodile Nudged! 🔔',
      `Sent another push alert to ${activeWaitingRequest.crocodileName}.`
    );
  };

  const handleCancelWaiting = async () => {
    if (!activeWaitingRequest) return;
    await updatePaymentRequestStatus(
      activeWaitingRequest.requestId,
      'UNPAID_CANCELLED'
    );
  };

  const numericAmount = Number(amountInput) || 0;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.canvas }]}
      edges={['top']}
    >
      <AppHeader
        title="QR Chomp Scan"
        subtitle={
          profile?.pairedCrocodileName
            ? `Auto-Linked to 🐊 ${profile.pairedCrocodileName}`
            : 'Waiting for Crocodile to sign in...'
        }
        onPressProfile={() => navigation.navigate('ProfileModal')}
      />

      <View style={styles.miniBarWrap}>
        <NeoCard backgroundColor={theme.surface} style={styles.miniBar}>
          <View style={styles.miniLeft}>
            <View>
              <Text style={[styles.miniLabel, { color: theme.mutedInk }]}>
                REQUESTED
              </Text>
              <Text style={[styles.miniVal, { color: theme.ink }]}>
                {formatUsdMask(summary.totalRequested)}
              </Text>
            </View>
            <View style={styles.miniDivider} />
            <View>
              <Text style={[styles.miniLabel, { color: theme.mutedInk }]}>
                APPROVED & PAID
              </Text>
              <Text style={[styles.miniVal, { color: '#27AE60' }]}>
                {formatUsdMask(summary.totalPaid)}
              </Text>
            </View>
          </View>
          <NeoButton
            label="History"
            variant="warning"
            compact
            onPress={() => navigation.navigate('HolderActivity')}
          />
        </NeoCard>
      </View>

      {activeWaitingRequest ? (
        <View style={styles.radarContainer}>
          <NeoCard backgroundColor={theme.surface} style={styles.radarCard}>
            <Animated.View style={[styles.radarCircle, radarAnimStyle]}>
              <Text style={styles.radarEmoji}>🐊</Text>
            </Animated.View>
            <CountdownPill expiresAt={activeWaitingRequest.timestamps.expiresAt} />
            <Text style={[styles.radarTitle, { color: theme.ink }]}>
              {activeWaitingRequest.status === 'PROCESSING'
                ? 'Crocodile Entering UPI PIN...'
                : 'Waiting for Crocodile Chomp...'}
            </Text>
            <Text style={styles.radarAmount}>
              {formatUsdMask(activeWaitingRequest.amount)}
            </Text>
            <Text style={[styles.radarMerchant, { color: theme.ink }]}>
              {activeWaitingRequest.merchantDetails.merchantName}
            </Text>
            <Text style={[styles.radarComment, { color: theme.mutedInk }]}>
              “{activeWaitingRequest.comment}”
            </Text>
            {activeWaitingRequest.status === 'PENDING' && (
              <View style={{ marginTop: 18, width: '100%', gap: 10 }}>
                <NeoButton
                  label={
                    nudgeCooldown > 0
                      ? `Nudge Crocodile (${nudgeCooldown}s)`
                      : 'Nudge Crocodile 🔔'
                  }
                  variant="warning"
                  disabled={nudgeCooldown > 0}
                  onPress={handleNudgeCrocodile}
                />
                <NeoButton
                  label="Cancel Request"
                  variant="alert"
                  onPress={handleCancelWaiting}
                />
              </View>
            )}
          </NeoCard>
        </View>
      ) : (
        <View style={styles.cameraStage}>
          {!permission?.granted ? (
            <NeoCard backgroundColor={theme.surface} style={styles.permCard}>
              <Text style={[styles.permTitle, { color: theme.ink }]}>
                📷 Camera Needed to Chomp QRs
              </Text>
              <Text style={[styles.permBody, { color: theme.mutedInk }]}>
                Allow camera access to scan merchant UPI QRs, or enter a
                merchant UPI ID manually below.
              </Text>
              <View style={{ marginTop: 14, gap: 10 }}>
                <NeoButton
                  label="Grant Camera Access"
                  variant="primary"
                  onPress={() => requestPermission()}
                />
                <NeoButton
                  label="⌨️ Enter UPI ID Manually"
                  variant="warning"
                  compact
                  onPress={() => setManualModalOpen(true)}
                />
              </View>
            </NeoCard>
          ) : (
            <View style={[styles.viewfinderBox, { borderColor: theme.ink }]}>
              {isCameraActive && (
                <CameraView
                  style={StyleSheet.absoluteFill}
                  facing="back"
                  enableTorch={torchOn}
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={handleBarcodeScanned}
                />
              )}

              <View style={styles.overlayCenter} pointerEvents="none">
                <Animated.View style={[styles.jawFrame, jawAnimStyle]}>
                  <View style={[styles.corner, styles.cTL]} />
                  <View style={[styles.corner, styles.cTR]} />
                  <View style={[styles.corner, styles.cBL]} />
                  <View style={[styles.corner, styles.cBR]} />
                </Animated.View>
                <View style={styles.scanHintPill}>
                  <Text style={styles.scanHintText}>
                    Point at any Merchant UPI QR
                  </Text>
                </View>
              </View>

              <View style={styles.cameraControls}>
                <Pressable
                  onPress={() => {
                    playCartoonFeedback('tap', profile?.sfxEnabled ?? true);
                    setTorchOn((t) => !t);
                  }}
                  style={[
                    styles.torchBtn,
                    {
                      backgroundColor: torchOn ? '#F1C40F' : '#FFFFFF',
                      borderColor: '#14241B',
                    },
                  ]}
                >
                  <Text style={styles.torchText}>
                    {torchOn ? '🔦 High Beams ON' : '🔦 Headlights'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setManualModalOpen(true)}
                  style={[
                    styles.torchBtn,
                    { backgroundColor: '#EBF7EE', borderColor: '#14241B' },
                  ]}
                >
                  <Text style={styles.torchText}>⌨️ Enter UPI ID</Text>
                </Pressable>
              </View>

              {scanErrorToast && (
                <View style={styles.toast}>
                  <Text style={styles.toastText}>🐊 {scanErrorToast}</Text>
                </View>
              )}
            </View>
          )}
        </View>
      )}

      {/* Manual UPI ID Entry Modal (for scratched/damaged shop QRs) */}
      <Modal
        visible={manualModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setManualModalOpen(false)}
      >
        <View style={styles.manualBackdrop}>
          <View style={{ width: '100%' }}>
            <NeoCard backgroundColor={theme.surface}>
              <Text style={[styles.sheetTitle, { color: theme.ink }]}>
                ⌨️ Manual UPI Entry
              </Text>
              <Text style={[styles.manualSub, { color: theme.mutedInk }]}>
                QR damaged or won’t scan? Enter the merchant’s UPI ID directly.
              </Text>
              <Text style={[styles.inputLabel, { color: theme.ink }]}>
                Merchant UPI ID (VPA)
              </Text>
              <TextInput
                value={manualVpa}
                onChangeText={setManualVpa}
                placeholder="e.g. shopname@okaxis"
                placeholderTextColor={theme.mutedInk}
                autoCapitalize="none"
                style={[
                  styles.commentInput,
                  {
                    backgroundColor: theme.canvas,
                    borderColor: theme.ink,
                    color: theme.ink,
                    marginBottom: 10,
                  },
                ]}
              />
              <Text style={[styles.inputLabel, { color: theme.ink }]}>
                Merchant Name (Optional)
              </Text>
              <TextInput
                value={manualMerchant}
                onChangeText={setManualMerchant}
                placeholder="e.g. Chai Point Corner"
                placeholderTextColor={theme.mutedInk}
                style={[
                  styles.commentInput,
                  {
                    backgroundColor: theme.canvas,
                    borderColor: theme.ink,
                    color: theme.ink,
                    marginBottom: 14,
                  },
                ]}
              />
              <View style={{ gap: 10 }}>
                <NeoButton
                  label="Continue to Amount →"
                  variant="primary"
                  onPress={handleManualSubmit}
                />
                <NeoButton
                  label="Cancel"
                  variant="surface"
                  compact
                  onPress={() => setManualModalOpen(false)}
                />
              </View>
            </NeoCard>
          </View>
        </View>
      </Modal>

      {/* Request Composer Bottom Sheet */}
      <Modal
        visible={!!parsedQr}
        transparent
        animationType="slide"
        onRequestClose={() => setParsedQr(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetBackdrop}
        >
          <View
            style={[
              styles.sheet,
              { backgroundColor: theme.surface, borderColor: theme.ink },
            ]}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.sheetHeader}>
                <Text style={[styles.sheetTitle, { color: theme.ink }]}>
                  🐊 Chomp Request
                </Text>
                <Pressable onPress={() => setParsedQr(null)}>
                  <Text style={styles.closeBtn}>✕</Text>
                </Pressable>
              </View>

              <View
                style={[
                  styles.merchantSticker,
                  { backgroundColor: theme.surfaceAlt, borderColor: theme.ink },
                ]}
              >
                <Text style={[styles.merchantName, { color: theme.ink }]}>
                  {parsedQr?.pn}
                </Text>
                <Text style={[styles.merchantUpi, { color: theme.mutedInk }]}>
                  {parsedQr?.pa}
                </Text>
              </View>

              <Text style={[styles.inputLabel, { color: theme.ink }]}>
                Amount (Shown as $ • Paid in exact INR)
              </Text>
              <View
                style={[
                  styles.amountBox,
                  { backgroundColor: theme.canvas, borderColor: theme.ink },
                ]}
              >
                <Text style={[styles.dollarPrefix, { color: theme.primary }]}>
                  $
                </Text>
                <TextInput
                  value={amountInput}
                  onChangeText={(txt) =>
                    setAmountInput(sanitizeAmountInput(txt))
                  }
                  placeholder="0"
                  placeholderTextColor={theme.mutedInk}
                  keyboardType="decimal-pad"
                  style={[styles.amountInput, { color: theme.ink }]}
                />
              </View>

              {numericAmount > 2000 && (
                <Text style={styles.limitWarn}>
                  ⚠️ Above $2,000: Some UPI apps cap deep-link intent transfers at
                  ₹2,000 for unverified static QRs.
                </Text>
              )}

              <View style={styles.chipRow}>
                {QUICK_CHIPS.map((chip) => (
                  <Pressable
                    key={chip}
                    onPress={() => handleAddChip(chip)}
                    style={[
                      styles.chip,
                      { backgroundColor: theme.warning, borderColor: theme.ink },
                    ]}
                  >
                    <Text style={styles.chipText}>+${chip}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.inputLabel, { color: theme.ink }]}>
                Comment / Note
              </Text>
              <TextInput
                value={comment}
                onChangeText={setComment}
                placeholder="e.g., Chai & samosa, Cold coffee..."
                placeholderTextColor={theme.mutedInk}
                style={[
                  styles.commentInput,
                  {
                    backgroundColor: theme.canvas,
                    borderColor: theme.ink,
                    color: theme.ink,
                  },
                ]}
              />

              <View style={{ marginTop: 16 }}>
                <FortunerSlider
                  label="Slide Fortuner to Request"
                  disabled={sending}
                  onComplete={handleDispatchRequest}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  miniBarWrap: {
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  miniBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  miniLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  miniLabel: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 9.5,
  },
  miniVal: {
    fontFamily: FONTS.display,
    fontSize: 20,
  },
  miniDivider: {
    width: 2,
    height: 28,
    backgroundColor: '#14241B',
    opacity: 0.2,
  },
  cameraStage: {
    flex: 1,
    paddingHorizontal: 18,
    paddingBottom: 110,
  },
  permCard: { marginTop: 24 },
  permTitle: {
    fontFamily: FONTS.display,
    fontSize: 22,
    marginBottom: 8,
  },
  permBody: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 20,
  },
  viewfinderBox: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 3,
    overflow: 'hidden',
    backgroundColor: '#0F1419',
    position: 'relative',
  },
  overlayCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jawFrame: {
    width: 230,
    height: 230,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderColor: '#2ECC71',
  },
  cTL: { top: 0, left: 0, borderTopWidth: 6, borderLeftWidth: 6, borderTopLeftRadius: 16 },
  cTR: { top: 0, right: 0, borderTopWidth: 6, borderRightWidth: 6, borderTopRightRadius: 16 },
  cBL: { bottom: 0, left: 0, borderBottomWidth: 6, borderLeftWidth: 6, borderBottomLeftRadius: 16 },
  cBR: { bottom: 0, right: 0, borderBottomWidth: 6, borderRightWidth: 6, borderBottomRightRadius: 16 },
  scanHintPill: {
    marginTop: 18,
    backgroundColor: 'rgba(20, 36, 27, 0.82)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1.5,
    borderColor: '#2ECC71',
  },
  scanHintText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  cameraControls: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  torchBtn: {
    borderWidth: 2.5,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  torchText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 12,
    color: '#14241B',
  },
  toast: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    backgroundColor: '#FF5E57',
    borderWidth: 2.5,
    borderColor: '#14241B',
    borderRadius: 14,
    padding: 10,
  },
  toastText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12.5,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  radarContainer: {
    flex: 1,
    paddingHorizontal: 18,
    justifyContent: 'center',
    paddingBottom: 100,
  },
  radarCard: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  radarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#D8F1DF',
    borderWidth: 3,
    borderColor: '#14241B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  radarEmoji: { fontSize: 40 },
  radarTitle: {
    fontFamily: FONTS.display,
    fontSize: 20,
    textAlign: 'center',
    marginTop: 8,
  },
  radarAmount: {
    fontFamily: FONTS.display,
    fontSize: 40,
    color: '#2ECC71',
    marginTop: 4,
  },
  radarMerchant: {
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
  },
  radarComment: {
    fontFamily: FONTS.body,
    fontSize: 13,
    marginTop: 4,
  },
  manualBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 20, 25, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  manualSub: {
    fontFamily: FONTS.body,
    fontSize: 13,
    marginBottom: 12,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 20, 25, 0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 3,
    borderBottomWidth: 0,
    padding: 20,
    maxHeight: '86%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sheetTitle: {
    fontFamily: FONTS.display,
    fontSize: 24,
  },
  closeBtn: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 22,
    color: '#FF5E57',
    padding: 4,
  },
  merchantSticker: {
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  merchantName: {
    fontFamily: FONTS.display,
    fontSize: 19,
  },
  merchantUpi: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
  },
  inputLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    marginBottom: 6,
  },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  dollarPrefix: {
    fontFamily: FONTS.display,
    fontSize: 34,
    marginRight: 6,
  },
  amountInput: {
    flex: 1,
    fontFamily: FONTS.display,
    fontSize: 34,
    paddingVertical: 4,
  },
  limitWarn: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11.5,
    color: '#D35400',
    marginTop: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 12,
  },
  chip: {
    flex: 1,
    borderWidth: 2,
    borderRadius: 999,
    paddingVertical: 7,
    alignItems: 'center',
  },
  chipText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 13,
    color: '#14241B',
  },
  commentInput: {
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: FONTS.body,
    fontSize: 14,
  },
});
