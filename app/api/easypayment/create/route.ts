/**
 * @fileoverview Example Next.js API route for creating an Easy Payment.
 *
 * Copy this file into your project at:
 *   `app/api/easypayment/create/route.ts`
 *
 * The handler validates the request body, calls the Easy Payment gateway
 * via the server-side client, and returns the payment details.
 */

import { createPaymentHandler } from "@easypayment/nextjs/handlers";

/**
 * POST handler — creates a new payment through the Easy Payment gateway.
 *
 * Expects a JSON body matching `CreatePaymentParams`:
 * ```json
 * {
 *   "slug": "pro-plan",
 *   "amount": 4999,
 *   "method": "card",
 *   "customerName": "Jane Doe",
 *   "customerEmail": "jane@example.com",
 *   "customerPhone": "+1234567890"
 * }
 * ```
 */
export const POST = createPaymentHandler({
  // apiKey defaults to process.env.EASYPAYMENT_API_KEY
  onSuccess: ({ trxId, checkoutUrl }) => {
    console.log(`[EasyPayment] Payment created: ${trxId} → ${checkoutUrl}`);
  },
  onError: ({ message }) => {
    console.error(`[EasyPayment] Payment creation failed: ${message}`);
  },
});
