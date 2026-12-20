import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AvatarSvg } from '../components/AvatarSvg';
import { NeoButton } from '../components/NeoButton';
import { NeoCard } from '../components/NeoCard';
import { useApp } from '../context/AppContext';
import {
  sendPasswordReset,
  signInWithEmail,
  signUpWithEmail,
} from '../services/firebase';
import { FONTS, NEO_STYLE } from '../theme/palettes';
import { formatAuthError } from '../utils/authErrors';
import { isDesignatedCrocodileEmail, isSuperAdminEmail } from '../utils/roles';

export const AuthScreen: React.FC = () => {
  const { theme } = useApp();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Forgot Password modal state
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const willBeCrocodile = isDesignatedCrocodileEmail(email);
  const willBeSuperAdmin = isSuperAdminEmail(email);

  const handleSubmit = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      Alert.alert('Missing Info', 'Please enter both email and password.');
      return;
    }

    if (isSignUp) {
      if (!displayName.trim()) {
        Alert.alert(
          'Missing Name',
          'Enter your name so it can be embossed on your Dagger Edition Card.'
        );
        return;
      }
      if (password.length < 6) {
        Alert.alert('Weak Password', 'Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        Alert.alert('Password Mismatch', 'Both password fields must match.');
        return;
      }
    }

    setLoading(true);
    try {
      if (isSignUp) {
        await signUpWithEmail(cleanEmail, password, displayName);
      } else {
        await signInWithEmail(cleanEmail, password);
      }
    } catch (err) {
      Alert.alert('Swamp Gate Blocked', formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReset = () => {
    setResetEmail(email.trim());
    setResetModalOpen(true);
  };

  const handleSendReset = async () => {
    if (!resetEmail.trim()) {
      Alert.alert('Enter Email', 'Please type your registered email address.');
      return;
    }
    setResetLoading(true);
    try {
      await sendPasswordReset(resetEmail);
      setResetModalOpen(false);
      Alert.alert(
        'Reset Link Sent! 📬',
        `Check ${resetEmail.trim()} (and Spam) for your Firebase password reset link.`
      );
    } catch (err) {
      Alert.alert('Reset Failed', formatAuthError(err));
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.canvas }]}>
      <LinearGradient
        colors={[
          'rgba(46, 204, 113, 0.25)',
          'rgba(241, 196, 15, 0.14)',
          'transparent',
        ]}
        style={styles.bgGlow}
        pointerEvents="none"
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.hero}>
            <AvatarSvg
              avatarId={willBeCrocodile ? 'apex_croc' : 'fortuner_pearl'}
              size={84}
              borderColor={theme.ink}
            />
            <Text style={[styles.brand, { color: theme.ink }]}>
              CROCODILE PAY
            </Text>
            <Text style={[styles.tagline, { color: theme.mutedInk }]}>
              Dagger Edition • Remote UPI QR Relay 🐊🚙
            </Text>
          </View>

          <NeoCard backgroundColor="transparent" style={styles.glassCardOuter}>
            <BlurView
              experimentalBlurMethod="dimezisBlurView"
              intensity={42}
              tint={theme.isDark ? 'dark' : 'light'}
              style={styles.glassInner}
            >
              <View style={styles.tabRow}>
                <Pressable
                  onPress={() => setIsSignUp(false)}
                  style={[
                    styles.tabBtn,
                    {
                      backgroundColor: !isSignUp ? theme.primary : theme.surfaceAlt,
                      borderColor: theme.ink,
                    },
                  ]}
                >
                  <Text style={styles.tabText}>Sign In</Text>
                </Pressable>
                <Pressable
                  onPress={() => setIsSignUp(true)}
                  style={[
                    styles.tabBtn,
                    {
                      backgroundColor: isSignUp ? theme.primary : theme.surfaceAlt,
                      borderColor: theme.ink,
                    },
                  ]}
                >
                  <Text style={styles.tabText}>Join Swamp</Text>
                </Pressable>
              </View>

              {isSignUp && (
                <>
                  <Text style={[styles.label, { color: theme.ink }]}>
                    Your Name (Embossed on Your Dagger Card)
                  </Text>
                  <TextInput
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="e.g. Aarav, Riya, Devansh"
                    placeholderTextColor={theme.mutedInk}
                    style={[
                      styles.input,
                      {
                        color: theme.ink,
                        borderColor: theme.ink,
                        backgroundColor: theme.surface,
                      },
                    ]}
                  />
                </>
              )}

              <Text style={[styles.label, { color: theme.ink }]}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={theme.mutedInk}
                keyboardType="email-address"
                autoCapitalize="none"
                style={[
                  styles.input,
                  {
                    color: theme.ink,
                    borderColor: theme.ink,
                    backgroundColor: theme.surface,
                  },
                ]}
              />

              {email.trim().length > 3 && (
                <View
                  style={[
                    styles.roleNotice,
                    {
                      backgroundColor: willBeSuperAdmin ? '#EDE9FE' : willBeCrocodile ? '#D8F1DF' : '#FEF3C7',
                      borderColor: theme.ink,
                    },
                  ]}
                >
                  <Text style={styles.roleNoticeText}>
                    {willBeCrocodile
                      ? '🐊 Designated Crocodile ID Detected (Payer Mode)'
                      : '🚙 Croc Holder Account (QR Scanner + Auto-Paired)'}
                  </Text>
                </View>
              )}

              <Text style={[styles.label, { color: theme.ink }]}>Password</Text>
              <View
                style={[
                  styles.passwordWrap,
                  { borderColor: theme.ink, backgroundColor: theme.surface },
                ]}
              >
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={theme.mutedInk}
                  secureTextEntry={!showPassword}
                  style={[styles.passwordInput, { color: theme.ink }]}
                />
                <Pressable
                  onPress={() => setShowPassword((s) => !s)}
                  style={styles.eyeBtn}
                >
                  <Text style={styles.eyeText}>
                    {showPassword ? '🙈' : '👁️'}
                  </Text>
                </Pressable>
              </View>

              {isSignUp && (
                <>
                  <Text style={[styles.label, { color: theme.ink }]}>
                    Confirm Password
                  </Text>
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Re-enter password"
                    placeholderTextColor={theme.mutedInk}
                    secureTextEntry={!showPassword}
                    style={[
                      styles.input,
                      {
                        color: theme.ink,
                        borderColor: theme.ink,
                        backgroundColor: theme.surface,
                      },
                    ]}
                  />
                </>
              )}

              {!isSignUp && (
                <Pressable onPress={handleOpenReset} style={styles.forgotLink}>
                  <Text style={[styles.forgotText, { color: theme.ink }]}>
                    Forgot Password?
                  </Text>
                </Pressable>
              )}

              <View style={{ marginTop: 14 }}>
                <NeoButton
                  label={
                    isSignUp
                      ? 'Create Account & Verify Email 🐊'
                      : 'Sign In to Swamp'
                  }
                  variant="primary"
                  loading={loading}
                  onPress={handleSubmit}
                />
              </View>
            </BlurView>
          </NeoCard>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Forgot Password Modal */}
      <Modal
        visible={resetModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setResetModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalWrap}>
            <NeoCard backgroundColor={theme.surface}>
              <Text style={[styles.modalTitle, { color: theme.ink }]}>
                🔑 Reset Password
              </Text>
              <Text style={[styles.modalDesc, { color: theme.mutedInk }]}>
                Enter your registered email and Firebase will send you a
                password reset link for free.
              </Text>
              <TextInput
                value={resetEmail}
                onChangeText={setResetEmail}
                placeholder="you@example.com"
                placeholderTextColor={theme.mutedInk}
                keyboardType="email-address"
                autoCapitalize="none"
                style={[
                  styles.input,
                  {
                    color: theme.ink,
                    borderColor: theme.ink,
                    backgroundColor: theme.canvas,
                    marginBottom: 14,
                  },
                ]}
              />
              <View style={{ gap: 10 }}>
                <NeoButton
                  label="Send Reset Email"
                  variant="primary"
                  loading={resetLoading}
                  onPress={handleSendReset}
                />
                <NeoButton
                  label="Cancel"
                  variant="surface"
                  compact
                  onPress={() => setResetModalOpen(false)}
                />
              </View>
            </NeoCard>
          </View>
        </View>
      </Modal>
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
  scroll: {
    padding: 20,
    paddingTop: 28,
    justifyContent: 'center',
  },
  hero: {
    alignItems: 'center',
    marginBottom: 20,
  },
  brand: {
    fontFamily: FONTS.display,
    fontSize: 32,
    marginTop: 10,
    letterSpacing: 0.8,
  },
  tagline: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    marginTop: 4,
  },
  glassCardOuter: {
    padding: 0,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.74)',
  },
  glassInner: {
    padding: 18,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 14,
    color: '#14241B',
  },
  label: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: FONTS.body,
    fontSize: 15,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: NEO_STYLE.borderWidth,
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 11,
    fontFamily: FONTS.body,
    fontSize: 15,
  },
  eyeBtn: {
    padding: 6,
  },
  eyeText: {
    fontSize: 18,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: 8,
    paddingVertical: 2,
  },
  forgotText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12.5,
    textDecorationLine: 'underline',
  },
  roleNotice: {
    marginTop: 10,
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  roleNoticeText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 11.5,
    color: '#14241B',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 20, 25, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  modalWrap: {
    width: '100%',
  },
  modalTitle: {
    fontFamily: FONTS.display,
    fontSize: 22,
    marginBottom: 6,
  },
  modalDesc: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    marginBottom: 12,
    lineHeight: 19,
  },
});
