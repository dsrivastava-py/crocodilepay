import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PaymentRequestStatus } from '../types';
import { FONTS } from '../theme/palettes';

interface StatusBadgeProps {
  status: PaymentRequestStatus;
}

const STATUS_META: Record<
  PaymentRequestStatus,
  { label: string; bg: string; text: string }
> = {
  PENDING: { label: 'PENDING', bg: '#F1C40F', text: '#14241B' },
  PROCESSING: { label: 'UPI OPEN', bg: '#3498DB', text: '#FFFFFF' },
  PAID: { label: 'PAID 🐊', bg: '#2ECC71', text: '#14241B' },
  UNPAID_CANCELLED: { label: 'CANCELLED', bg: '#FF5E57', text: '#FFFFFF' },
  UNPAID_FAILED: { label: 'FAILED', bg: '#E74C3C', text: '#FFFFFF' },
  BANK_PENDING: { label: 'BANK WAIT', bg: '#9B59B6', text: '#FFFFFF' },
  EXPIRED: { label: 'EXPIRED', bg: '#95A5A6', text: '#14241B' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const meta = STATUS_META[status] || STATUS_META.PENDING;

  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }]}>
      <Text style={[styles.text, { color: meta.text }]}>{meta.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderWidth: 2,
    borderColor: '#14241B',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  text: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 10,
    letterSpacing: 0.5,
  },
});
