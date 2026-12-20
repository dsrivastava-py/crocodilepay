import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { FONTS, NEO_STYLE } from '../theme/palettes';
import { playCartoonFeedback } from '../utils/soundEffects';

interface NeoButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'warning' | 'alert' | 'surface' | 'dark';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

export const NeoButton: React.FC<NeoButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  compact = false,
}) => {
  const { theme, profile } = useApp();

  const bgMap = {
    primary: theme.primary,
    warning: theme.warning,
    alert: theme.alert,
    surface: theme.surface,
    dark: theme.daggerObsidian,
  };

  const textMap = {
    primary: theme.primaryText,
    warning: '#14241B',
    alert: '#FFFFFF',
    surface: theme.ink,
    dark: '#F8FAF9',
  };

  const handlePress = () => {
    if (disabled || loading) return;
    playCartoonFeedback('tap', profile?.sfxEnabled ?? true);
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.wrapper,
        disabled && styles.disabled,
        style,
        pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
      ]}
    >
      <View
        style={[
          styles.shadow,
          { backgroundColor: theme.ink, borderRadius: compact ? 14 : 16 },
        ]}
      />
      <View
        style={[
          styles.button,
          {
            backgroundColor: bgMap[variant],
            borderColor: theme.ink,
            borderRadius: compact ? 14 : 16,
            paddingVertical: compact ? 8 : 13,
            paddingHorizontal: compact ? 14 : 20,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator color={textMap[variant]} size="small" />
        ) : (
          <Text
            style={[
              styles.label,
              { color: textMap[variant], fontSize: compact ? 13 : 15 },
            ]}
          >
            {label}
          </Text>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    paddingRight: 3,
    paddingBottom: 3,
  },
  shadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: 0,
    bottom: 0,
  },
  button: {
    borderWidth: NEO_STYLE.borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: FONTS.bodyBold,
    letterSpacing: 0.2,
  },
  disabled: {
    opacity: 0.55,
  },
});
