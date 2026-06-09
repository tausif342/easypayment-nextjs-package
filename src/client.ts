/**
 * @fileoverview Server-side client for the Easy Payment Gateway API.
 *
 * This class should only be used on the server (API routes, server components,
 * server actions) because it requires the secret API key.
 *
 * @example
 * ```ts
 * import { EasyPaymentClient } from "@easypayment/nextjs";
 *
 * const client = new EasyPaymentClient({
 *   apiKey: process.env.EASYPAYMENT_API_KEY!,
 * });
 *
 * const payment = await client.createPayment({
 *   slug: "pro-plan",
 *   amount: 4999,
 *   method: "card",
 *   customerName: "Jane Doe",
 *   customerEmail: "jane@example.com",
 *   customerPhone: "+1234567890",
 * });
 * ```
 */

import type {
  EasyPaymentConfig,
  CreatePaymentParams,
  CreatePaymentResponse,
  VerifyPaymentResponse,
  RefundParams,
  RefundResponse,
  EasyPaymentApiError,
} from "./types";

// ---------------------------------------------------------------------------
// Default configuration
// ---------------------------------------------------------------------------

const DEFAULT_BASE_URL = "https://api.easypayment.io";
const DEFAULT_TIMEOUT = 30_000;

// ---------------------------------------------------------------------------
// Custom error
// ---------------------------------------------------------------------------

/**
 * Error thrown when an Easy Payment API request fails.
 */
export class EasyPaymentClientError extends Error {
  /** Machine-readable error code from the API. */
  public readonly code: string;
  /** HTTP status code returned by the API. */
  public readonly statusCode: number;

  constructor(apiError: EasyPaymentApiError) {
    super(apiError.message);
    this.name = "EasyPaymentClientError";
    this.code = apiError.code;
    this.statusCode = apiError.statusCode;
  }
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

/**
 * Server-side client for interacting with the Easy Payment Gateway API.
 *
 * **Never expose this class to the browser** — it requires a secret API key.
 */
export class EasyPaymentClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(config: EasyPaymentConfig) {
    if (!config.apiKey) {
      throw new Error(
        "EasyPaymentClient: an `apiKey` is required. " +
          "Set EASYPAYMENT_API_KEY in your .env or pass it directly."
      );
    }

    this.apiKey = config.apiKey;
    this.baseUrl = (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.timeout = config.timeout ?? DEFAULT_TIMEOUT;
  }

  // -----------------------------------------------------------------------
  // Create Payment
  // -----------------------------------------------------------------------

  /**
   * Create a new payment through the Easy Payment Gateway.
   *
   * @param params - Payment creation parameters.
   * @returns The created payment details including `trxId` and `checkoutUrl`.
   * @throws {EasyPaymentClientError} When the API returns an error response.
   */
  async createPayment(
    params: CreatePaymentParams
  ): Promise<CreatePaymentResponse> {
    this.validateCreateParams(params);

    const response = await this.request<CreatePaymentResponse>(
      "POST",
      "/api/pay/create",
      params
    );

    return response;
  }

  // -----------------------------------------------------------------------
  // Verify Payment
  // -----------------------------------------------------------------------

  /**
   * Verify the status of an existing payment.
   *
   * @param trxId - The transaction ID returned by `createPayment`.
   * @returns The current payment status and details.
   * @throws {EasyPaymentClientError} When the API returns an error response.
   */
  async verifyPayment(trxId: string): Promise<VerifyPaymentResponse> {
    if (!trxId || typeof trxId !== "string") {
      throw new Error("EasyPaymentClient: `trxId` must be a non-empty string.");
    }

    const response = await this.request<VerifyPaymentResponse>(
      "GET",
      `/api/pay/verify/${encodeURIComponent(trxId)}`
    );

    return response;
  }

  // -----------------------------------------------------------------------
  // Refund Payment
  // -----------------------------------------------------------------------

  /**
   * Initiate a refund for a previously completed payment.
   *
   * @param params - Refund parameters including the `trxId`.
   * @returns The refund details.
   * @throws {EasyPaymentClientError} When the API returns an error response.
   */
  async refundPayment(params: RefundParams): Promise<RefundResponse> {
    if (!params.trxId || typeof params.trxId !== "string") {
      throw new Error("EasyPaymentClient: `trxId` must be a non-empty string.");
    }

    const response = await this.request<RefundResponse>(
      "POST",
      "/api/pay/refund",
      params
    );

    return response;
  }

  // -----------------------------------------------------------------------
  // Internal helpers
  // -----------------------------------------------------------------------

  /**
   * Validate required fields for payment creation before making the API call.
   */
  private validateCreateParams(params: CreatePaymentParams): void {
    if (!params.slug) {
      throw new Error("EasyPaymentClient: `slug` is required.");
    }
    if (!params.amount || params.amount <= 0) {
      throw new Error("EasyPaymentClient: `amount` must be a positive number.");
    }
    if (!params.method) {
      throw new Error("EasyPaymentClient: `method` is required.");
    }
    if (!params.customerName) {
      throw new Error("EasyPaymentClient: `customerName` is required.");
    }
    if (!params.customerEmail) {
      throw new Error("EasyPaymentClient: `customerEmail` is required.");
    }
    if (!params.customerPhone) {
      throw new Error("EasyPaymentClient: `customerPhone` is required.");
    }
  }

  /**
   * Execute an HTTP request against the Easy Payment API.
   */
  private async request<T>(
    method: "GET" | "POST" | "PUT" | "DELETE",
    path: string,
    body?: unknown
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${this.apiKey}`,
      "X-SDK": "nextjs",
      "X-SDK-Version": "1.0.0",
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const fetchOptions: RequestInit = {
        method,
        headers,
        signal: controller.signal,
      };

      if (body && method !== "GET") {
        fetchOptions.body = JSON.stringify(body);
      }

      const res = await fetch(url, fetchOptions);

      // Parse the response JSON regardless of status — the API always
      // returns a structured JSON body.
      const data = await res.json();

      if (!res.ok) {
        const apiError: EasyPaymentApiError = {
          code: data.code ?? "UNKNOWN_ERROR",
          message: data.message ?? `Request failed with status ${res.status}`,
          statusCode: res.status,
        };
        throw new EasyPaymentClientError(apiError);
      }

      return data as T;
    } catch (error) {
      // Re-throw our own errors directly.
      if (error instanceof EasyPaymentClientError) {
        throw error;
      }

      // Wrap network / timeout errors.
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new Error(
          "EasyPaymentClient: request timed out after " +
            `${this.timeout}ms.`
        );
      }

      throw new Error(
        `EasyPaymentClient: network error — ${(error as Error).message}`
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
