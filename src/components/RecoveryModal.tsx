import React, { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { FONTS } from '../theme/palettes';
import { formatUsdMask } from '../utils/currency';
import { NeoButton } from './NeoButton';
import { NeoCard } from './NeoCard';

/**
 * Low-RAM Process Kill Recovery Modal:
 * Shown if Android killed Crocodile Pay in the background while the Crocodile
 * was entering their UPI PIN in Google Pay / PhonePe / Paytm.
 */
export const RecoveryModal: React.FC = () => {
  const {
    interruptedTx,
    resolveInterruptedTx,
    dismissInterruptedTx,
    theme,
  } = useApp();
  const [busy, setBusy] = useState(false);

  if (!interruptedTx) return null;

  const handleAction = async (action: 'PAID' | 'CANCELLED') => {
    setBusy(true);
    try {
      await resolveInterruptedTx(action);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.box}>
          <NeoCard backgroundColor={theme.surface}>
            <Text style={[styles.title, { color: theme.ink }]}>
              🐊 Interrupted UPI Payment
            </Text>
            <Text style={[styles.desc, { color: theme.mutedInk }]}>
              Android closed Crocodile Pay while you were in your UPI app for{' '}
              <Text style={{ fontFamily: FONTS.bodyBold, color: theme.ink }}>
                {interruptedTx.merchantName}
              </Text>{' '}
              ({formatUsdMask(interruptedTx.amount)}) requested by{' '}
              {interruptedTx.crocHolderName}.
            </Text>
            <Text style={[styles.prompt, { color: theme.ink }]}>
              Did the payment go through?
            </Text>

            <View style={styles.actions}>
              <NeoButton
                label="Yes, Mark PAID"
                variant="primary"
                loading={busy}
                onPress={() => handleAction('PAID')}
              />
              <NeoButton
                label="No, Mark CANCELLED"
                variant="alert"
                loading={busy}
                onPress={() => handleAction('CANCELLED')}
              />
              <NeoButton
                label="Dismiss"
                variant="surface"
                compact
                onPress={dismissInterruptedTx}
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
    backgroundColor: 'rgba(15, 20, 25, 0.75)',
    justifyContent: 'center',
    padding: 20,
  },
  box: {
    width: '100%',
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 22,
    marginBottom: 8,
  },
  desc: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  prompt: {
    fontFamily: FONTS.bodyBold,
    fontSize: 15,
    marginBottom: 14,
  },
  actions: {
    gap: 10,
  },
});
