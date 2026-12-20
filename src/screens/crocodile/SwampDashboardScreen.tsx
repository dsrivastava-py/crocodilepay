import React, { useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../../components/AppHeader';
import { AvatarSvg } from '../../components/AvatarSvg';
import { CountdownPill } from '../../components/CountdownPill';
import { FortunerSlider } from '../../components/animations/FortunerSlider';
import { NeoButton } from '../../components/NeoButton';
import { NeoCard } from '../../components/NeoCard';
import { StatusBadge } from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';
import {
  getUserProfileOnce,
  markRequestPaidManually,
  updatePaymentRequestStatus,
} from '../../services/firebase';
import { notifyCrocHolderStatusUpdate } from '../../services/oneSignal';
import { executeUpiPaymentIntent } from '../../services/upiLauncher';
import { FONTS, NEO_STYLE } from '../../theme/palettes';
import { PaymentRequest, UserProfile } from '../../types';
import { formatUsdMask } from '../../utils/currency';
import { playCartoonFeedback } from '../../utils/soundEffects';
import { RootStackParamList } from '../../navigation/RootNavigator';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export const SwampDashboardScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const {
    profile,
    theme,
    requests,
    pairedHolders,
    deepLinkRequestId,
    clearDeepLinkRequestId,
  } = useApp();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const metrics = useMemo(() => {
    let totalRequested = 0;
    let totalPaid = 0;
    let totalRemaining = 0;

    for (const r of requests) {
      if (r.status === 'EXPIRED') continue;
      totalRequested += r.amount;
      if (r.status === 'PAID') {
        totalPaid += r.amount;
      } else if (
        r.status === 'PENDING' ||
        r.status === 'PROCESSING' ||
        r.status === 'BANK_PENDING'
      ) {
        totalRemaining += r.amount;
      }
    }

    const denominator = totalPaid + totalRemaining;
    const paidPct = denominator > 0 ? Math.round((totalPaid / denominator) * 100) : 0;

    return { totalRequested, totalPaid, totalRemaining, paidPct };
  }, [requests]);

  const pendingRequests = useMemo(() => {
    const active = requests.filter(
      (r) =>
        r.status === 'PENDING' ||
        r.status === 'PROCESSING' ||
        r.status === 'BANK_PENDING'
    );
    if (!deepLinkRequestId) return active;
    return [...active].sort((a, b) => {
      if (a.requestId === deepLinkRequestId) return -1;
      if (b.requestId === deepLinkRequestId) return 1;
      return 0;
    });
  }, [requests, deepLinkRequestId]);

  const holderSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        uid: string;
        name: string;
        avatarId: UserProfile['avatarId'];
        tagline: string;
        paid: number;
        remaining: number;
        pendingCount: number;
        totalCount: number;
      }
    >();

    for (const h of pairedHolders) {
      map.set(h.uid, {
        uid: h.uid,
        name: h.displayName,
        avatarId: h.avatarId,
        tagline: h.tagline,
        paid: 0,
        remaining: 0,
        pendingCount: 0,
        totalCount: 0,
      });
    }

    for (const r of requests) {
      const existing = map.get(r.crocHolderUid) || {
        uid: r.crocHolderUid,
        name: r.crocHolderName,
        avatarId: 'baby_croc' as const,
        tagline: 'Croc Holder',
        paid: 0,
        remaining: 0,
        pendingCount: 0,
        totalCount: 0,
      };
      existing.totalCount += 1;
      if (r.status === 'PAID') {
        existing.paid += r.amount;
      } else if (
        r.status === 'PENDING' ||
        r.status === 'PROCESSING' ||
        r.status === 'BANK_PENDING'
      ) {
        existing.remaining += r.amount;
        existing.pendingCount += 1;
      }
      map.set(r.crocHolderUid, existing);
    }

    return Array.from(map.values()).sort(
      (a, b) => b.pendingCount - a.pendingCount || b.remaining - a.remaining
    );
  }, [pairedHolders, requests]);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  };

  const handleShareStatement = async () => {
    playCartoonFeedback('tap', profile?.sfxEnabled ?? true);
    const lines = [
      `🐊 Crocodile Pay — Swamp Statement (${new Date().toLocaleDateString()})`,
      `Total Pool: ${formatUsdMask(metrics.totalRequested)}`,
      `Paid: ${formatUsdMask(metrics.totalPaid)} | Remaining: ${formatUsdMask(metrics.totalRemaining)}`,
      '',
      'Per Croc Holder:',
      ...holderSummaries.map(
        (h) =>
          `• ${h.name}: ${formatUsdMask(h.paid)} Paid | ${formatUsdMask(h.remaining)} Remaining`
      ),
    ];
    await Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  const handlePayRequest = async (req: PaymentRequest) => {
    setBusyId(req.requestId);
    if (deepLinkRequestId === req.requestId) {
      clearDeepLinkRequestId();
    }
    try {
      const outcome = await executeUpiPaymentIntent(req);
      if (outcome.errorMessage) {
        Alert.alert('UPI Launch Notice', outcome.errorMessage);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDecline = async (req: PaymentRequest) => {
    setBusyId(req.requestId);
    if (deepLinkRequestId === req.requestId) {
      clearDeepLinkRequestId();
    }
    try {
      await updatePaymentRequestStatus(req.requestId, 'UNPAID_CANCELLED');
      const holder = await getUserProfileOnce(req.crocHolderUid).catch(() => null);
      await notifyCrocHolderStatusUpdate(
        req,
        'UNPAID_CANCELLED',
        holder?.oneSignalPlayerId
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleManualPaid = (req: PaymentRequest) => {
    Alert.alert(
      'Mark Paid Manually?',
      `Confirm that ${formatUsdMask(req.amount)} was already debited to ${req.merchantDetails.merchantName}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Mark PAID',
          onPress: async () => {
            await markRequestPaidManually(req.requestId);
            if (deepLinkRequestId === req.requestId) {
              clearDeepLinkRequestId();
            }
            const holder = await getUserProfileOnce(req.crocHolderUid).catch(
              () => null
            );
            await notifyCrocHolderStatusUpdate(
              req,
              'PAID',
              holder?.oneSignalPlayerId
            );
          },
        },
      ]
    );
  };

  const handleCopyCode = async () => {
    if (!profile?.pairingCode) return;
    await Clipboard.setStringAsync(profile.pairingCode);
    playCartoonFeedback('chomp', profile.sfxEnabled);
    Alert.alert(
      'Pairing Code Copied!',
      `Backup Pairing Code "${profile.pairingCode}" copied (new Croc Holders also auto-pair automatically).`
    );
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.canvas }]}
      edges={['top']}
    >
      <AppHeader
        title="Swamp Command"
        subtitle={`Hi ${profile?.displayName || 'Crocodile'} • Code: ${profile?.pairingCode || '------'}`}
        onPressProfile={() => navigation.navigate('ProfileModal')}
      />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.primary}
          />
        }
      >
        <NeoCard backgroundColor={theme.surface} style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={[styles.eyebrow, { color: theme.mutedInk }]}>
                TOTAL REQUESTED POOL
              </Text>
              <Text style={[styles.heroAmount, { color: theme.ink }]}>
                {formatUsdMask(metrics.totalRequested)}
              </Text>
            </View>
            <Pressable
              onPress={handleCopyCode}
              style={[
                styles.codeChip,
                { backgroundColor: theme.surfaceAlt, borderColor: theme.ink },
              ]}
            >
              <Text style={[styles.codeChipLabel, { color: theme.mutedInk }]}>
                PAIR CODE
              </Text>
              <Text style={[styles.codeChipVal, { color: theme.ink }]}>
                {profile?.pairingCode || '------'} 📋
              </Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.splitBar,
              { borderColor: theme.ink, backgroundColor: theme.warning },
            ]}
          >
            <View
              style={[
                styles.splitPaidFill,
                {
                  width: `${metrics.paidPct}%`,
                  backgroundColor: theme.primary,
                },
              ]}
            />
          </View>

          <View style={styles.bifurcationRow}>
            <View
              style={[
                styles.metricPill,
                { backgroundColor: '#D8F1DF', borderColor: theme.ink },
              ]}
            >
              <Text style={styles.metricTitle}>🐊 PAID</Text>
              <Text style={styles.metricValue}>
                {formatUsdMask(metrics.totalPaid)}
              </Text>
            </View>
            <View
              style={[
                styles.metricPill,
                { backgroundColor: '#FEF3C7', borderColor: theme.ink },
              ]}
            >
              <Text style={styles.metricTitle}>🚙 REMAINING</Text>
              <Text style={styles.metricValue}>
                {formatUsdMask(metrics.totalRemaining)}
              </Text>
            </View>
          </View>

          {holderSummaries.length > 0 && (
            <View style={{ marginTop: 12 }}>
              <NeoButton
                label="Share Swamp Statement 📊"
                variant="surface"
                compact
                onPress={handleShareStatement}
              />
            </View>
          )}
        </NeoCard>

        {pendingRequests.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.ink }]}>
              ⚡ LIVE INCOMING ({pendingRequests.length})
            </Text>
            {pendingRequests.slice(0, 3).map((req) => {
              const isHighlighted = deepLinkRequestId === req.requestId;
              return (
                <View key={req.requestId} style={{ marginBottom: 14 }}>
                  <NeoCard
                    backgroundColor={isHighlighted ? '#D8F1DF' : '#FFFBEB'}
                  >
                    <View style={styles.topTagRow}>
                      {isHighlighted ? (
                        <Text style={styles.highlightBadge}>
                          🔔 OPENED FROM NOTIFICATION
                        </Text>
                      ) : (
                        <View />
                      )}
                      {req.status === 'PENDING' && (
                        <CountdownPill expiresAt={req.timestamps.expiresAt} />
                      )}
                    </View>

                    <View style={styles.reqHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.reqFrom}>
                          From {req.crocHolderName}
                        </Text>
                        <Text style={styles.reqMerchant} numberOfLines={1}>
                          {req.merchantDetails.merchantName}
                        </Text>
                        <Text style={styles.reqUpi} numberOfLines={1}>
                          {req.merchantDetails.upiId}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.reqAmount}>
                          {formatUsdMask(req.amount)}
                        </Text>
                        <StatusBadge status={req.status} />
                      </View>
                    </View>

                    <View style={styles.commentBubble}>
                      <Text style={styles.commentText}>“{req.comment}”</Text>
                    </View>

                    <FortunerSlider
                      label={`Slide Fortuner to Pay ${formatUsdMask(req.amount)}`}
                      disabled={busyId === req.requestId}
                      onComplete={() => handlePayRequest(req)}
                    />

                    <View style={styles.reqFooterActions}>
                      <NeoButton
                        label="Decline"
                        variant="alert"
                        compact
                        disabled={busyId === req.requestId}
                        onPress={() => handleDecline(req)}
                        style={{ flex: 1 }}
                      />
                      <NeoButton
                        label="Mark Paid Manually"
                        variant="surface"
                        compact
                        disabled={busyId === req.requestId}
                        onPress={() => handleManualPaid(req)}
                        style={{ flex: 1.4 }}
                      />
                    </View>
                  </NeoCard>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.ink }]}>
            🐊 PAIRED CROC HOLDERS ({holderSummaries.length})
          </Text>

          {holderSummaries.length === 0 ? (
            <NeoCard backgroundColor={theme.surface}>
              <Text style={[styles.emptyTitle, { color: theme.ink }]}>
                No Croc Holders Joined Yet
              </Text>
              <Text style={[styles.emptyBody, { color: theme.mutedInk }]}>
                Share the Crocodile Pay APK with your group. Anyone who signs up
                and verifies their email auto-pairs directly to your Swamp
                Command Dashboard!
              </Text>
              <View style={{ marginTop: 12 }}>
                <NeoButton
                  label={`Copy Backup Code (${profile?.pairingCode || '------'})`}
                  variant="primary"
                  onPress={handleCopyCode}
                />
              </View>
            </NeoCard>
          ) : (
            <View style={styles.grid}>
              {holderSummaries.map((holder) => (
                <Pressable
                  key={holder.uid}
                  style={styles.gridItem}
                  onPress={() => {
                    playCartoonFeedback('tap', profile?.sfxEnabled ?? true);
                    navigation.navigate('HolderLedger', {
                      holderUid: holder.uid,
                      holderName: holder.name,
                      holderAvatarId: holder.avatarId,
                      holderTagline: holder.tagline,
                    });
                  }}
                >
                  <NeoCard backgroundColor={theme.surface} style={styles.holderCard}>
                    <View style={styles.holderTop}>
                      <AvatarSvg
                        avatarId={holder.avatarId}
                        size={44}
                        borderColor={theme.ink}
                      />
                      {holder.pendingCount > 0 && (
                        <View style={styles.pendingPill}>
                          <Text style={styles.pendingPillText}>
                            {holder.pendingCount} NEW
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text
                      style={[styles.holderName, { color: theme.ink }]}
                      numberOfLines={1}
                    >
                      {holder.name}
                    </Text>
                    <Text style={styles.holderPaid}>
                      {formatUsdMask(holder.paid)} Paid
                    </Text>
                    <Text style={styles.holderRem}>
                      {formatUsdMask(holder.remaining)} Remaining
                    </Text>
                  </NeoCard>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 120,
  },
  heroCard: { padding: 18 },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  eyebrow: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  heroAmount: {
    fontFamily: FONTS.display,
    fontSize: 42,
    marginTop: 2,
  },
  codeChip: {
    borderWidth: 2,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  codeChipLabel: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 9,
  },
  codeChipVal: {
    fontFamily: FONTS.display,
    fontSize: 14,
  },
  splitBar: {
    height: 18,
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 14,
    marginBottom: 14,
  },
  splitPaidFill: {
    height: '100%',
    borderRightWidth: 2,
    borderRightColor: '#14241B',
  },
  bifurcationRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricPill: {
    flex: 1,
    borderWidth: 2,
    borderRadius: 14,
    padding: 10,
  },
  metricTitle: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 11,
    color: '#14241B',
  },
  metricValue: {
    fontFamily: FONTS.display,
    fontSize: 22,
    color: '#14241B',
    marginTop: 2,
  },
  section: { marginTop: 20 },
  sectionTitle: {
    fontFamily: FONTS.display,
    fontSize: 18,
    marginBottom: 10,
  },
  topTagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  highlightBadge: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 10.5,
    color: '#1E8449',
    letterSpacing: 0.6,
  },
  reqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  reqFrom: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 12,
    color: '#D35400',
    textTransform: 'uppercase',
  },
  reqMerchant: {
    fontFamily: FONTS.display,
    fontSize: 20,
    color: '#14241B',
  },
  reqUpi: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: '#4A6355',
  },
  reqAmount: {
    fontFamily: FONTS.display,
    fontSize: 26,
    color: '#14241B',
    marginBottom: 4,
  },
  commentBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#14241B',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  commentText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: '#14241B',
  },
  reqFooterActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  emptyTitle: {
    fontFamily: FONTS.display,
    fontSize: 18,
    marginBottom: 6,
  },
  emptyBody: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    lineHeight: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  gridItem: { width: '48%' },
  holderCard: { padding: 13 },
  holderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  pendingPill: {
    backgroundColor: '#FF5E57',
    borderWidth: 2,
    borderColor: '#14241B',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  pendingPillText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 9.5,
    color: '#FFFFFF',
  },
  holderName: {
    fontFamily: FONTS.display,
    fontSize: 17,
    marginBottom: 4,
  },
  holderPaid: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12.5,
    color: '#27AE60',
  },
  holderRem: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: '#D35400',
    marginTop: 2,
  },
});
