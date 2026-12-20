import { GatewayResponse, ParsedUpiQr, PaymentRequestStatus } from '../types';
import { formatInrExecutionAmount } from './currency';

// Standard NPCI VPA regex (allows alphanumeric PSP handles like @ybl, @okaxis, @sbi1)
const VPA_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z0-9]{2,64}$/;

export type UpiParseResult =
  | { ok: true; data: ParsedUpiQr }
  | { ok: false; error: string };

/**
 * Parses and sanitizes a scanned QR string.
 * Rejects non-UPI schemes (intent://, file://, javascript:, https://, etc.)
 * and validates the Payee VPA (`pa`) against standard NPCI format.
 */
export function parseUpiQrString(rawQr: string): UpiParseResult {
  const trimmed = (rawQr || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Empty QR code scanned.' };
  }

  const lower = trimmed.toLowerCase();
  if (!lower.startsWith('upi://pay?') && lower !== 'upi://pay') {
    return {
      ok: false,
      error: 'Not a valid UPI payment QR! Croc only chomps upi://pay codes.',
    };
  }

  if (
    lower.includes('javascript:') ||
    lower.includes('intent://') ||
    lower.includes('file://')
  ) {
    return { ok: false, error: 'Blocked unsafe URI payload.' };
  }

  const queryIndex = trimmed.indexOf('?');
  if (queryIndex === -1) {
    return { ok: false, error: 'UPI QR is missing payment parameters.' };
  }

  const queryString = trimmed.slice(queryIndex + 1);
  const params = new Map<string, string>();

  for (const pair of queryString.split('&')) {
    if (!pair) continue;
    const eqIndex = pair.indexOf('=');
    const rawKey = eqIndex === -1 ? pair : pair.slice(0, eqIndex);
    const rawVal = eqIndex === -1 ? '' : pair.slice(eqIndex + 1);
    const key = decodeSafe(rawKey).trim().toLowerCase();
    const val = decodeSafe(rawVal).trim();
    if (key) {
      params.set(key, val);
    }
  }

  const pa = params.get('pa') || '';
  if (!pa || !VPA_REGEX.test(pa)) {
    return {
      ok: false,
      error: 'Invalid or missing Merchant UPI ID (pa) in QR code.',
    };
  }

  const pn = params.get('pn') || 'Unknown Merchant';
  const mc = params.get('mc') || null;
  const tr = params.get('tr') || null;
  const tn = params.get('tn') || null;
  const mode = params.get('mode') || null;
  const orgid = params.get('orgid') || null;
  const sign = params.get('sign') || null;

  const amRaw = params.get('am');
  let am: number | null = null;
  if (amRaw) {
    const parsedNum = Number(amRaw);
    if (Number.isFinite(parsedNum) && parsedNum > 0) {
      am = parsedNum;
    }
  }

  return {
    ok: true,
    data: {
      pa,
      pn,
      mc,
      tr,
      tn,
      am,
      mode,
      orgid,
      sign,
      rawQrString: trimmed,
    },
  };
}

/**
 * Constructs the final NPCI-compliant UPI Intent deep link.
 * Preserves merchant parameters (pa, pn, mc, mode, orgid, sign, tr)
 * and strictly enforces `am=<amount.toFixed(2)>` and `cu=INR`.
 */
export function buildFinalUpiIntentUrl(
  parsed: ParsedUpiQr,
  amount: number,
  comment?: string
): string {
  const parts: string[] = [];

  parts.push(`pa=${encodeURIComponent(parsed.pa)}`);
  parts.push(`pn=${encodeURIComponent(parsed.pn || 'Merchant')}`);

  if (parsed.mc) {
    parts.push(`mc=${encodeURIComponent(parsed.mc)}`);
  }
  if (parsed.tr) {
    parts.push(`tr=${encodeURIComponent(parsed.tr)}`);
  }
  if (parsed.mode) {
    parts.push(`mode=${encodeURIComponent(parsed.mode)}`);
  }
  if (parsed.orgid) {
    parts.push(`orgid=${encodeURIComponent(parsed.orgid)}`);
  }
  if (parsed.sign) {
    parts.push(`sign=${encodeURIComponent(parsed.sign)}`);
  }

  const note = (comment || parsed.tn || 'Crocodile Pay').trim().slice(0, 80);
  if (note) {
    parts.push(`tn=${encodeURIComponent(note)}`);
  }

  parts.push(`am=${formatInrExecutionAmount(amount)}`);
  parts.push('cu=INR');

  return `upi://pay?${parts.join('&')}`;
}

/**
 * Parses Android Intent return payload from Google Pay / PhonePe / Paytm / BHIM.
 */
export function parseUpiGatewayResponse(rawResponse: string | null | undefined): {
  status: PaymentRequestStatus;
  gatewayResponse: GatewayResponse;
} {
  if (!rawResponse || !rawResponse.trim()) {
    return {
      status: 'UNPAID_CANCELLED',
      gatewayResponse: {
        txnId: null,
        txnRef: null,
        responseCode: null,
        rawResponseString: rawResponse ?? null,
      },
    };
  }

  const kv = new Map<string, string>();
  for (const segment of rawResponse.split('&')) {
    const eq = segment.indexOf('=');
    if (eq === -1) continue;
    const k = segment.slice(0, eq).trim().toLowerCase();
    const v = decodeSafe(segment.slice(eq + 1)).trim();
    if (k) kv.set(k, v);
  }

  const rawStatus = (kv.get('status') || '').toUpperCase();
  const responseCode = kv.get('responsecode') || null;
  const txnId = kv.get('txnid') || kv.get('approvalrefno') || null;
  const txnRef = kv.get('txnref') || null;

  let status: PaymentRequestStatus = 'UNPAID_CANCELLED';
  if (rawStatus === 'SUCCESS' || responseCode === '00') {
    status = 'PAID';
  } else if (rawStatus === 'FAILURE' || rawStatus === 'FAILED') {
    status = 'UNPAID_FAILED';
  } else if (rawStatus === 'SUBMITTED' || rawStatus === 'PENDING') {
    status = 'BANK_PENDING';
  }

  return {
    status,
    gatewayResponse: {
      txnId,
      txnRef,
      responseCode,
      rawResponseString: rawResponse,
    },
  };
}

function decodeSafe(input: string): string {
  try {
    return decodeURIComponent(input.replace(/\+/g, ' '));
  } catch {
    return input;
  }
}
