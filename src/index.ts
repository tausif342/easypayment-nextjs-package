/**
 * @fileoverview Main entry point for the @easypayment/nextjs package.
 *
 * Re-exports the server-side client, types, and handler factories.
 * Client-side hooks and components must be imported from their
 * dedicated sub-paths to keep the server bundle lean.
 *
 * @example
 * ```ts
 * // Server-side import (API routes, server components)
 * import { EasyPaymentClient } from "@easypayment/nextjs";
 *
 * // Client-side import (hooks)
 * import { useEasyPayment } from "@easypayment/nextjs/hooks/useEasyPayment";
 *
 * // Client-side import (components)
 * import { PaymentCheckout } from "@easypayment/nextjs/components/PaymentCheckout";
 * ```
 */

// Server-side client
export { EasyPaymentClient, EasyPaymentClientError } from "./client";

// Handler factories for API routes
export {
  createPaymentHandler,
  webhookHandler,
} from "./handlers";
export type {
  CreatePaymentHandlerOptions,
  WebhookHandlerOptions,
} from "./handlers";

// Shared type definitions
export type {
  EasyPaymentConfig,
  CreatePaymentParams,
  CreatePaymentResponse,
  VerifyPaymentResponse,
  RefundParams,
  RefundResponse,
  PaymentStatus,
  RefundStatus,
  WebhookEventType,
  WebhookPayload,
  EasyPaymentApiError,
  UseEasyPaymentState,
} from "./types";
