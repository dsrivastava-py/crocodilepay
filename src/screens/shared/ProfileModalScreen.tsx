import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { AVATAR_LIST, AvatarSvg } from '../../components/AvatarSvg';
import { NeoButton } from '../../components/NeoButton';
import { NeoCard } from '../../components/NeoCard';
import { useApp } from '../../context/AppContext';
import {
  pairWithCrocodileByCode,
  sendPasswordReset,
  signOutUser,
  updateUserProfile,
} from '../../services/firebase';
import { FONTS, NEO_STYLE, THEME_PALETTES } from '../../theme/palettes';
import { AvatarId, ThemeId } from '../../types';
import { formatAuthError } from '../../utils/authErrors';
import { normalizePairingCode } from '../../utils/pairingCode';
import { playCartoonFeedback } from '../../utils/soundEffects';

export const ProfileModalScreen: React.FC = () => {
  const navigation = useNavigation();
  const { profile, theme, isSuperAdmin, toggleSuperAdminMode } = useApp();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [tagline, setTagline] = useState(profile?.tagline || '');
  const [avatarId, setAvatarId] = useState<AvatarId>(
    profile?.avatarId || 'apex_croc'
  );
  const [pairCodeInput, setPairCodeInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [pairing, setPairing] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  if (!profile) return null;

  const isCrocodile = profile.activeMode === 'crocodile';

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await updateUserProfile(profile.uid, {
        displayName: displayName.trim() || profile.displayName,
        tagline: tagline.trim(),
        avatarId,
      });
      playCartoonFeedback('chomp', profile.sfxEnabled);
      Alert.alert(
        'Saved!',
        'Your profile & Dagger Edition card name have been updated.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleThemeSwitch = async (themeId: ThemeId) => {
    playCartoonFeedback('tap', profile.sfxEnabled);
    await updateUserProfile(profile.uid, { themeId });
  };

  const handleToggleSfx = async (next: boolean) => {
    await updateUserProfile(profile.uid, { sfxEnabled: next });
    if (next) playCartoonFeedback('tap', true);
  };

  const handleManualPair = async () => {
    setPairing(true);
    try {
      const res = await pairWithCrocodileByCode(profile.uid, pairCodeInput);
      playCartoonFeedback('victory', profile.sfxEnabled);
      setPairCodeInput('');
      Alert.alert(
        'Swamp Paired! 🐊',
        `You are now linked with ${res.crocodileName}.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pairing failed.';
      Alert.alert('Pairing Failed', msg);
    } finally {
      setPairing(false);
    }
  };

  const handleCopyOwnCode = async () => {
    await Clipboard.setStringAsync(profile.pairingCode);
    playCartoonFeedback('tap', profile.sfxEnabled);
    Alert.alert('Copied!', `Your Pairing Code "${profile.pairingCode}" is copied.`);
  };

  const handlePasswordReset = async () => {
    setSendingReset(true);
    try {
      await sendPasswordReset(profile.email);
      Alert.alert(
        'Password Reset Sent 📬',
        `We sent a password reset link to ${profile.email}.`
      );
    } catch (err) {
      Alert.alert('Error', formatAuthError(err));
    } finally {
      setSendingReset(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out?', 'Leave the swamp for now?', [
      { text: 'Stay', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => signOutUser(),
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.canvas }]}>
      <View style={styles.topBar}>
        <NeoButton
          label="← Done"
          variant="surface"
          compact
          onPress={() => navigation.goBack()}
        />
        <Text style={[styles.title, { color: theme.ink }]}>
          Profile & Swamp
        </Text>
        <View style={{ width: 70 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {isSuperAdmin ? (
          <NeoCard backgroundColor="#EDE9FE" style={styles.sectionCard}>
            <Text style={styles.lockedTitle}>
              ⚡ SUPER-ADMIN SANDBOX: {profile.displayName.toUpperCase()}
            </Text>
            <Text style={styles.lockedSub}>
              Isolated 2nd Crocodile ({profile.email}). Switch freely between
              Payer & Requester modes on one phone — your test transactions
              never touch the Original Crocodile’s ledger.
            </Text>
            <View style={[styles.rowGap, { marginTop: 12 }]}>
              <NeoButton
                label="🐊 Payer Mode"
                variant={isCrocodile ? 'primary' : 'surface'}
                compact
                style={{ flex: 1 }}
                onPress={() => toggleSuperAdminMode('crocodile')}
              />
              <NeoButton
                label="🚙 Requester Mode"
                variant={!isCrocodile ? 'warning' : 'surface'}
                compact
                style={{ flex: 1 }}
                onPress={() => toggleSuperAdminMode('croc_holder')}
              />
            </View>
          </NeoCard>
        ) : (
          <NeoCard
            backgroundColor={isCrocodile ? '#D8F1DF' : '#FEF3C7'}
            style={styles.sectionCard}
          >
            <Text style={styles.lockedTitle}>
              {isCrocodile
                ? '🔒 ROLE LOCKED: 🐊 CROCODILE (PAYER)'
                : '🔒 ROLE LOCKED: 🚙 CROC HOLDER (CARD HOLDER)'}
            </Text>
            <Text style={styles.lockedSub}>
              {isCrocodile
                ? `Verified payer ID (${profile.email}). All Croc Holders auto-link to your Swamp Command Dashboard.`
                : profile.pairedCrocodileName
                ? `Verified & auto-paired with 🐊 ${profile.pairedCrocodileName}. Scan any merchant UPI QR to request payment.`
                : 'Waiting for the designated Crocodile account to sign in & verify once so auto-pairing completes.'}
            </Text>
          </NeoCard>
        )}

        <NeoCard backgroundColor={theme.surface} style={styles.sectionCard}>
          <Text style={[styles.cardTitle, { color: theme.ink }]}>
            🔗 Swamp Connection
          </Text>
          {isSuperAdmin ? (
            <View style={styles.pairedBanner}>
              <Text style={[styles.pairedText, { color: theme.ink }]}>
                🧪 Self-Paired Sandbox — Requests you send in Requester Mode go
                straight to your own Payer Dashboard (0% overlap with Original
                Crocodile).
              </Text>
            </View>
          ) : isCrocodile ? (
            <>
              <Text style={[styles.helper, { color: theme.mutedInk }]}>
                Your Swamp Pairing Code (backup — new Croc Holders also
                auto-pair to you automatically):
              </Text>
              <Pressable
                onPress={handleCopyOwnCode}
                style={[
                  styles.ownCodeBox,
                  { backgroundColor: theme.surfaceAlt, borderColor: theme.ink },
                ]}
              >
                <Text style={[styles.ownCodeText, { color: theme.ink }]}>
                  {profile.pairingCode}
                </Text>
                <Text style={[styles.copyBadge, { color: theme.primary }]}>
                  COPY 📋
                </Text>
              </Pressable>
            </>
          ) : profile.pairedCrocodileUid ? (
            <View style={styles.pairedBanner}>
              <Text style={[styles.pairedText, { color: theme.ink }]}>
                ✅ Auto-Linked to 🐊 {profile.pairedCrocodileName || 'Crocodile'}
              </Text>
            </View>
          ) : (
            <>
              <Text style={[styles.helper, { color: theme.mutedInk }]}>
                Not auto-paired yet? Enter the Crocodile’s 6-character code:
              </Text>
              <View style={styles.rowGap}>
                <TextInput
                  value={pairCodeInput}
                  onChangeText={(t) =>
                    setPairCodeInput(normalizePairingCode(t))
                  }
                  placeholder="CR8K4M"
                  placeholderTextColor={theme.mutedInk}
                  autoCapitalize="characters"
                  maxLength={6}
                  style={[
                    styles.input,
                    {
                      flex: 1,
                      color: theme.ink,
                      borderColor: theme.ink,
                      backgroundColor: theme.canvas,
                    },
                  ]}
                />
                <NeoButton
                  label="Pair"
                  variant="primary"
                  compact
                  loading={pairing}
                  onPress={handleManualPair}
                />
              </View>
            </>
          )}
        </NeoCard>

        <NeoCard backgroundColor={theme.surface} style={styles.sectionCard}>
          <Text style={[styles.cardTitle, { color: theme.ink }]}>
            🐊 Identity & Dagger Card Name
          </Text>
          <Text style={[styles.label, { color: theme.ink }]}>
            Display Name (Shown dynamically on your Dagger Card)
          </Text>
          <TextInput
            value={displayName}
            onChangeText={setDisplayName}
            style={[
              styles.input,
              {
                color: theme.ink,
                borderColor: theme.ink,
                backgroundColor: theme.canvas,
              },
            ]}
          />

          <Text style={[styles.label, { color: theme.ink }]}>Tagline</Text>
          <TextInput
            value={tagline}
            onChangeText={setTagline}
            placeholder="e.g. Dagger Card VIP 🚙"
            placeholderTextColor={theme.mutedInk}
            style={[
              styles.input,
              {
                color: theme.ink,
                borderColor: theme.ink,
                backgroundColor: theme.canvas,
              },
            ]}
          />

          <Text style={[styles.label, { color: theme.ink }]}>
            Choose Cartoon Avatar
          </Text>
          <View style={styles.avatarGrid}>
            {AVATAR_LIST.map((item) => {
              const selected = avatarId === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    playCartoonFeedback('tap', profile.sfxEnabled);
                    setAvatarId(item.id);
                  }}
                  style={[
                    styles.avatarCell,
                    {
                      borderColor: selected ? theme.primary : 'transparent',
                      backgroundColor: selected
                        ? theme.surfaceAlt
                        : 'transparent',
                    },
                  ]}
                >
                  <AvatarSvg
                    avatarId={item.id}
                    size={48}
                    borderColor={theme.ink}
                  />
                  <Text
                    style={[styles.avatarLabel, { color: theme.ink }]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ marginTop: 14 }}>
            <NeoButton
              label="Save Profile Changes"
              variant="primary"
              loading={saving}
              onPress={handleSaveProfile}
            />
          </View>
        </NeoCard>

        <NeoCard backgroundColor={theme.surface} style={styles.sectionCard}>
          <Text style={[styles.cardTitle, { color: theme.ink }]}>
            🎨 Theme & Sound Effects
          </Text>
          <View style={{ gap: 8 }}>
            {(Object.keys(THEME_PALETTES) as ThemeId[]).map((tid) => {
              const pal = THEME_PALETTES[tid];
              const active = profile.themeId === tid;
              return (
                <Pressable
                  key={tid}
                  onPress={() => handleThemeSwitch(tid)}
                  style={[
                    styles.themeRow,
                    {
                      backgroundColor: pal.canvas,
                      borderColor: active ? pal.primary : theme.ink,
                      borderWidth: active ? 3.5 : 2,
                    },
                  ]}
                >
                  <View style={styles.swatchPair}>
                    <View
                      style={[styles.dot, { backgroundColor: pal.primary }]}
                    />
                    <View
                      style={[styles.dot, { backgroundColor: pal.warning }]}
                    />
                  </View>
                  <Text style={[styles.themeName, { color: pal.ink }]}>
                    {pal.name}
                  </Text>
                  <Text style={{ fontFamily: FONTS.bodyExtra, color: pal.ink }}>
                    {active ? '✓' : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.sfxRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sfxTitle, { color: theme.ink }]}>
                Cartoon SFX & Haptics
              </Text>
              <Text style={[styles.helper, { color: theme.mutedInk }]}>
                Chomp snaps, Fortuner rev feedback & victory pulses
              </Text>
            </View>
            <Switch
              value={profile.sfxEnabled}
              onValueChange={handleToggleSfx}
              thumbColor={theme.primary}
              trackColor={{ false: '#95A5A6', true: '#14241B' }}
            />
          </View>
        </NeoCard>

        <NeoCard backgroundColor={theme.surface} style={styles.sectionCard}>
          <Text style={[styles.cardTitle, { color: theme.ink }]}>
            🔐 Account Security
          </Text>
          <Text style={[styles.helper, { color: theme.mutedInk }]}>
            Signed in as {profile.email} (Verified ✓)
          </Text>
          <View style={{ marginTop: 8, gap: 10 }}>
            <NeoButton
              label="Send Password Reset Email 🔑"
              variant="surface"
              compact
              loading={sendingReset}
              onPress={handlePasswordReset}
            />
            <NeoButton
              label="Sign Out of Crocodile Pay"
              variant="alert"
              onPress={handleSignOut}
            />
          </View>
        </NeoCard>
      </ScrollView>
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
    paddingBottom: 44,
    gap: 16,
  },
  sectionCard: {
    padding: 16,
  },
  lockedTitle: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 12.5,
    color: '#14241B',
    marginBottom: 4,
  },
  lockedSub: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: '#14241B',
    lineHeight: 19,
  },
  cardTitle: {
    fontFamily: FONTS.display,
    fontSize: 19,
    marginBottom: 10,
  },
  rowGap: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  helper: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    marginBottom: 6,
  },
  ownCodeBox: {
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ownCodeText: {
    fontFamily: FONTS.display,
    fontSize: 24,
    letterSpacing: 2,
  },
  copyBadge: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 12,
  },
  pairedBanner: {
    paddingVertical: 4,
  },
  pairedText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
  },
  label: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    marginTop: 10,
    marginBottom: 5,
  },
  input: {
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: FONTS.body,
    fontSize: 14,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  avatarCell: {
    width: '23%',
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 2.5,
  },
  avatarLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 9.5,
    marginTop: 4,
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
  },
  swatchPair: {
    flexDirection: 'row',
    gap: 5,
    marginRight: 10,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#14241B',
  },
  themeName: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    flex: 1,
  },
  sfxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(20, 36, 27, 0.15)',
  },
  sfxTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
  },
});
