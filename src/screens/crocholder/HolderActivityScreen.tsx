import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NeoButton } from '../../components/NeoButton';
import { NeoCard } from '../../components/NeoCard';
import { ReceiptModal } from '../../components/ReceiptModal';
import { StatusBadge } from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';
import { FONTS, NEO_STYLE } from '../../theme/palettes';
import { PaymentRequest } from '../../types';
import { formatUsdMask } from '../../utils/currency';

type FilterKey = 'ALL' | 'PAID' | 'PENDING' | 'UNPAID';

export const HolderActivityScreen: React.FC = () => {
  const navigation = useNavigation();
  const { requests, theme } = useApp();
  const [filter, setFilter] = useState<FilterKey>('ALL');
  const [receiptReq, setReceiptReq] = useState<PaymentRequest | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const totals = useMemo(() => {
    let requested = 0;
    let paid = 0;
    let unpaid = 0;
    for (const r of requests) {
      if (r.status === 'EXPIRED') continue;
      requested += r.amount;
      if (r.status === 'PAID') paid += r.amount;
      else unpaid += r.amount;
    }
    return { requested, paid, unpaid };
  }, [requests]);

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      if (filter === 'ALL') return true;
      if (filter === 'PAID') return r.status === 'PAID';
      if (filter === 'PENDING') {
        return (
          r.status === 'PENDING' ||
          r.status === 'PROCESSING' ||
          r.status === 'BANK_PENDING'
        );
      }
      return (
        r.status === 'UNPAID_CANCELLED' ||
        r.status === 'UNPAID_FAILED' ||
        r.status === 'EXPIRED'
      );
    });
  }, [requests, filter]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.canvas }]}>
      <View style={styles.topBar}>
        <NeoButton
          label="← Scanner"
          variant="surface"
          compact
          onPress={() => navigation.goBack()}
        />
        <Text style={[styles.title, { color: theme.ink }]}>My Activity</Text>
        <View style={{ width: 76 }} />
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
          <Text style={[styles.eyebrow, { color: theme.mutedInk }]}>
            TOTAL REQUESTED
          </Text>
          <Text style={[styles.bigTotal, { color: theme.ink }]}>
            {formatUsdMask(totals.requested)}
          </Text>

          <View style={styles.splitRow}>
            <View
              style={[
                styles.box,
                { backgroundColor: '#D8F1DF', borderColor: theme.ink },
              ]}
            >
              <Text style={styles.boxLabel}>APPROVED / PAID</Text>
              <Text style={styles.boxVal}>{formatUsdMask(totals.paid)}</Text>
            </View>
            <View
              style={[
                styles.box,
                { backgroundColor: '#FFE5E4', borderColor: theme.ink },
              ]}
            >
              <Text style={styles.boxLabel}>UNPAID / CANCELLED</Text>
              <Text style={styles.boxVal}>{formatUsdMask(totals.unpaid)}</Text>
            </View>
          </View>
        </NeoCard>

        <View style={styles.filterRow}>
          {(['ALL', 'PAID', 'PENDING', 'UNPAID'] as FilterKey[]).map((key) => {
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
          })}
        </View>

        {filtered.length === 0 ? (
          <NeoCard backgroundColor={theme.surface}>
            <Text style={[styles.empty, { color: theme.mutedInk }]}>
              No QR requests found in this category yet.
            </Text>
          </NeoCard>
        ) : (
          filtered.map((req) => (
            <Pressable
              key={req.requestId}
              onPress={() => setReceiptReq(req)}
              style={{ marginBottom: 12 }}
            >
              <NeoCard backgroundColor={theme.surface}>
                <View style={styles.row}>
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <Text
                      style={[styles.merchant, { color: theme.ink }]}
                      numberOfLines={1}
                    >
                      {req.merchantDetails.merchantName}
                    </Text>
                    <Text
                      style={[styles.upi, { color: theme.mutedInk }]}
                      numberOfLines={1}
                    >
                      {req.merchantDetails.upiId}
                    </Text>
                    <Text style={[styles.comment, { color: theme.ink }]}>
                      “{req.comment}”
                    </Text>
                    <Text style={[styles.time, { color: theme.mutedInk }]}>
                      {new Date(req.timestamps.createdAt).toLocaleString()} • Tap for receipt
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.amount, { color: theme.ink }]}>
                      {formatUsdMask(req.amount)}
                    </Text>
                    <StatusBadge status={req.status} />
                  </View>
                </View>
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
  title: {
    fontFamily: FONTS.display,
    fontSize: 22,
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 40,
  },
  eyebrow: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 10.5,
  },
  bigTotal: {
    fontFamily: FONTS.display,
    fontSize: 38,
    marginBottom: 12,
  },
  splitRow: {
    flexDirection: 'row',
    gap: 10,
  },
  box: {
    flex: 1,
    borderWidth: 2,
    borderRadius: 14,
    padding: 10,
  },
  boxLabel: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 9.5,
    color: '#14241B',
  },
  boxVal: {
    fontFamily: FONTS.display,
    fontSize: 20,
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
  empty: {
    fontFamily: FONTS.body,
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  merchant: {
    fontFamily: FONTS.display,
    fontSize: 18,
  },
  upi: {
    fontFamily: FONTS.body,
    fontSize: 12,
  },
  comment: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    marginTop: 4,
  },
  time: {
    fontFamily: FONTS.body,
    fontSize: 11,
    marginTop: 4,
  },
  amount: {
    fontFamily: FONTS.display,
    fontSize: 22,
    marginBottom: 4,
  },
});
