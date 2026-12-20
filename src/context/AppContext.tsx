import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FirebaseAuthTypes } from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import {
  CelebrationPayload,
  InterruptedTransaction,
  PaymentRequest,
  PaymentRequestStatus,
  UserMode,
  UserProfile,
} from '../types';
import { THEME_PALETTES, ThemePalette } from '../theme/palettes';
import {
  ensureUserProfileExists,
  markRequestPaidManually,
  onAuthStateChanged,
  reloadAndCheckEmailVerified,
  subscribeToPairedCrocHolders,
  subscribeToPaymentRequests,
  subscribeToPrimaryCrocodile,
  subscribeToUserProfile,
  switchSuperAdminMode,
  syncCrocodileDirectories,
  updatePaymentRequestStatus,
} from '../services/firebase';
import { initOneSignal, syncOneSignalPlayerId } from '../services/oneSignal';
import {
  clearInterruptedTransaction,
  getInterruptedTransaction,
} from '../services/upiLauncher';
import {
  isSuperAdminEmail,
  resolveLockedUserMode,
  SUPER_ADMIN_DEFAULT_NAME,
} from '../utils/roles';
import { playCartoonFeedback } from '../utils/soundEffects';

interface AppContextValue {
  firebaseUser: FirebaseAuthTypes.User | null;
  emailVerified: boolean;
  isSuperAdmin: boolean;
  refreshEmailVerification: () => Promise<boolean>;
  toggleSuperAdminMode: (nextMode?: UserMode) => Promise<void>;
  profile: UserProfile | null;
  authLoading: boolean;
  theme: ThemePalette;
  requests: PaymentRequest[];
  pairedHolders: UserProfile[];
  celebration: CelebrationPayload | null;
  triggerCelebration: (payload: CelebrationPayload) => void;
  dismissCelebration: () => void;
  interruptedTx: InterruptedTransaction | null;
  resolveInterruptedTx: (action: 'PAID' | 'CANCELLED') => Promise<void>;
  dismissInterruptedTx: () => Promise<void>;
  deepLinkRequestId: string | null;
  clearDeepLinkRequestId: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [firebaseUser, setFirebaseUser] =
    useState<FirebaseAuthTypes.User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [pairedHolders, setPairedHolders] = useState<UserProfile[]>([]);
  const [celebration, setCelebration] = useState<CelebrationPayload | null>(
    null
  );
  const [interruptedTx, setInterruptedTx] =
    useState<InterruptedTransaction | null>(null);
  const [deepLinkRequestId, setDeepLinkRequestId] = useState<string | null>(
    null
  );

  const prevStatusMapRef = useRef<Map<string, PaymentRequestStatus>>(new Map());
  const initialRequestsLoadedRef = useRef(false);
  const bootstrappingUidRef = useRef<string | null>(null);

  const isSuperAdmin = useMemo(
    () => isSuperAdminEmail(firebaseUser?.email || profile?.email),
    [firebaseUser?.email, profile?.email]
  );

  useEffect(() => {
    initOneSignal((reqId) => {
      if (reqId) setDeepLinkRequestId(reqId);
    });
  }, []);

  useEffect(() => {
    getInterruptedTransaction().then((tx) => {
      if (tx) setInterruptedTx(tx);
    });
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged((user) => {
      setFirebaseUser(user);
      // Super-Admin test account (admin@crocodilepay.in) bypasses email verification
      setEmailVerified(
        Boolean(user?.emailVerified) || isSuperAdminEmail(user?.email)
      );
      if (!user) {
        setProfile(null);
        setRequests([]);
        setPairedHolders([]);
        setAuthLoading(false);
        prevStatusMapRef.current.clear();
        initialRequestsLoadedRef.current = false;
        bootstrappingUidRef.current = null;
      }
    });
    return unsub;
  }, []);

  const refreshEmailVerification = useCallback(async () => {
    if (isSuperAdminEmail(firebaseUser?.email)) {
      setEmailVerified(true);
      return true;
    }
    const verified = await reloadAndCheckEmailVerified();
    setEmailVerified(verified);
    return verified;
  }, [firebaseUser?.email]);

  useEffect(() => {
    if (!firebaseUser) return;

    syncOneSignalPlayerId(firebaseUser.uid).catch(() => {});

    const unsub = subscribeToUserProfile(firebaseUser.uid, (prof) => {
      if (prof) {
        const email = firebaseUser.email || prof.email;
        const adminAccount = isSuperAdminEmail(email);
        const effectiveMode = resolveLockedUserMode(email, prof.activeMode);

        const nextProfile: UserProfile = {
          ...prof,
          activeMode: effectiveMode,
          // Guarantee Super-Admin is always self-paired for strict sandbox isolation
          pairedCrocodileUid: adminAccount
            ? firebaseUser.uid
            : prof.pairedCrocodileUid,
          pairedCrocodileName: adminAccount
            ? `${prof.displayName || SUPER_ADMIN_DEFAULT_NAME} (Sandbox)`
            : prof.pairedCrocodileName,
        };
        setProfile(nextProfile);
        setAuthLoading(false);
      } else {
        // Auto-bootstrap profile if user was created directly in Firebase Console
        if (bootstrappingUidRef.current !== firebaseUser.uid) {
          bootstrappingUidRef.current = firebaseUser.uid;
          ensureUserProfileExists(firebaseUser)
            .catch((err) => {
              console.warn('[Firestore] ensureUserProfileExists failed:', err);
              setProfile(null);
              setAuthLoading(false);
            });
        }
      }
    });
    return unsub;
  }, [firebaseUser]);

  // Keep Super-Admin's Firestore doc strictly self-paired (never linked to Original Crocodile)
  useEffect(() => {
    if (!profile || !isSuperAdmin) return;
    if (profile.pairedCrocodileUid !== profile.uid) {
      firestore()
        .collection('users')
        .doc(profile.uid)
        .update({
          pairedCrocodileUid: profile.uid,
          pairedCrocodileName: `${profile.displayName || SUPER_ADMIN_DEFAULT_NAME} (Sandbox)`,
        })
        .catch(() => {});
    }
  }, [profile?.uid, profile?.pairedCrocodileUid, profile?.displayName, isSuperAdmin]);

  // Publish Original Crocodile auto-pairing directory once email is verified
  // (Super-Admin is explicitly excluded so regular Croc Holders NEVER pair to Toyota Randhani)
  useEffect(() => {
    if (
      !profile ||
      !emailVerified ||
      isSuperAdmin ||
      profile.activeMode !== 'crocodile'
    ) {
      return;
    }
    syncCrocodileDirectories(profile).catch(() => {});
  }, [
    profile?.uid,
    profile?.displayName,
    profile?.activeMode,
    emailVerified,
    isSuperAdmin,
  ]);

  // Auto-pair regular Croc Holders to the single Original Crocodile automatically
  // (Super-Admin is explicitly excluded so test requests stay 100% isolated)
  useEffect(() => {
    if (
      !profile ||
      !emailVerified ||
      isSuperAdmin ||
      profile.activeMode !== 'croc_holder'
    ) {
      return;
    }

    const unsub = subscribeToPrimaryCrocodile((reg) => {
      if (!reg || reg.crocodileUid === profile.uid) return;
      if (
        profile.pairedCrocodileUid !== reg.crocodileUid ||
        profile.pairedCrocodileName !== reg.crocodileName
      ) {
        firestore()
          .collection('users')
          .doc(profile.uid)
          .update({
            pairedCrocodileUid: reg.crocodileUid,
            pairedCrocodileName: reg.crocodileName,
          })
          .catch(() => {});
      }
    });

    return unsub;
  }, [
    profile?.uid,
    profile?.activeMode,
    profile?.pairedCrocodileUid,
    profile?.pairedCrocodileName,
    emailVerified,
    isSuperAdmin,
  ]);

  const toggleSuperAdminMode = useCallback(
    async (explicitMode?: UserMode) => {
      if (!profile || !isSuperAdmin) return;
      const nextMode: UserMode =
        explicitMode ||
        (profile.activeMode === 'crocodile' ? 'croc_holder' : 'crocodile');
      playCartoonFeedback('chomp', profile.sfxEnabled);
      await switchSuperAdminMode(profile.uid, profile.email, nextMode);
    },
    [profile, isSuperAdmin]
  );

  // Real-time Payment Requests listener (only after email is verified or Super-Admin)
  useEffect(() => {
    if (!profile || !emailVerified) return;

    initialRequestsLoadedRef.current = false;
    prevStatusMapRef.current.clear();

    const unsub = subscribeToPaymentRequests(
      profile.uid,
      profile.activeMode,
      (nextRequests) => {
        if (initialRequestsLoadedRef.current) {
          for (const req of nextRequests) {
            const prevStatus = prevStatusMapRef.current.get(req.requestId);
            if (prevStatus && prevStatus !== req.status) {
              if (req.status === 'PAID') {
                playCartoonFeedback('victory', profile.sfxEnabled);
                setCelebration({
                  type: 'PAID',
                  amount: req.amount,
                  merchantName: req.merchantDetails.merchantName,
                  txnId: req.gatewayResponse.txnId,
                  subtitle:
                    profile.activeMode === 'croc_holder'
                      ? `${req.crocodileName} chomped this bill!`
                      : `Paid for ${req.crocHolderName}`,
                });
              } else if (
                req.status === 'UNPAID_CANCELLED' ||
                req.status === 'UNPAID_FAILED'
              ) {
                playCartoonFeedback('sad_hiss', profile.sfxEnabled);
                setCelebration({
                  type: req.status === 'UNPAID_FAILED' ? 'FAILED' : 'CANCELLED',
                  amount: req.amount,
                  merchantName: req.merchantDetails.merchantName,
                  subtitle:
                    req.status === 'UNPAID_FAILED'
                      ? 'The UPI app reported a failure.'
                      : 'Cancelled before completing UPI PIN.',
                });
              }
            }
          }
        }

        const nextMap = new Map<string, PaymentRequestStatus>();
        for (const req of nextRequests) {
          nextMap.set(req.requestId, req.status);
        }
        prevStatusMapRef.current = nextMap;
        initialRequestsLoadedRef.current = true;
        setRequests(nextRequests);
      }
    );

    return unsub;
  }, [profile?.uid, profile?.activeMode, profile?.sfxEnabled, emailVerified]);

  useEffect(() => {
    if (!profile || !emailVerified || profile.activeMode !== 'crocodile') {
      setPairedHolders([]);
      return;
    }
    const unsub = subscribeToPairedCrocHolders(profile.uid, setPairedHolders);
    return unsub;
  }, [profile?.uid, profile?.activeMode, emailVerified]);

  const theme = useMemo<ThemePalette>(() => {
    const id = profile?.themeId || 'swamp_mint';
    return THEME_PALETTES[id] || THEME_PALETTES.swamp_mint;
  }, [profile?.themeId]);

  const triggerCelebration = useCallback((payload: CelebrationPayload) => {
    setCelebration(payload);
  }, []);

  const dismissCelebration = useCallback(() => {
    setCelebration(null);
  }, []);

  const resolveInterruptedTx = useCallback(
    async (action: 'PAID' | 'CANCELLED') => {
      if (!interruptedTx) return;
      if (action === 'PAID') {
        await markRequestPaidManually(interruptedTx.requestId);
      } else {
        await updatePaymentRequestStatus(
          interruptedTx.requestId,
          'UNPAID_CANCELLED'
        );
      }
      await clearInterruptedTransaction();
      setInterruptedTx(null);
    },
    [interruptedTx]
  );

  const dismissInterruptedTx = useCallback(async () => {
    await clearInterruptedTransaction();
    setInterruptedTx(null);
  }, []);

  const clearDeepLinkRequestId = useCallback(() => {
    setDeepLinkRequestId(null);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      firebaseUser,
      emailVerified,
      isSuperAdmin,
      refreshEmailVerification,
      toggleSuperAdminMode,
      profile,
      authLoading,
      theme,
      requests,
      pairedHolders,
      celebration,
      triggerCelebration,
      dismissCelebration,
      interruptedTx,
      resolveInterruptedTx,
      dismissInterruptedTx,
      deepLinkRequestId,
      clearDeepLinkRequestId,
    }),
    [
      firebaseUser,
      emailVerified,
      isSuperAdmin,
      refreshEmailVerification,
      toggleSuperAdminMode,
      profile,
      authLoading,
      theme,
      requests,
      pairedHolders,
      celebration,
      triggerCelebration,
      dismissCelebration,
      interruptedTx,
      resolveInterruptedTx,
      dismissInterruptedTx,
      deepLinkRequestId,
      clearDeepLinkRequestId,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
