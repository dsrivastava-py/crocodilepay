import AsyncStorage from '@react-native-async-storage/async-storage';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';
import {
  GatewayResponse,
  InterruptedTransaction,
  PaymentRequest,
  PaymentRequestStatus,
} from '../types';
import { parseUpiGatewayResponse } from '../utils/upiParser';
import { getUserProfileOnce, updatePaymentRequestStatus } from './firebase';
import { notifyCrocHolderStatusUpdate } from './oneSignal';

const ACTIVE_TX_STORAGE_KEY = '@crocodile_pay_active_tx_v1';

export interface UpiExecutionOutcome {
  status: PaymentRequestStatus;
  gatewayResponse: GatewayResponse;
  errorMessage?: string;
}

export async function persistInterruptedTransaction(
  tx: InterruptedTransaction
): Promise<void> {
  try {
    await AsyncStorage.setItem(ACTIVE_TX_STORAGE_KEY, JSON.stringify(tx));
  } catch {
    // Ignore storage write errors
  }
}

export async function getInterruptedTransaction(): Promise<InterruptedTransaction | null> {
  try {
    const raw = await AsyncStorage.getItem(ACTIVE_TX_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as InterruptedTransaction;
  } catch {
    return null;
  }
}

export async function clearInterruptedTransaction(): Promise<void> {
  try {
    await AsyncStorage.removeItem(ACTIVE_TX_STORAGE_KEY);
  } catch {
    // Ignore storage clear errors
  }
}

/**
 * Launches Android's native UPI Intent (`Intent.ACTION_VIEW`) using `expo-intent-launcher`,
 * persists an AsyncStorage recovery marker in case Android kills the app mid-PIN,
 * captures the returned UPI status string, syncs Firestore, and notifies the Croc Holder.
 */
export async function executeUpiPaymentIntent(
  request: PaymentRequest
): Promise<UpiExecutionOutcome> {
  if (Platform.OS !== 'android') {
    return {
      status: 'UNPAID_FAILED',
      gatewayResponse: {
        txnId: null,
        txnRef: null,
        responseCode: 'NON_ANDROID',
        rawResponseString: 'UPI native intents require Android.',
      },
      errorMessage: 'Native UPI Intents are only supported on Android devices.',
    };
  }

  await persistInterruptedTransaction({
    requestId: request.requestId,
    merchantName: request.merchantDetails.merchantName,
    amount: request.amount,
    crocHolderName: request.crocHolderName,
    startedAt: Date.now(),
  });

  await updatePaymentRequestStatus(request.requestId, 'PROCESSING');

  try {
    const result = await IntentLauncher.startActivityAsync(
      'android.intent.action.VIEW',
      {
        data: request.merchantDetails.finalUpiIntentUrl,
      }
    );

    const extras = (result.extra || {}) as Record<string, unknown>;
    const rawResponse =
      typeof extras.response === 'string'
        ? extras.response
        : typeof result.data === 'string'
        ? result.data
        : buildResponseFromExtras(extras);

    let parsedOutcome: {
      status: PaymentRequestStatus;
      gatewayResponse: GatewayResponse;
    };

    if (
      result.resultCode === IntentLauncher.ResultCode.Canceled &&
      !rawResponse
    ) {
      parsedOutcome = {
        status: 'UNPAID_CANCELLED',
        gatewayResponse: {
          txnId: null,
          txnRef: null,
          responseCode: 'USER_CANCELLED',
          rawResponseString: null,
        },
      };
    } else if (
      result.resultCode === IntentLauncher.ResultCode.Success &&
      !rawResponse
    ) {
      // OEM ROM or UPI app returned RESULT_OK without extras: keep in BANK_PENDING
      // so Crocodile can confirm with "Mark Paid Manually" rather than false cancel.
      parsedOutcome = {
        status: 'BANK_PENDING',
        gatewayResponse: {
          txnId: null,
          txnRef: null,
          responseCode: 'NO_EXTRAS_RETURNED',
          rawResponseString: null,
        },
      };
    } else {
      parsedOutcome = parseUpiGatewayResponse(rawResponse);
    }

    await updatePaymentRequestStatus(
      request.requestId,
      parsedOutcome.status,
      parsedOutcome.gatewayResponse
    );
    await clearInterruptedTransaction();

    const holderProfile = await getUserProfileOnce(request.crocHolderUid).catch(
      () => null
    );
    await notifyCrocHolderStatusUpdate(
      request,
      parsedOutcome.status,
      holderProfile?.oneSignalPlayerId
    );

    return parsedOutcome;
  } catch (err) {
    await clearInterruptedTransaction();
    const message =
      err instanceof Error
        ? err.message
        : 'No UPI app found on this Android device.';

    const fallbackResponse: GatewayResponse = {
      txnId: null,
      txnRef: null,
      responseCode: 'INTENT_ERROR',
      rawResponseString: message,
    };

    await updatePaymentRequestStatus(
      request.requestId,
      'UNPAID_FAILED',
      fallbackResponse
    );

    return {
      status: 'UNPAID_FAILED',
      gatewayResponse: fallbackResponse,
      errorMessage: message,
    };
  }
}

function buildResponseFromExtras(
  extras: Record<string, unknown>
): string | null {
  const keys = ['Status', 'status', 'txnId', 'txnRef', 'responseCode'];
  const pairs: string[] = [];
  for (const key of keys) {
    const val = extras[key];
    if (typeof val === 'string' && val.trim()) {
      pairs.push(`${key}=${val.trim()}`);
    }
  }
  return pairs.length > 0 ? pairs.join('&') : null;
}
