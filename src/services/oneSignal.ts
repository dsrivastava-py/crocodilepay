import { OneSignal } from 'react-native-onesignal';
import { PaymentRequest, PaymentRequestStatus } from '../types';
import { formatUsdMask } from '../utils/currency';
import { updateUserProfile } from './firebase';

const ONESIGNAL_APP_ID = process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID || '';
const ONESIGNAL_REST_API_KEY =
  process.env.EXPO_PUBLIC_ONESIGNAL_REST_API_KEY || '';

let isInitialized = false;

/**
 * Initializes OneSignal v5 SDK and listens for push tap deep links.
 */
export function initOneSignal(
  onNotificationTap: (requestId: string | null) => void
): void {
  if (isInitialized || !ONESIGNAL_APP_ID || ONESIGNAL_APP_ID.includes('YOUR_')) {
    return;
  }

  try {
    OneSignal.initialize(ONESIGNAL_APP_ID);
    OneSignal.Notifications.requestPermission(true);

    OneSignal.Notifications.addEventListener('click', (event) => {
      const additionalData = event.notification.additionalData as
        | { requestId?: string }
        | undefined;
      onNotificationTap(additionalData?.requestId ?? null);
    });

    isInitialized = true;
  } catch (err) {
    console.warn('[OneSignal] init error:', err);
  }
}

/**
 * Syncs the current device's OneSignal Push Subscription ID into Firestore.
 */
export async function syncOneSignalPlayerId(uid: string): Promise<string> {
  if (!ONESIGNAL_APP_ID || ONESIGNAL_APP_ID.includes('YOUR_')) {
    return '';
  }

  try {
    OneSignal.login(uid);
    const subId = await OneSignal.User.pushSubscription.getIdAsync();
    if (subId) {
      await updateUserProfile(uid, { oneSignalPlayerId: subId });
      return subId;
    }
  } catch (err) {
    console.warn('[OneSignal] syncOneSignalPlayerId error:', err);
  }
  return '';
}

/**
 * Zero-cost client-to-client push notification via OneSignal REST API.
 * Requires no backend servers or Firebase Blaze Cloud Functions.
 */
async function dispatchPushNotification(params: {
  targetPlayerId?: string;
  targetExternalUserId?: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}): Promise<boolean> {
  if (
    !ONESIGNAL_APP_ID ||
    !ONESIGNAL_REST_API_KEY ||
    ONESIGNAL_APP_ID.includes('YOUR_') ||
    ONESIGNAL_REST_API_KEY.includes('YOUR_')
  ) {
    return false;
  }

  const payload: Record<string, unknown> = {
    app_id: ONESIGNAL_APP_ID,
    headings: { en: params.title },
    contents: { en: params.body },
    data: params.data || {},
    android_accent_color: 'FF2ECC71',
    priority: 10,
  };

  if (params.targetPlayerId) {
    payload.include_subscription_ids = [params.targetPlayerId];
  } else if (params.targetExternalUserId) {
    payload.include_aliases = { external_id: [params.targetExternalUserId] };
    payload.target_channel = 'push';
  } else {
    return false;
  }

  try {
    const res = await fetch('https://api.onesignal.com/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Key ${ONESIGNAL_REST_API_KEY}`,
      },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch (err) {
    console.warn('[OneSignal] REST dispatch failed:', err);
    return false;
  }
}

export async function notifyCrocodileNewRequest(
  request: PaymentRequest,
  crocodilePlayerId?: string
): Promise<void> {
  const masked = formatUsdMask(request.amount);
  await dispatchPushNotification({
    targetPlayerId: crocodilePlayerId || undefined,
    targetExternalUserId: request.crocodileUid,
    title: `🐊 Chomp Request: ${masked} from ${request.crocHolderName}`,
    body: `${request.merchantDetails.merchantName} • "${request.comment}"`,
    data: {
      requestId: request.requestId,
      type: 'NEW_REQUEST',
    },
  });
}

export async function notifyCrocHolderStatusUpdate(
  request: PaymentRequest,
  newStatus: PaymentRequestStatus,
  crocHolderPlayerId?: string
): Promise<void> {
  const masked = formatUsdMask(request.amount);
  let title = '🐊 Crocodile Pay Update';
  let body = `${request.merchantDetails.merchantName} (${masked}) is now ${newStatus}.`;

  if (newStatus === 'PAID') {
    title = `🎉 CHOMP PAID! ${masked}`;
    body = `${request.crocodileName} paid ${request.merchantDetails.merchantName}. Victory dance time!`;
  } else if (newStatus === 'UNPAID_CANCELLED') {
    title = `🛑 No Chomp Today (${masked})`;
    body = `${request.crocodileName} cancelled the payment for ${request.merchantDetails.merchantName}.`;
  } else if (newStatus === 'UNPAID_FAILED') {
    title = `⚠️ Payment Failed (${masked})`;
    body = `UPI app reported failure for ${request.merchantDetails.merchantName}.`;
  } else if (newStatus === 'BANK_PENDING') {
    title = `⏳ Bank Processing (${masked})`;
    body = `UPI payment to ${request.merchantDetails.merchantName} is pending bank confirmation.`;
  }

  await dispatchPushNotification({
    targetPlayerId: crocHolderPlayerId || undefined,
    targetExternalUserId: request.crocHolderUid,
    title,
    body,
    data: {
      requestId: request.requestId,
      type: 'STATUS_UPDATE',
      status: newStatus,
    },
  });
}
