import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useApp } from '../context/AppContext';
import { NEO_STYLE } from '../theme/palettes';

interface NeoCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  backgroundColor?: string;
  shadowOffset?: number;
}

/**
 * Neo-Brutalist Cartoon sticker card with thick 2.5px ink border,
 * 20px border radius, and crisp hard offset drop shadow.
 */
export const NeoCard: React.FC<NeoCardProps> = ({
  children,
  style,
  backgroundColor,
  shadowOffset = NEO_STYLE.shadowOffset,
}) => {
  const { theme } = useApp();

  return (
    <View style={[styles.wrapper, { paddingRight: shadowOffset, paddingBottom: shadowOffset }]}>
      <View
        style={[
          styles.shadowLayer,
          {
            backgroundColor: theme.ink,
            top: shadowOffset,
            left: shadowOffset,
            borderRadius: NEO_STYLE.radius,
          },
        ]}
      />
      <View
        style={[
          styles.card,
          {
            backgroundColor: backgroundColor || theme.surface,
            borderColor: theme.ink,
          },
          style,
        ]}
      >
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  shadowLayer: {
    position: 'absolute',
    right: 0,
    bottom: 0,
  },
  card: {
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: NEO_STYLE.radius,
    padding: 16,
  },
});
