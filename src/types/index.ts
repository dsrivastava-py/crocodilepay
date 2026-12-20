export type UserMode = 'crocodile' | 'croc_holder';

export type ThemeId = 'swamp_mint' | 'midnight_bayou' | 'fortuner_sand';

export type CardSkinId = 'dagger_obsidian' | 'swamp_emerald' | 'mud_gold';

export type AvatarId =
  | 'apex_croc'
  | 'baby_croc'
  | 'sunglasses_croc'
  | 'gold_chain_croc'
  | 'fortuner_pearl'
  | 'fortuner_mud'
  | 'dagger_emblem'
  | 'swamp_crown';

export type PaymentRequestStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'PAID'
  | 'UNPAID_CANCELLED'
  | 'UNPAID_FAILED'
  | 'BANK_PENDING'
  | 'EXPIRED';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  tagline: string;
  avatarId: AvatarId;
  activeMode: UserMode;
  themeId: ThemeId;
  cardSkinId: CardSkinId;
  sfxEnabled: boolean;
  pairingCode: string; // 6-char unique uppercase
  pairedCrocodileUid: string | null;
  pairedCrocodileName?: string | null;
  oneSignalPlayerId: string;
  createdAt: number; // epoch ms
}

export interface MerchantDetails {
  upiId: string; // pa
  merchantName: string; // pn
  merchantCode: string | null; // mc
  rawQrString: string;
  finalUpiIntentUrl: string;
}

export interface GatewayResponse {
  txnId: string | null;
  txnRef: string | null;
  responseCode: string | null;
  rawResponseString: string | null;
}

export interface RequestTimestamps {
  createdAt: number; // epoch ms
  resolvedAt: number | null;
  expiresAt: number; // epoch ms (15 mins after createdAt)
}

export interface PaymentRequest {
  requestId: string;
  crocHolderUid: string;
  crocHolderName: string;
  crocodileUid: string;
  crocodileName: string;
  merchantDetails: MerchantDetails;
  amount: number;
  displayCurrency: 'USD';
  executionCurrency: 'INR';
  comment: string;
  status: PaymentRequestStatus;
  gatewayResponse: GatewayResponse;
  timestamps: RequestTimestamps;
}

export interface ParsedUpiQr {
  pa: string;
  pn: string;
  mc: string | null;
  tr: string | null;
  tn: string | null;
  am: number | null;
  mode: string | null;
  orgid: string | null;
  sign: string | null;
  rawQrString: string;
}

export interface InterruptedTransaction {
  requestId: string;
  merchantName: string;
  amount: number;
  crocHolderName: string;
  startedAt: number;
}

export interface CelebrationPayload {
  type: 'PAID' | 'CANCELLED' | 'FAILED';
  amount: number;
  merchantName: string;
  txnId?: string | null;
  subtitle?: string;
}
