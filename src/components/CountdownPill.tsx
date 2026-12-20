import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FONTS } from '../theme/palettes';

interface CountdownPillProps {
  expiresAt: number;
}

/**
 * Live 1-second ticking countdown showing remaining validity of a PENDING
 * payment request before the 15-minute auto-expiry triggers.
 */
export const CountdownPill: React.FC<CountdownPillProps> = ({ expiresAt }) => {
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, expiresAt - Date.now())
  );

  useEffect(() => {
    const update = () => setRemainingMs(Math.max(0, expiresAt - Date.now()));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  const totalSecs = Math.floor(remainingMs / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  const isUrgent = totalSecs <= 120;

  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: isUrgent ? '#FFE5E4' : '#EBF7EE' },
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: isUrgent ? '#C0392B' : '#1E8449' },
        ]}
      >
        {totalSecs > 0
          ? `⏱ ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} left`
          : '⏱ EXPIRED'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    borderWidth: 1.8,
    borderColor: '#14241B',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  text: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 10.5,
  },
});
