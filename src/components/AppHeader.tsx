import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { FONTS, NEO_STYLE } from '../theme/palettes';
import { AvatarSvg } from './AvatarSvg';
import { playCartoonFeedback } from '../utils/soundEffects';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onPressProfile: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  onPressProfile,
}) => {
  const { profile, theme, isSuperAdmin, toggleSuperAdminMode } = useApp();

  const isCrocodile = profile?.activeMode === 'crocodile';

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => {
          playCartoonFeedback('tap', profile?.sfxEnabled ?? true);
          onPressProfile();
        }}
        style={styles.left}
      >
        <AvatarSvg
          avatarId={profile?.avatarId || 'apex_croc'}
          size={46}
          borderColor={theme.ink}
        />
        <View style={styles.textCol}>
          <Text style={[styles.title, { color: theme.ink }]} numberOfLines={1}>
            {title}
          </Text>
          <Text
            style={[styles.subtitle, { color: theme.mutedInk }]}
            numberOfLines={1}
          >
            {isSuperAdmin
              ? `⚡ Sandbox • ${isCrocodile ? 'Payer View' : 'Requester View'}`
              : subtitle || profile?.tagline || 'Swamp Ready'}
          </Text>
        </View>
      </Pressable>

      <Pressable
        onPress={() => {
          if (isSuperAdmin) {
            toggleSuperAdminMode();
          } else {
            playCartoonFeedback('tap', profile?.sfxEnabled ?? true);
            onPressProfile();
          }
        }}
        style={[
          styles.modePill,
          {
            backgroundColor: isSuperAdmin
              ? isCrocodile
                ? '#A7F3D0'
                : '#FDE68A'
              : isCrocodile
              ? theme.primary
              : theme.warning,
            borderColor: theme.ink,
          },
        ]}
      >
        <Text style={styles.modeText}>
          {isSuperAdmin
            ? isCrocodile
              ? '⚡ CROC ⇄'
              : '⚡ HOLDER ⇄'
            : isCrocodile
            ? '🐊 CROC'
            : '🚙 HOLDER'}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  textCol: {
    marginLeft: 12,
    flex: 1,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 21,
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 12,
    marginTop: 1,
  },
  modePill: {
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  modeText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 11,
    color: '#14241B',
    letterSpacing: 0.4,
  },
});
