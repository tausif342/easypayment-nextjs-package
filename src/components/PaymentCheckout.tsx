/**
 * @fileoverview Pre-built payment checkout component for Easy Payment.
 *
 * A ready-to-use client component that renders a complete checkout form
 * and handles the payment creation flow.
 *
 * @example
 * ```tsx
 * "use client";
 * import { PaymentCheckout } from "@easypayment/nextjs/components/PaymentCheckout";
 *
 * <PaymentCheckout
 *   slug="pro-plan"
 *   amount={4999}
 *   currency="USD"
 *   onSuccess={(result) => router.push(result.checkoutUrl)}
 * />
 * ```
 */

"use client";

import React, { useState, type FormEvent } from "react";
import { useEasyPayment } from "../hooks/useEasyPayment";
import type { CreatePaymentResponse } from "../types";

// ---------------------------------------------------------------------------
// Component props
// ---------------------------------------------------------------------------

export interface PaymentCheckoutProps {
  /** Product or service slug. */
  slug: string;
  /** Payment amount in the smallest currency unit (e.g., cents). */
  amount: number;
  /** Display currency code (ISO 4217). Defaults to `"USD"`. */
  currency?: string;
  /** Available payment methods. Defaults to `["card"]`. */
  methods?: string[];
  /** Label for the submit button. Defaults to `"Pay Now"`. */
  submitLabel?: string;
  /** Callback invoked on successful payment creation. */
  onSuccess?: (result: CreatePaymentResponse) => void;
  /** Callback invoked on payment creation error. */
  onError?: (error: string) => void;
  /** Custom class name for the root element. */
  className?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Format an amount in cents as a human-readable currency string. */
function formatAmount(cents: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

/** Human-readable labels for payment methods. */
const METHOD_LABELS: Record<string, string> = {
  card: "💳 Credit / Debit Card",
  bank_transfer: "🏦 Bank Transfer",
  mobile_pay: "📱 Mobile Pay",
  crypto: "₿ Cryptocurrency",
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/**
 * A pre-built, fully styled checkout form component.
 *
 * Collects customer details and payment method, then calls the
 * `createPayment` hook to initiate a payment through your API route.
 */
export function PaymentCheckout({
  slug,
  amount,
  currency = "USD",
  methods = ["card"],
  submitLabel = "Pay Now",
  onSuccess,
  onError,
  className = "",
}: PaymentCheckoutProps) {
  const { createPayment, loading, error } = useEasyPayment();

  // Form state
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedMethod, setSelectedMethod] = useState(methods[0]);

  // Submit handler
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const result = await createPayment({
      slug,
      amount,
      method: selectedMethod,
      customerName,
      customerEmail,
      customerPhone,
    });

    if (result) {
      onSuccess?.(result);
    } else {
      onError?.(error ?? "Payment creation failed.");
    }
  };

  return (
    <div
      className={`easypayment-checkout ${className}`}
      style={{
        maxWidth: 480,
        margin: "0 auto",
        padding: 24,
        borderRadius: 12,
        border: "1px solid #e5e7eb",
        backgroundColor: "#ffffff",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Header */}
      <div style={{ marginBottom: 24, textAlign: "center" }}>
        <h2
          style={{
            fontSize: 20,
            fontWeight: 600,
            color: "#111827",
            margin: "0 0 4px",
          }}
        >
          Easy Payment Checkout
        </h2>
        <p
          style={{
            fontSize: 28,
            fontWeight: 700,
            color: "#059669",
            margin: 0,
          }}
        >
          {formatAmount(amount, currency)}
        </p>
        <p
          style={{
            fontSize: 14,
            color: "#6b7280",
            margin: "4px 0 0",
          }}
        >
          {slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit}>
        {/* Payment method selector */}
        {methods.length > 1 && (
          <div style={{ marginBottom: 16 }}>
            <label
              style={{
                display: "block",
                fontSize: 14,
                fontWeight: 500,
                color: "#374151",
                marginBottom: 6,
              }}
            >
              Payment Method
            </label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {methods.map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setSelectedMethod(method)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    border:
                      selectedMethod === method
                        ? "2px solid #059669"
                        : "1px solid #d1d5db",
                    backgroundColor:
                      selectedMethod === method ? "#ecfdf5" : "#ffffff",
                    color:
                      selectedMethod === method ? "#059669" : "#374151",
                    cursor: "pointer",
                    fontSize: 14,
                    fontWeight: selectedMethod === method ? 600 : 400,
                    transition: "all 0.15s ease",
                  }}
                >
                  {METHOD_LABELS[method] ?? method}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Customer Name */}
        <div style={{ marginBottom: 16 }}>
          <label
            htmlFor="ep-customer-name"
            style={{
              display: "block",
              fontSize: 14,
              fontWeight: 500,
              color: "#374151",
              marginBottom: 6,
            }}
          >
            Full Name
          </label>
          <input
            id="ep-customer-name"
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Jane Doe"
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: 8,
              border: "1px solid #d1d5db",
              fontSize: 14,
              boxSizing: "border-box",
              outline: "none",
            }}
          />
        </div>

        {/* Customer Email */}
        <div style={{ marginBottom: 16 }}>
          <label
            htmlFor="ep-customer-email"
            style={{
              display: "block",
              fontSize: 14,
              fontWeight: 500,
              color: "#374151",
              marginBottom: 6,
            }}
          >
            Email Address
          </label>
          <input
            id="ep-customer-email"
            type="email"
            required
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="jane@example.com"
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: 8,
              border: "1px solid #d1d5db",
              fontSize: 14,
              boxSizing: "border-box",
              outline: "none",
            }}
          />
        </div>

        {/* Customer Phone */}
        <div style={{ marginBottom: 16 }}>
          <label
            htmlFor="ep-customer-phone"
            style={{
              display: "block",
              fontSize: 14,
              fontWeight: 500,
              color: "#374151",
              marginBottom: 6,
            }}
          >
            Phone Number
          </label>
          <input
            id="ep-customer-phone"
            type="tel"
            required
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="+1 234 567 890"
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: 8,
              border: "1px solid #d1d5db",
              fontSize: 14,
              boxSizing: "border-box",
              outline: "none",
            }}
          />
        </div>

        {/* Error message */}
        {error && (
          <div
            role="alert"
            style={{
              padding: "10px 12px",
              marginBottom: 16,
              borderRadius: 8,
              backgroundColor: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#dc2626",
              fontSize: 14,
            }}
          >
            {error}
          </div>
        )}

        {/* Submit button */}
        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "12px 16px",
            borderRadius: 8,
            border: "none",
            backgroundColor: loading ? "#9ca3af" : "#059669",
            color: "#ffffff",
            fontSize: 16,
            fontWeight: 600,
            cursor: loading ? "not-allowed" : "pointer",
            transition: "background-color 0.15s ease",
          }}
        >
          {loading ? "Processing…" : `${submitLabel} — ${formatAmount(amount, currency)}`}
        </button>
      </form>

      {/* Footer */}
      <p
        style={{
          marginTop: 16,
          fontSize: 12,
          color: "#9ca3af",
          textAlign: "center",
        }}
      >
        Secured by <strong>Easy Payment</strong>
      </p>
    </div>
  );
}
