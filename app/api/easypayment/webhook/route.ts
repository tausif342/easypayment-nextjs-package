/**
 * @fileoverview Example Next.js API route for receiving Easy Payment webhooks.
 *
 * Copy this file into your project at:
 *   `app/api/easypayment/webhook/route.ts`
 *
 * The handler verifies the webhook signature and dispatches events
 * to your callback functions.
 */

import { webhookHandler } from "@easypayment/nextjs/handlers";
import type { WebhookPayload } from "@easypayment/nextjs";

/**
 * POST handler — receives and processes webhook events from Easy Payment.
 *
 * The gateway will send events such as `payment.completed`, `payment.failed`,
 * and `refund.completed` to this endpoint.
 */
export const POST = webhookHandler({
  // webhookSecret defaults to process.env.EASYPAYMENT_WEBHOOK_SECRET
  onEvent: (payload: WebhookPayload) => {
    console.log(
      `[EasyPayment] Webhook received: ${payload.event} for trxId=${payload.trxId}`
    );
  },
  onPaymentCompleted: (payload: WebhookPayload) => {
    // TODO: Fulfill the order — e.g. update database, send confirmation email.
    console.log(`[EasyPayment] Payment completed: ${payload.trxId}`);
  },
  onPaymentFailed: (payload: WebhookPayload) => {
    // TODO: Notify the customer or log the failure.
    console.warn(`[EasyPayment] Payment failed: ${payload.trxId}`);
  },
  onPaymentCancelled: (payload: WebhookPayload) => {
    console.log(`[EasyPayment] Payment cancelled: ${payload.trxId}`);
  },
  onRefundCompleted: (payload: WebhookPayload) => {
    // TODO: Update order status, notify customer.
    console.log(`[EasyPayment] Refund completed: ${payload.trxId}`);
  },
  onRefundFailed: (payload: WebhookPayload) => {
    console.warn(`[EasyPayment] Refund failed: ${payload.trxId}`);
  },
});
