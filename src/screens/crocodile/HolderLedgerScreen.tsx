import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { AvatarSvg } from '../../components/AvatarSvg';
import { FortunerSlider } from '../../components/animations/FortunerSlider';
import { NeoButton } from '../../components/NeoButton';
import { NeoCard } from '../../components/NeoCard';
import { ReceiptModal } from '../../components/ReceiptModal';
import { StatusBadge } from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';
import { RootStackParamList } from '../../navigation/RootNavigator';
import {
  getUserProfileOnce,
  markRequestPaidManually,
  updatePaymentRequestStatus,
} from '../../services/firebase';
import { notifyCrocHolderStatusUpdate } from '../../services/oneSignal';
import { executeUpiPaymentIntent } from '../../services/upiLauncher';
import { FONTS, NEO_STYLE } from '../../theme/palettes';
import { PaymentRequest } from '../../types';
import { formatUsdMask } from '../../utils/currency';

type LedgerRoute = RouteProp<RootStackParamList, 'HolderLedger'>;
type FilterKey = 'ALL' | 'PENDING' | 'PAID' | 'CANCELLED';

export const HolderLedgerScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<LedgerRoute>();
  const { holderUid, holderName, holderAvatarId, holderTagline } = route.params;
  const { requests, theme } = useApp();
  const [filter, setFilter] = useState<FilterKey>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [receiptReq, setReceiptReq] = useState<PaymentRequest | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const holderRequests = useMemo(
    () => requests.filter((r) => r.crocHolderUid === holderUid),
    [requests, holderUid]
  );

  const stats = useMemo(() => {
    let paid = 0;
    let remaining = 0;
    for (const r of holderRequests) {
      if (r.status === 'PAID') paid += r.amount;
      else if (
        r.status === 'PENDING' ||
        r.status === 'PROCESSING' ||
        r.status === 'BANK_PENDING'
      ) {
        remaining += r.amount;
      }
    }
    return { paid, remaining };
  }, [holderRequests]);

  const filtered = useMemo(() => {
    return holderRequests.filter((r) => {
      if (filter === 'ALL') return true;
      if (filter === 'PENDING') {
        return (
          r.status === 'PENDING' ||
          r.status === 'PROCESSING' ||
          r.status === 'BANK_PENDING'
        );
      }
      if (filter === 'PAID') return r.status === 'PAID';
      return (
        r.status === 'UNPAID_CANCELLED' ||
        r.status === 'UNPAID_FAILED' ||
        r.status === 'EXPIRED'
      );
    });
  }, [holderRequests, filter]);

  const handlePay = async (req: PaymentRequest) => {
    setBusyId(req.requestId);
    try {
      const outcome = await executeUpiPaymentIntent(req);
      if (outcome.errorMessage) {
        Alert.alert('UPI Launch Notice', outcome.errorMessage);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleManualMarkPaid = async (req: PaymentRequest) => {
    await markRequestPaidManually(req.requestId);
    const holder = await getUserProfileOnce(req.crocHolderUid).catch(() => null);
    await notifyCrocHolderStatusUpdate(req, 'PAID', holder?.oneSignalPlayerId);
  };

  const handleDecline = async (req: PaymentRequest) => {
    await updatePaymentRequestStatus(req.requestId, 'UNPAID_CANCELLED');
    const holder = await getUserProfileOnce(req.crocHolderUid).catch(() => null);
    await notifyCrocHolderStatusUpdate(
      req,
      'UNPAID_CANCELLED',
      holder?.oneSignalPlayerId
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.canvas }]}>
      <View style={styles.topBar}>
        <NeoButton
          label="← Back"
          variant="surface"
          compact
          onPress={() => navigation.goBack()}
        />
        <Text style={[styles.screenTitle, { color: theme.ink }]}>
          Croc Ledger
        </Text>
        <View style={{ width: 68 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              setTimeout(() => setRefreshing(false), 500);
            }}
            tintColor={theme.primary}
          />
        }
      >
        <NeoCard backgroundColor={theme.surface}>
          <View style={styles.profileRow}>
            <AvatarSvg
              avatarId={holderAvatarId}
              size={58}
              borderColor={theme.ink}
            />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <Text style={[styles.name, { color: theme.ink }]}>
                {holderName}
              </Text>
              <Text style={[styles.tagline, { color: theme.mutedInk }]}>
                {holderTagline || 'Paired Croc Holder'}
              </Text>
            </View>
          </View>

          <View style={styles.meterRow}>
            <View
              style={[
                styles.meterBox,
                { backgroundColor: '#D8F1DF', borderColor: theme.ink },
              ]}
            >
              <Text style={styles.meterLabel}>PAID</Text>
              <Text style={styles.meterVal}>{formatUsdMask(stats.paid)}</Text>
            </View>
            <View
              style={[
                styles.meterBox,
                { backgroundColor: '#FEF3C7', borderColor: theme.ink },
              ]}
            >
              <Text style={styles.meterLabel}>REMAINING</Text>
              <Text style={styles.meterVal}>
                {formatUsdMask(stats.remaining)}
              </Text>
            </View>
          </View>
        </NeoCard>

        <View style={styles.filterRow}>
          {(['ALL', 'PENDING', 'PAID', 'CANCELLED'] as FilterKey[]).map(
            (key) => {
              const active = filter === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setFilter(key)}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: active ? theme.primary : theme.surface,
                      borderColor: theme.ink,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      { color: active ? '#14241B' : theme.ink },
                    ]}
                  >
                    {key}
                  </Text>
                </Pressable>
              );
            }
          )}
        </View>

        {filtered.length === 0 ? (
          <NeoCard backgroundColor={theme.surface}>
            <Text style={[styles.emptyText, { color: theme.mutedInk }]}>
              No transactions match this filter yet.
            </Text>
          </NeoCard>
        ) : (
          filtered.map((req) => (
            <Pressable
              key={req.requestId}
              onPress={() => setReceiptReq(req)}
              style={{ marginBottom: 14 }}
            >
              <NeoCard backgroundColor={theme.surface}>
                <View style={styles.txRow}>
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <Text
                      style={[styles.txMerchant, { color: theme.ink }]}
                      numberOfLines={1}
                    >
                      {req.merchantDetails.merchantName}
                    </Text>
                    <Text
                      style={[styles.txUpi, { color: theme.mutedInk }]}
                      numberOfLines={1}
                    >
                      {req.merchantDetails.upiId}
                    </Text>
                    <Text style={[styles.txComment, { color: theme.ink }]}>
                      “{req.comment}”
                    </Text>
                    <Text style={[styles.txTime, { color: theme.mutedInk }]}>
                      {new Date(req.timestamps.createdAt).toLocaleString()} • Tap for receipt
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.txAmount, { color: theme.ink }]}>
                      {formatUsdMask(req.amount)}
                    </Text>
                    <StatusBadge status={req.status} />
                  </View>
                </View>

                {req.gatewayResponse?.txnId ? (
                  <Text style={[styles.refText, { color: theme.mutedInk }]}>
                    UPI Ref: {req.gatewayResponse.txnId}
                  </Text>
                ) : null}

                {req.status === 'PENDING' && (
                  <View style={{ marginTop: 12 }}>
                    <FortunerSlider
                      label={`Slide to Pay ${formatUsdMask(req.amount)}`}
                      disabled={busyId === req.requestId}
                      onComplete={() => handlePay(req)}
                    />
                    <View style={styles.inlineBtns}>
                      <NeoButton
                        label="Decline"
                        variant="alert"
                        compact
                        onPress={() => handleDecline(req)}
                        style={{ flex: 1 }}
                      />
                      <NeoButton
                        label="Mark Paid Manually"
                        variant="surface"
                        compact
                        onPress={() => handleManualMarkPaid(req)}
                        style={{ flex: 1.4 }}
                      />
                    </View>
                  </View>
                )}

                {(req.status === 'PROCESSING' ||
                  req.status === 'BANK_PENDING' ||
                  req.status === 'UNPAID_FAILED') && (
                  <View style={styles.inlineBtns}>
                    <NeoButton
                      label="Retry UPI"
                      variant="warning"
                      compact
                      disabled={busyId === req.requestId}
                      onPress={() => handlePay(req)}
                      style={{ flex: 1 }}
                    />
                    <NeoButton
                      label="Mark Paid Manually"
                      variant="primary"
                      compact
                      onPress={() => handleManualMarkPaid(req)}
                      style={{ flex: 1.3 }}
                    />
                  </View>
                )}
              </NeoCard>
            </Pressable>
          ))
        )}
      </ScrollView>

      <ReceiptModal
        request={receiptReq}
        onClose={() => setReceiptReq(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  screenTitle: {
    fontFamily: FONTS.display,
    fontSize: 22,
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 40,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    fontFamily: FONTS.display,
    fontSize: 22,
  },
  tagline: {
    fontFamily: FONTS.body,
    fontSize: 13,
  },
  meterRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  meterBox: {
    flex: 1,
    borderWidth: 2,
    borderRadius: 14,
    padding: 10,
  },
  meterLabel: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 10,
    color: '#14241B',
  },
  meterVal: {
    fontFamily: FONTS.display,
    fontSize: 22,
    color: '#14241B',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 16,
  },
  filterPill: {
    flex: 1,
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 999,
    paddingVertical: 7,
    alignItems: 'center',
  },
  filterText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 11,
  },
  emptyText: {
    fontFamily: FONTS.body,
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 12,
  },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  txMerchant: {
    fontFamily: FONTS.display,
    fontSize: 18,
  },
  txUpi: {
    fontFamily: FONTS.body,
    fontSize: 12,
  },
  txComment: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    marginTop: 4,
  },
  txTime: {
    fontFamily: FONTS.body,
    fontSize: 11,
    marginTop: 4,
  },
  txAmount: {
    fontFamily: FONTS.display,
    fontSize: 22,
    marginBottom: 4,
  },
  refText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    marginTop: 8,
  },
  inlineBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
});
