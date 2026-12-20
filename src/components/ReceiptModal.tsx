import React from 'react';
import { Modal, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useApp } from '../context/AppContext';
import { FONTS, NEO_STYLE } from '../theme/palettes';
import { PaymentRequest } from '../types';
import { formatUsdMask } from '../utils/currency';
import { NeoButton } from './NeoButton';
import { NeoCard } from './NeoCard';
import { StatusBadge } from './StatusBadge';

interface ReceiptModalProps {
  request: PaymentRequest | null;
  onClose: () => void;
}

/**
 * Glassmorphic Chomp Receipt Modal showing full audit metadata for any
 * transaction with native Android Share (WhatsApp / copy / etc.).
 */
export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  request,
  onClose,
}) => {
  const { theme } = useApp();

  if (!request) return null;

  const handleShare = async () => {
    const lines = [
      '🐊 Crocodile Pay Receipt',
      `Merchant: ${request.merchantDetails.merchantName} (${request.merchantDetails.upiId})`,
      `Amount: ${formatUsdMask(request.amount)} (UPI ₹${request.amount.toFixed(2)})`,
      `Status: ${request.status}`,
      `Requested By: ${request.crocHolderName}`,
      `Paid By: ${request.crocodileName}`,
      `Note: "${request.comment}"`,
      `Time: ${new Date(request.timestamps.createdAt).toLocaleString()}`,
    ];
    if (request.gatewayResponse?.txnId) {
      lines.push(`UPI Ref: ${request.gatewayResponse.txnId}`);
    }
    await Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.wrap} onPress={() => {}}>
          <NeoCard backgroundColor="transparent" style={styles.cardOuter}>
            <BlurView
              experimentalBlurMethod="dimezisBlurView"
              intensity={48}
              tint={theme.isDark ? 'dark' : 'light'}
              style={styles.inner}
            >
              <View style={styles.headerRow}>
                <Text style={[styles.title, { color: theme.ink }]}>
                  🧾 Chomp Receipt
                </Text>
                <StatusBadge status={request.status} />
              </View>

              <Text style={styles.amount}>{formatUsdMask(request.amount)}</Text>
              <Text style={[styles.inrSub, { color: theme.mutedInk }]}>
                Executed via UPI in exact INR (₹{request.amount.toFixed(2)})
              </Text>

              <View
                style={[
                  styles.detailBox,
                  { backgroundColor: theme.surface, borderColor: theme.ink },
                ]}
              >
                <DetailRow
                  label="Merchant"
                  value={request.merchantDetails.merchantName}
                  ink={theme.ink}
                  muted={theme.mutedInk}
                />
                <DetailRow
                  label="UPI ID"
                  value={request.merchantDetails.upiId}
                  ink={theme.ink}
                  muted={theme.mutedInk}
                />
                <DetailRow
                  label="Croc Holder"
                  value={request.crocHolderName}
                  ink={theme.ink}
                  muted={theme.mutedInk}
                />
                <DetailRow
                  label="Crocodile"
                  value={request.crocodileName}
                  ink={theme.ink}
                  muted={theme.mutedInk}
                />
                <DetailRow
                  label="Note"
                  value={`“${request.comment}”`}
                  ink={theme.ink}
                  muted={theme.mutedInk}
                />
                <DetailRow
                  label="Created"
                  value={new Date(request.timestamps.createdAt).toLocaleString()}
                  ink={theme.ink}
                  muted={theme.mutedInk}
                />
                {request.timestamps.resolvedAt ? (
                  <DetailRow
                    label="Resolved"
                    value={new Date(
                      request.timestamps.resolvedAt
                    ).toLocaleString()}
                    ink={theme.ink}
                    muted={theme.mutedInk}
                  />
                ) : null}
                {request.gatewayResponse?.txnId ? (
                  <DetailRow
                    label="UPI Ref ID"
                    value={request.gatewayResponse.txnId}
                    ink="#27AE60"
                    muted={theme.mutedInk}
                  />
                ) : null}
              </View>

              <View style={styles.btnRow}>
                <NeoButton
                  label="Share Receipt 📤"
                  variant="primary"
                  compact
                  onPress={handleShare}
                  style={{ flex: 1 }}
                />
                <NeoButton
                  label="Close"
                  variant="surface"
                  compact
                  onPress={onClose}
                  style={{ flex: 0.7 }}
                />
              </View>
            </BlurView>
          </NeoCard>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const DetailRow: React.FC<{
  label: string;
  value: string;
  ink: string;
  muted: string;
}> = ({ label, value, ink, muted }) => (
  <View style={styles.row}>
    <Text style={[styles.rowLabel, { color: muted }]}>{label}</Text>
    <Text style={[styles.rowVal, { color: ink }]} numberOfLines={2}>
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 20, 25, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  wrap: {
    width: '100%',
  },
  cardOuter: {
    padding: 0,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  inner: {
    padding: 18,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 22,
  },
  amount: {
    fontFamily: FONTS.display,
    fontSize: 40,
    color: '#2ECC71',
    textAlign: 'center',
    marginTop: 8,
  },
  inrSub: {
    fontFamily: FONTS.body,
    fontSize: 11.5,
    textAlign: 'center',
    marginBottom: 14,
  },
  detailBox: {
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 16,
    padding: 12,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  rowLabel: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 11,
    width: 84,
  },
  rowVal: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12.5,
    flex: 1,
    textAlign: 'right',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
});
