/**
 * @fileoverview React hook for client-side Easy Payment operations.
 *
 * Provides a `useEasyPayment` hook that wraps the payment API calls
 * with loading, error, and data state management.
 *
 * **Important:** This hook calls your own Next.js API routes (not the
 * Easy Payment gateway directly) so that the secret API key is never
 * exposed to the browser.
 *
 * @example
 * ```tsx
 * "use client";
 * import { useEasyPayment } from "@easypayment/nextjs/hooks/useEasyPayment";
 *
 * function CheckoutPage() {
 *   const { createPayment, verifyPayment, loading, error, payment } = useEasyPayment();
 *
 *   const handlePay = async () => {
 *     const result = await createPayment({
 *       slug: "pro-plan",
 *       amount: 4999,
 *       method: "card",
 *       customerName: "Jane Doe",
 *       customerEmail: "jane@example.com",
 *       customerPhone: "+1234567890",
 *     });
 *     if (result) {
 *       window.location.href = result.checkoutUrl;
 *     }
 *   };
 *
 *   return <button onClick={handlePay} disabled={loading}>Pay</button>;
 * }
 * ```
 */

"use client";

import { useState, useCallback } from "react";
import type {
  CreatePaymentParams,
  CreatePaymentResponse,
  VerifyPaymentResponse,
  UseEasyPaymentState,
} from "../types";

// ---------------------------------------------------------------------------
// Default API paths
// ---------------------------------------------------------------------------

const DEFAULT_CREATE_PATH = "/api/easypayment/create";
const DEFAULT_VERIFY_PATH = "/api/easypayment/verify";

// ---------------------------------------------------------------------------
// Hook configuration
// ---------------------------------------------------------------------------

/** Configuration options for the `useEasyPayment` hook. */
export interface UseEasyPaymentOptions {
  /** Custom path for the create-payment API route. Defaults to `/api/easypayment/create`. */
  createPath?: string;
  /** Custom path for the verify-payment API route. Defaults to `/api/easypayment/verify`. */
  verifyPath?: string;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * React hook for performing Easy Payment operations from client components.
 *
 * The hook communicates with your own Next.js API routes which in turn
 * call the Easy Payment gateway using the server-side client. This ensures
 * that your API key is never sent to the browser.
 */
export function useEasyPayment(
  options: UseEasyPaymentOptions = {}
): UseEasyPaymentState {
  const createPath = options.createPath ?? DEFAULT_CREATE_PATH;
  const verifyPath = options.verifyPath ?? DEFAULT_VERIFY_PATH;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<CreatePaymentResponse | null>(null);
  const [verification, setVerification] = useState<VerifyPaymentResponse | null>(null);

  /**
   * Create a new payment by calling the local API route.
   */
  const createPayment = useCallback(
    async (
      params: CreatePaymentParams
    ): Promise<CreatePaymentResponse | null> => {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch(createPath, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(params),
        });

        const data = await res.json();

        if (!res.ok) {
          const message =
            data.error ?? `Payment creation failed (status ${res.status}).`;
          setError(message);
          return null;
        }

        setPayment(data);
        return data;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Network error occurred.";
        setError(message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [createPath]
  );

  /**
   * Verify a payment by calling the local API route.
   */
  const verifyPayment = useCallback(
    async (trxId: string): Promise<VerifyPaymentResponse | null> => {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`${verifyPath}/${encodeURIComponent(trxId)}`, {
          method: "GET",
        });

        const data = await res.json();

        if (!res.ok) {
          const message =
            data.error ?? `Payment verification failed (status ${res.status}).`;
          setError(message);
          return null;
        }

        setVerification(data);
        return data;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Network error occurred.";
        setError(message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [verifyPath]
  );

  /**
   * Reset the hook state to its initial values.
   */
  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setPayment(null);
    setVerification(null);
  }, []);

  return {
    loading,
    error,
    payment,
    verification,
    createPayment,
    verifyPayment,
    reset,
  };
}
