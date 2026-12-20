import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AvatarSvg } from '../components/AvatarSvg';
import { NeoButton } from '../components/NeoButton';
import { NeoCard } from '../components/NeoCard';
import { useApp } from '../context/AppContext';
import { sendVerificationEmail, signOutUser } from '../services/firebase';
import { FONTS } from '../theme/palettes';
import { formatAuthError } from '../utils/authErrors';
import { playCartoonFeedback } from '../utils/soundEffects';

/**
 * Email Verification Gate:
 * Holds newly registered users until they click the free Firebase verification
 * link in their inbox, protecting the single-payer Crocodile email lock.
 */
export const VerifyEmailScreen: React.FC = () => {
  const { firebaseUser, profile, theme, refreshEmailVerification } = useApp();
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleCheckVerified = async () => {
    setChecking(true);
    try {
      const ok = await refreshEmailVerification();
      if (ok) {
        playCartoonFeedback('victory', profile?.sfxEnabled ?? true);
      } else {
        Alert.alert(
          'Not Verified Yet',
          'Please open the verification email from Firebase in your inbox (check Spam/Promotions too), tap the link, and press "I\'ve Verified" again.'
        );
      }
    } catch (err) {
      Alert.alert('Check Failed', formatAuthError(err));
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setResending(true);
    try {
      await sendVerificationEmail();
      setCooldown(60);
      Alert.alert(
        'Email Sent! 📬',
        `A fresh verification link was sent to ${firebaseUser?.email}.`
      );
    } catch (err) {
      Alert.alert('Resend Failed', formatAuthError(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.canvas }]}>
      <LinearGradient
        colors={['rgba(46, 204, 113, 0.25)', 'rgba(241, 196, 15, 0.14)', 'transparent']}
        style={styles.bgGlow}
        pointerEvents="none"
      />

      <View style={styles.container}>
        <NeoCard backgroundColor="transparent" style={styles.cardOuter}>
          <BlurView
            experimentalBlurMethod="dimezisBlurView"
            intensity={45}
            tint={theme.isDark ? 'dark' : 'light'}
            style={styles.inner}
          >
            <AvatarSvg
              avatarId={profile?.avatarId || 'sunglasses_croc'}
              size={76}
              borderColor={theme.ink}
            />

            <Text style={[styles.title, { color: theme.ink }]}>
              Verify Your Email 📬
            </Text>

            <Text style={[styles.body, { color: theme.mutedInk }]}>
              We sent a verification link to:
            </Text>

            <View
              style={[
                styles.emailPill,
                { backgroundColor: theme.surfaceAlt, borderColor: theme.ink },
              ]}
            >
              <Text style={[styles.emailText, { color: theme.ink }]}>
                {firebaseUser?.email}
              </Text>
            </View>

            <Text style={[styles.hint, { color: theme.mutedInk }]}>
              Open your inbox, tap the verification link, and then tap the green
              button below to enter Crocodile Pay.
            </Text>

            <View style={styles.actions}>
              <NeoButton
                label="I've Verified — Enter Swamp 🐊"
                variant="primary"
                loading={checking}
                onPress={handleCheckVerified}
              />
              <NeoButton
                label={
                  cooldown > 0
                    ? `Resend Email (${cooldown}s)`
                    : 'Resend Verification Email'
                }
                variant="warning"
                disabled={cooldown > 0}
                loading={resending}
                onPress={handleResend}
              />
              <NeoButton
                label="Use a Different Email"
                variant="surface"
                compact
                onPress={() => signOutUser()}
              />
            </View>
          </BlurView>
        </NeoCard>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  bgGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 360,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  cardOuter: {
    padding: 0,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.78)',
  },
  inner: {
    padding: 22,
    alignItems: 'center',
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 26,
    marginTop: 14,
  },
  body: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    marginTop: 6,
  },
  emailPill: {
    marginTop: 8,
    marginBottom: 12,
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  emailText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 14,
  },
  hint: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  actions: {
    width: '100%',
    gap: 10,
  },
});
