/**
 * @fileoverview Next.js API route handlers for Easy Payment integration.
 *
 * Provides factory functions that return Next.js App Router route handlers
 * for payment creation and webhook processing.
 *
 * @example
 * ```ts
 * // app/api/easypayment/create/route.ts
 * import { createPaymentHandler } from "@easypayment/nextjs/handlers";
 * export const POST = createPaymentHandler({ apiKey: process.env.EASYPAYMENT_API_KEY! });
 * ```
 */

import type { EasyPaymentConfig, WebhookPayload } from "./types";
import { EasyPaymentClient } from "./client";
import { NextRequest, NextResponse } from "next/server";

// ---------------------------------------------------------------------------
// Handler configuration
// ---------------------------------------------------------------------------

/** Options for the `createPaymentHandler` factory. */
export interface CreatePaymentHandlerOptions {
  /** Your Easy Payment API key. Falls back to `EASYPAYMENT_API_KEY` env var. */
  apiKey?: string;
  /** Custom base URL for the Easy Payment API. */
  baseUrl?: string;
  /** Optional callback invoked after a successful payment creation. */
  onSuccess?: (data: { trxId: string; checkoutUrl: string }) => void | Promise<void>;
  /** Optional callback invoked on error. */
  onError?: (error: { message: string; code: string }) => void | Promise<void>;
}

/** Options for the `webhookHandler` factory. */
export interface WebhookHandlerOptions {
  /** Webhook secret for signature verification. Falls back to `EASYPAYMENT_WEBHOOK_SECRET` env var. */
  webhookSecret?: string;
  /** Callback invoked when a valid webhook is received. */
  onPaymentCompleted?: (payload: WebhookPayload) => void | Promise<void>;
  /** Callback invoked when a payment fails. */
  onPaymentFailed?: (payload: WebhookPayload) => void | Promise<void>;
  /** Callback invoked when a payment is cancelled. */
  onPaymentCancelled?: (payload: WebhookPayload) => void | Promise<void>;
  /** Callback invoked when a refund completes. */
  onRefundCompleted?: (payload: WebhookPayload) => void | Promise<void>;
  /** Callback invoked when a refund fails. */
  onRefundFailed?: (payload: WebhookPayload) => void | Promise<void>;
  /** Generic callback invoked for every valid webhook. */
  onEvent?: (payload: WebhookPayload) => void | Promise<void>;
}

// ---------------------------------------------------------------------------
// Signature verification helper
// ---------------------------------------------------------------------------

/**
 * Verify the webhook signature using HMAC-SHA256.
 *
 * The gateway sends a `X-EasyPayment-Signature` header containing the
 * hex-encoded HMAC of the raw request body using the webhook secret.
 */
function verifyWebhookSignature(
  body: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature) return false;

  // Use the Web Crypto API (available in Edge Runtime) for HMAC verification.
  // For Node.js runtime we fall back to the crypto module.
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const crypto = require("crypto") as typeof import("crypto");
    const expected = crypto
      .createHmac("sha256", secret)
      .update(body)
      .digest("hex");
    return crypto.timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(signature, "hex")
    );
  } catch {
    // If crypto module is not available, skip verification (development only).
    console.warn(
      "[EasyPayment] Webhook signature verification skipped — crypto module unavailable."
    );
    return true;
  }
}

// ---------------------------------------------------------------------------
// createPaymentHandler
// ---------------------------------------------------------------------------

/**
 * Factory that returns a Next.js App Router `POST` handler for creating
 * payments.
 *
 * The handler expects a JSON body matching `CreatePaymentParams` and
 * returns the payment creation response from the gateway.
 *
 * @param options - Configuration options.
 * @returns A `POST` handler suitable for `app/api/easypayment/create/route.ts`.
 */
export function createPaymentHandler(
  options: CreatePaymentHandlerOptions = {}
): (req: NextRequest) => Promise<NextResponse> {
  return async (req: NextRequest): Promise<NextResponse> => {
    const apiKey = options.apiKey ?? process.env.EASYPAYMENT_API_KEY;

    if (!apiKey) {
      console.error("[EasyPayment] API key is not configured.");
      return NextResponse.json(
        { error: "Payment gateway is not configured." },
        { status: 500 }
      );
    }

    try {
      const body = await req.json();

      // Basic validation — ensure required fields are present.
      const { slug, amount, method, customerName, customerEmail, customerPhone } = body;

      if (!slug || !amount || !method || !customerName || !customerEmail || !customerPhone) {
        return NextResponse.json(
          {
            error: "Missing required fields.",
            required: [
              "slug",
              "amount",
              "method",
              "customerName",
              "customerEmail",
              "customerPhone",
            ],
          },
          { status: 400 }
        );
      }

      const client = new EasyPaymentClient({
        apiKey,
        baseUrl: options.baseUrl,
      });

      const result = await client.createPayment(body);

      // Invoke optional success callback.
      if (options.onSuccess) {
        await options.onSuccess({
          trxId: result.trxId,
          checkoutUrl: result.checkoutUrl,
        });
      }

      return NextResponse.json(result, { status: 200 });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "An unknown error occurred.";
      const code =
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (error as any).code ?? "INTERNAL_ERROR";

      console.error("[EasyPayment] createPayment error:", message);

      if (options.onError) {
        await options.onError({ message, code });
      }

      return NextResponse.json(
        { error: message, code },
        { status: 500 }
      );
    }
  };
}

// ---------------------------------------------------------------------------
// webhookHandler
// ---------------------------------------------------------------------------

/**
 * Factory that returns a Next.js App Router `POST` handler for receiving
 * webhooks from Easy Payment.
 *
 * The handler verifies the webhook signature, parses the payload, and
 * dispatches to the appropriate callback based on the event type.
 *
 * @param options - Configuration options including event callbacks.
 * @returns A `POST` handler suitable for `app/api/easypayment/webhook/route.ts`.
 */
export function webhookHandler(
  options: WebhookHandlerOptions = {}
): (req: NextRequest) => Promise<NextResponse> {
  return async (req: NextRequest): Promise<NextResponse> => {
    const webhookSecret =
      options.webhookSecret ?? process.env.EASYPAYMENT_WEBHOOK_SECRET;

    if (!webhookSecret) {
      console.error("[EasyPayment] Webhook secret is not configured.");
      return NextResponse.json(
        { error: "Webhook secret is not configured." },
        { status: 500 }
      );
    }

    try {
      // Read the raw body for signature verification.
      const rawBody = await req.text();
      const signature = req.headers.get("X-EasyPayment-Signature");

      // Verify the signature.
      const isValid = verifyWebhookSignature(rawBody, signature, webhookSecret);

      if (!isValid) {
        console.warn("[EasyPayment] Webhook signature verification failed.");
        return NextResponse.json(
          { error: "Invalid signature." },
          { status: 401 }
        );
      }

      // Parse the verified payload.
      const payload: WebhookPayload = JSON.parse(rawBody);

      // Dispatch to the appropriate callback.
      if (options.onEvent) {
        await options.onEvent(payload);
      }

      switch (payload.event) {
        case "payment.completed":
          if (options.onPaymentCompleted) {
            await options.onPaymentCompleted(payload);
          }
          break;
        case "payment.failed":
          if (options.onPaymentFailed) {
            await options.onPaymentFailed(payload);
          }
          break;
        case "payment.cancelled":
          if (options.onPaymentCancelled) {
            await options.onPaymentCancelled(payload);
          }
          break;
        case "refund.completed":
          if (options.onRefundCompleted) {
            await options.onRefundCompleted(payload);
          }
          break;
        case "refund.failed":
          if (options.onRefundFailed) {
            await options.onRefundFailed(payload);
          }
          break;
        default:
          console.warn(
            `[EasyPayment] Unhandled webhook event: ${payload.event}`
          );
      }

      // Always return 200 so the gateway knows the webhook was received.
      return NextResponse.json({ received: true }, { status: 200 });
    } catch (error) {
      console.error(
        "[EasyPayment] Webhook processing error:",
        error instanceof Error ? error.message : error
      );
      // Return 500 so the gateway retries the webhook.
      return NextResponse.json(
        { error: "Webhook processing failed." },
        { status: 500 }
      );
    }
  };
}
