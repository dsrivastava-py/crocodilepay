import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import {
  AvatarId,
  GatewayResponse,
  MerchantDetails,
  PaymentRequest,
  PaymentRequestStatus,
  UserMode,
  UserProfile,
} from '../types';
import { generatePairingCode, normalizePairingCode } from '../utils/pairingCode';
import {
  isSuperAdminEmail,
  resolveLockedUserMode,
  SUPER_ADMIN_DEFAULT_NAME,
  SUPER_ADMIN_DEFAULT_TAGLINE,
} from '../utils/roles';

const USERS_COL = 'users';
const PAIRING_COL = 'pairing_codes';
const REQUESTS_COL = 'payment_requests';
const SWAMP_CONFIG_DOC = 'swamp_config/primary_crocodile';
const REQUEST_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes

export interface PrimaryCrocodileRegistry {
  crocodileUid: string;
  crocodileName: string;
  crocodileEmail: string;
  pairingCode: string;
  updatedAt: number;
}

function docExists(snap: { exists: boolean | (() => boolean) }): boolean {
  return typeof snap.exists === 'function' ? snap.exists() : Boolean(snap.exists);
}

export function onAuthStateChanged(
  callback: (user: FirebaseAuthTypes.User | null) => void
) {
  return auth().onAuthStateChanged(callback);
}

/**
 * Sends a Firebase email verification link to the currently signed-in user.
 */
export async function sendVerificationEmail(): Promise<void> {
  const user = auth().currentUser;
  if (!user) throw new Error('No signed-in user found.');
  await user.sendEmailVerification();
}

/**
 * Reloads the current Firebase Auth user and refreshes their ID token so
 * `emailVerified` and Firestore's `request.auth.token.email_verified` update immediately.
 */
export async function reloadAndCheckEmailVerified(): Promise<boolean> {
  const user = auth().currentUser;
  if (!user) return false;
  await user.reload();
  await user.getIdToken(true);
  return Boolean(auth().currentUser?.emailVerified);
}

/**
 * Sends a Firebase password reset link to the specified email address.
 */
export async function sendPasswordReset(email: string): Promise<void> {
  const clean = email.trim().toLowerCase();
  if (!clean) throw new Error('Please enter your email address first.');
  await auth().sendPasswordResetEmail(clean);
}

export async function getPrimaryCrocodileRegistry(): Promise<PrimaryCrocodileRegistry | null> {
  try {
    const snap = await firestore().doc(SWAMP_CONFIG_DOC).get();
    if (!docExists(snap)) return null;
    return snap.data() as PrimaryCrocodileRegistry;
  } catch {
    return null;
  }
}

export function subscribeToPrimaryCrocodile(
  onUpdate: (reg: PrimaryCrocodileRegistry | null) => void
) {
  return firestore()
    .doc(SWAMP_CONFIG_DOC)
    .onSnapshot(
      (snap) => {
        onUpdate(docExists(snap) ? (snap.data() as PrimaryCrocodileRegistry) : null);
      },
      (err) => {
        console.warn('[Firestore] subscribeToPrimaryCrocodile error:', err.message);
      }
    );
}

export async function publishPrimaryCrocodileRegistry(
  profile: UserProfile
): Promise<void> {
  if (profile.activeMode !== 'crocodile') return;
  const payload: PrimaryCrocodileRegistry = {
    crocodileUid: profile.uid,
    crocodileName: profile.displayName,
    crocodileEmail: profile.email,
    pairingCode: profile.pairingCode,
    updatedAt: Date.now(),
  };
  await firestore().doc(SWAMP_CONFIG_DOC).set(payload, { merge: true });
}

/**
 * Signs up a user with automatic email-locked role assignment AND sends a
 * Firebase verification email immediately.
 * Primary Crocodile registry & pairing code doc are published once verified.
 */
export async function ensureUserProfileExists(
  user: FirebaseAuthTypes.User,
  preferredName?: string
): Promise<UserProfile> {
  const uid = user.uid;
  const normalizedEmail = (user.email || '').trim().toLowerCase();
  const adminAccount = isSuperAdminEmail(normalizedEmail);
  const lockedMode: UserMode = resolveLockedUserMode(normalizedEmail);
  const pairingCode = generatePairingCode();

  let autoPairedUid: string | null = null;
  let autoPairedName: string | null = null;

  const resolvedName = adminAccount
    ? preferredName?.trim() || user.displayName?.trim() || SUPER_ADMIN_DEFAULT_NAME
    : preferredName?.trim() ||
      user.displayName?.trim() ||
      (lockedMode === 'crocodile' ? 'Apex Croc' : 'Swamp Member');

  if (adminAccount) {
    // Super-Admin is strictly self-paired so test transactions never leak to Original Crocodile
    autoPairedUid = uid;
    autoPairedName = `${resolvedName} (Sandbox)`;
  } else if (lockedMode === 'croc_holder') {
    const primaryCroc = await getPrimaryCrocodileRegistry();
    if (primaryCroc && primaryCroc.crocodileUid !== uid) {
      autoPairedUid = primaryCroc.crocodileUid;
      autoPairedName = primaryCroc.crocodileName;
    }
  }

  const profile: UserProfile = {
    uid,
    email: normalizedEmail,
    displayName: resolvedName,
    tagline: adminAccount
      ? SUPER_ADMIN_DEFAULT_TAGLINE
      : lockedMode === 'crocodile'
      ? 'Chief Fortuner Bank 🐊'
      : 'Dagger Card Holder 🚙',
    avatarId: (adminAccount || lockedMode === 'crocodile'
      ? 'apex_croc'
      : 'baby_croc') as AvatarId,
    activeMode: lockedMode,
    themeId: 'swamp_mint',
    cardSkinId: 'dagger_obsidian',
    sfxEnabled: true,
    pairingCode,
    pairedCrocodileUid: autoPairedUid,
    pairedCrocodileName: autoPairedName,
    oneSignalPlayerId: '',
    createdAt: Date.now(),
  };

  await firestore().collection(USERS_COL).doc(uid).set(profile, { merge: true });
  return profile;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<UserProfile> {
  const normalizedEmail = email.trim().toLowerCase();
  const adminAccount = isSuperAdminEmail(normalizedEmail);

  const cred = await auth().createUserWithEmailAndPassword(
    normalizedEmail,
    password
  );

  const profile = await ensureUserProfileExists(cred.user, displayName);

  // Trigger real Firebase verification email for regular accounts (Super-Admin bypasses)
  if (!adminAccount) {
    await cred.user.sendEmailVerification().catch(() => {});
  }

  return profile;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<FirebaseAuthTypes.UserCredential> {
  return auth().signInWithEmailAndPassword(email.trim().toLowerCase(), password);
}

export async function signOutUser(): Promise<void> {
  await auth().signOut();
}

export function subscribeToUserProfile(
  uid: string,
  onUpdate: (profile: UserProfile | null) => void
) {
  return firestore()
    .collection(USERS_COL)
    .doc(uid)
    .onSnapshot(
      (snap) => {
        if (!docExists(snap)) {
          onUpdate(null);
          return;
        }
        onUpdate(snap.data() as UserProfile);
      },
      (err) => {
        console.warn('[Firestore] subscribeToUserProfile error:', err.message);
      }
    );
}

export async function syncCrocodileDirectories(
  profile: UserProfile
): Promise<void> {
  // Super-Admin NEVER publishes to primary_crocodile so regular Croc Holders never pair to sandbox
  if (profile.activeMode !== 'crocodile' || isSuperAdminEmail(profile.email)) {
    return;
  }
  await publishPrimaryCrocodileRegistry(profile);
  if (profile.pairingCode) {
    await firestore()
      .collection(PAIRING_COL)
      .doc(profile.pairingCode)
      .set(
        {
          crocodileUid: profile.uid,
          displayName: profile.displayName,
          updatedAt: Date.now(),
        },
        { merge: true }
      );
  }
}

export async function switchSuperAdminMode(
  uid: string,
  email: string,
  nextMode: UserMode
): Promise<void> {
  if (!isSuperAdminEmail(email)) {
    throw new Error('Mode switching is only enabled for the Super-Admin sandbox account.');
  }
  await firestore().collection(USERS_COL).doc(uid).update({
    activeMode: nextMode,
    pairedCrocodileUid: uid,
  });
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<UserProfile>
): Promise<void> {
  const safeUpdates = { ...updates };
  delete safeUpdates.activeMode;

  await firestore().collection(USERS_COL).doc(uid).update(safeUpdates);

  if (safeUpdates.displayName) {
    const snap = await firestore().collection(USERS_COL).doc(uid).get();
    const data = docExists(snap) ? (snap.data() as UserProfile) : undefined;
    if (data?.activeMode === 'crocodile') {
      await syncCrocodileDirectories({
        ...data,
        displayName: safeUpdates.displayName,
      });
    }
  }
}

export async function getUserProfileOnce(
  uid: string
): Promise<UserProfile | null> {
  const snap = await firestore().collection(USERS_COL).doc(uid).get();
  return docExists(snap) ? (snap.data() as UserProfile) : null;
}

export async function pairWithCrocodileByCode(
  crocHolderUid: string,
  rawCode: string
): Promise<{ crocodileUid: string; crocodileName: string }> {
  const code = normalizePairingCode(rawCode);
  if (code.length !== 6) {
    throw new Error('Pairing code must be exactly 6 characters (e.g. CR8K4M).');
  }

  const codeDoc = await firestore().collection(PAIRING_COL).doc(code).get();
  if (!docExists(codeDoc)) {
    throw new Error(`No Crocodile found with pairing code "${code}".`);
  }

  const { crocodileUid, displayName } = codeDoc.data() as {
    crocodileUid: string;
    displayName: string;
  };

  if (crocodileUid === crocHolderUid) {
    throw new Error("You can't pair with your own Swamp Pairing Code!");
  }

  await firestore()
    .collection(USERS_COL)
    .doc(crocHolderUid)
    .update({
      pairedCrocodileUid: crocodileUid,
      pairedCrocodileName: displayName || 'Crocodile',
    });

  return { crocodileUid, crocodileName: displayName || 'Crocodile' };
}

export async function unpairFromCrocodile(crocHolderUid: string): Promise<void> {
  await firestore().collection(USERS_COL).doc(crocHolderUid).update({
    pairedCrocodileUid: null,
    pairedCrocodileName: null,
  });
}

export function subscribeToPairedCrocHolders(
  crocodileUid: string,
  onUpdate: (holders: UserProfile[]) => void
) {
  return firestore()
    .collection(USERS_COL)
    .where('pairedCrocodileUid', '==', crocodileUid)
    .onSnapshot(
      (snapshot) => {
        const list: UserProfile[] = snapshot.docs.map(
          (doc) => doc.data() as UserProfile
        );
        onUpdate(list);
      },
      (err) => {
        console.warn('[Firestore] subscribeToPairedCrocHolders error:', err.message);
      }
    );
}

export function subscribeToPaymentRequests(
  uid: string,
  mode: UserMode,
  onUpdate: (requests: PaymentRequest[]) => void
) {
  const field = mode === 'crocodile' ? 'crocodileUid' : 'crocHolderUid';
  let activeUnsub: (() => void) | null = null;

  const processDocs = (docs: { id: string; data: () => unknown }[]) => {
    const now = Date.now();
    const items: PaymentRequest[] = docs
      .map((doc) => {
        const data = doc.data() as PaymentRequest;
        return { ...data, requestId: doc.id };
      })
      .sort(
        (a, b) => (b.timestamps?.createdAt || 0) - (a.timestamps?.createdAt || 0)
      );

    for (const req of items) {
      if (
        req.status === 'PENDING' &&
        req.timestamps?.expiresAt &&
        now > req.timestamps.expiresAt
      ) {
        firestore()
          .collection(REQUESTS_COL)
          .doc(req.requestId)
          .update({
            status: 'EXPIRED',
            'timestamps.resolvedAt': now,
          })
          .catch(() => {});
      }
    }

    onUpdate(items);
  };

  activeUnsub = firestore()
    .collection(REQUESTS_COL)
    .where(field, '==', uid)
    .orderBy('timestamps.createdAt', 'desc')
    .limit(50)
    .onSnapshot(
      (snapshot) => processDocs(snapshot.docs),
      (err) => {
        console.warn(
          '[Firestore] Indexed query error, activating fallback listener:',
          err.message
        );
        activeUnsub = firestore()
          .collection(REQUESTS_COL)
          .where(field, '==', uid)
          .limit(50)
          .onSnapshot(
            (fallbackSnap) => processDocs(fallbackSnap.docs),
            (fallbackErr) => {
              console.warn(
                '[Firestore] Fallback query error:',
                fallbackErr.message
              );
            }
          );
      }
    );

  return () => {
    if (activeUnsub) {
      activeUnsub();
    }
  };
}

export async function createPaymentRequest(params: {
  crocHolder: UserProfile;
  crocodileUid: string;
  crocodileName: string;
  merchantDetails: MerchantDetails;
  amount: number;
  comment: string;
}): Promise<PaymentRequest> {
  const docRef = firestore().collection(REQUESTS_COL).doc();
  const now = Date.now();

  const payload: PaymentRequest = {
    requestId: docRef.id,
    crocHolderUid: params.crocHolder.uid,
    crocHolderName: params.crocHolder.displayName,
    crocodileUid: params.crocodileUid,
    crocodileName: params.crocodileName,
    merchantDetails: params.merchantDetails,
    amount: params.amount,
    displayCurrency: 'USD',
    executionCurrency: 'INR',
    comment: params.comment.trim() || 'Quick chomp payment',
    status: 'PENDING',
    gatewayResponse: {
      txnId: null,
      txnRef: null,
      responseCode: null,
      rawResponseString: null,
    },
    timestamps: {
      createdAt: now,
      resolvedAt: null,
      expiresAt: now + REQUEST_EXPIRY_MS,
    },
  };

  await docRef.set(payload);
  return payload;
}

export async function updatePaymentRequestStatus(
  requestId: string,
  status: PaymentRequestStatus,
  gatewayResponse?: GatewayResponse
): Promise<void> {
  const isTerminal =
    status === 'PAID' ||
    status === 'UNPAID_CANCELLED' ||
    status === 'UNPAID_FAILED' ||
    status === 'BANK_PENDING' ||
    status === 'EXPIRED';

  const updateData: Record<string, unknown> = {
    status,
  };

  if (isTerminal) {
    updateData['timestamps.resolvedAt'] = Date.now();
  }

  if (gatewayResponse) {
    updateData.gatewayResponse = gatewayResponse;
  }

  await firestore().collection(REQUESTS_COL).doc(requestId).update(updateData);
}

export async function markRequestPaidManually(requestId: string): Promise<void> {
  await updatePaymentRequestStatus(requestId, 'PAID', {
    txnId: `MANUAL-${Date.now().toString().slice(-6)}`,
    txnRef: 'MANUAL_OVERRIDE',
    responseCode: '00',
    rawResponseString: 'Status=SUCCESS&source=MANUAL_OVERRIDE',
  });
}
