/**
 * @fileoverview TypeScript type definitions for the Easy Payment Next.js integration.
 *
 * Defines all request/response interfaces, configuration types,
 * and webhook event payloads used throughout the package.
 */

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

/**
 * Configuration options for the EasyPayment client.
 * Pass these when instantiating `EasyPaymentClient` or via the
 * `EASYPAYMENT_API_KEY` / `EASYPAYMENT_BASE_URL` environment variables.
 */
export interface EasyPaymentConfig {
  /** Your Easy Payment API key (required). */
  apiKey: string;
  /** Base URL of the Easy Payment API. Defaults to `https://api.easypayment.io`. */
  baseUrl?: string;
  /** Request timeout in milliseconds. Defaults to `30_000`. */
  timeout?: number;
  /** Optional webhook secret for signature verification. */
  webhookSecret?: string;
}

// ---------------------------------------------------------------------------
// Payment Creation
// ---------------------------------------------------------------------------

/**
 * Parameters required to create a new payment.
 */
export interface CreatePaymentParams {
  /** Unique slug identifying the product or service. */
  slug: string;
  /** Payment amount in the smallest currency unit (e.g., cents). */
  amount: number;
  /** Payment method — e.g. `"card"`, `"bank_transfer"`, `"mobile_pay"`. */
  method: string;
  /** Full name of the customer. */
  customerName: string;
  /** Email address of the customer. */
  customerEmail: string;
  /** Phone number of the customer (E.164 recommended). */
  customerPhone: string;
}

/**
 * Response returned after successfully creating a payment.
 */
export interface CreatePaymentResponse {
  /** The unique transaction ID assigned by Easy Payment. */
  trxId: string;
  /** Current status of the payment. */
  status: PaymentStatus;
  /** URL the customer should visit to complete the payment. */
  checkoutUrl: string;
  /** ISO-8601 timestamp of creation. */
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Payment Verification
// ---------------------------------------------------------------------------

/**
 * Response returned when verifying a payment.
 */
export interface VerifyPaymentResponse {
  /** The transaction ID that was verified. */
  trxId: string;
  /** Current status of the payment. */
  status: PaymentStatus;
  /** Payment amount in the smallest currency unit. */
  amount: number;
  /** Currency code (ISO 4217). */
  currency: string;
  /** Payment method used. */
  method: string;
  /** ISO-8601 timestamp when the payment was completed (if successful). */
  paidAt: string | null;
}

// ---------------------------------------------------------------------------
// Refund
// ---------------------------------------------------------------------------

/**
 * Parameters required to initiate a refund.
 */
export interface RefundParams {
  /** The transaction ID to refund. */
  trxId: string;
  /** Optional refund amount in the smallest currency unit. Defaults to full amount. */
  amount?: number;
  /** Optional reason for the refund. */
  reason?: string;
}

/**
 * Response returned after successfully initiating a refund.
 */
export interface RefundResponse {
  /** The refund ID assigned by Easy Payment. */
  refundId: string;
  /** The original transaction ID. */
  trxId: string;
  /** Current status of the refund. */
  status: RefundStatus;
  /** Refund amount in the smallest currency unit. */
  amount: number;
  /** ISO-8601 timestamp of the refund creation. */
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Enums / Literal Unions
// ---------------------------------------------------------------------------

/** Possible statuses for a payment. */
export type PaymentStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "cancelled";

/** Possible statuses for a refund. */
export type RefundStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed";

// ---------------------------------------------------------------------------
// Webhooks
// ---------------------------------------------------------------------------

/** Types of webhook events dispatched by Easy Payment. */
export type WebhookEventType =
  | "payment.completed"
  | "payment.failed"
  | "payment.cancelled"
  | "refund.completed"
  | "refund.failed";

/**
 * Payload delivered via webhook for a payment event.
 */
export interface WebhookPayload {
  /** Unique identifier for this webhook delivery. */
  id: string;
  /** The type of event that occurred. */
  event: WebhookEventType;
  /** ISO-8601 timestamp of the event. */
  timestamp: string;
  /** Transaction ID related to the event. */
  trxId: string;
  /** Current status after the event. */
  status: PaymentStatus | RefundStatus;
  /** Payment or refund amount in the smallest currency unit. */
  amount: number;
  /** Raw data payload from the gateway. */
  data: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

/**
 * Structured error returned by the Easy Payment API.
 */
export interface EasyPaymentApiError {
  /** Machine-readable error code. */
  code: string;
  /** Human-readable error message. */
  message: string;
  /** HTTP status code. */
  statusCode: number;
}

// ---------------------------------------------------------------------------
// Client Hook State
// ---------------------------------------------------------------------------

/** State shape returned by the `useEasyPayment` React hook. */
export interface UseEasyPaymentState {
  /** Whether a request is currently in flight. */
  loading: boolean;
  /** The most recent error, or `null`. */
  error: string | null;
  /** The most recent create-payment response, or `null`. */
  payment: CreatePaymentResponse | null;
  /** The most recent verify-payment response, or `null`. */
  verification: VerifyPaymentResponse | null;
  /** Trigger a new payment. */
  createPayment: (params: CreatePaymentParams) => Promise<CreatePaymentResponse | null>;
  /** Verify an existing payment by transaction ID. */
  verifyPayment: (trxId: string) => Promise<VerifyPaymentResponse | null>;
  /** Reset hook state to initial values. */
  reset: () => void;
}
