# @easypayment/nextjs

Official Next.js integration package for the **Easy Payment Gateway**. Provides a server-side API client, API route handlers, React hooks, and a pre-built checkout component — all with full TypeScript support.

---

## Installation

```bash
npm install @easypayment/nextjs
# or
yarn add @easypayment/nextjs
# or
pnpm add @easypayment/nextjs
```

### Peer Dependencies

This package requires Next.js 13+ and React 18+:

```bash
npm install next react react-dom
```

---

## Quick Start

### 1. Set Environment Variables

Add your Easy Payment API key to `.env.local`:

```env
EASYPAYMENT_API_KEY=ep_live_your_api_key_here
EASYPAYMENT_WEBHOOK_SECRET=whsec_your_webhook_secret_here
```

### 2. Create API Routes (App Router)

#### Payment Creation Route

Create `app/api/easypayment/create/route.ts`:

```ts
import { createPaymentHandler } from "@easypayment/nextjs/handlers";

export const POST = createPaymentHandler({
  onSuccess: ({ trxId, checkoutUrl }) => {
    console.log(`Payment created: ${trxId}`);
  },
});
```

#### Webhook Route

Create `app/api/easypayment/webhook/route.ts`:

```ts
import { webhookHandler } from "@easypayment/nextjs/handlers";

export const POST = webhookHandler({
  onPaymentCompleted: (payload) => {
    // Fulfill the order — update DB, send email, etc.
    console.log(`Payment completed: ${payload.trxId}`);
  },
  onPaymentFailed: (payload) => {
    console.warn(`Payment failed: ${payload.trxId}`);
  },
});
```

### 3. Use the Checkout Component

```tsx
"use client";

import { PaymentCheckout } from "@easypayment/nextjs/components/PaymentCheckout";

export default function CheckoutPage() {
  return (
    <PaymentCheckout
      slug="pro-plan"
      amount={4999} // $49.99 in cents
      currency="USD"
      methods={["card", "bank_transfer", "mobile_pay"]}
      onSuccess={(result) => {
        // Redirect customer to the hosted checkout page
        window.location.href = result.checkoutUrl;
      }}
      onError={(error) => {
        console.error("Payment error:", error);
      }}
    />
  );
}
```

---

## API Reference

### Server-Side Client

Import the client class for use in API routes, server components, or server actions:

```ts
import { EasyPaymentClient } from "@easypayment/nextjs";
```

#### `new EasyPaymentClient(config)`

| Option          | Type     | Required | Default                           |
|-----------------|----------|----------|-----------------------------------|
| `apiKey`        | `string` | ✅       | —                                 |
| `baseUrl`       | `string` | ❌       | `https://api.easypayment.io`      |
| `timeout`       | `number` | ❌       | `30000`                           |
| `webhookSecret` | `string` | ❌       | —                                 |

#### `client.createPayment(params)`

Creates a new payment.

```ts
const payment = await client.createPayment({
  slug: "pro-plan",
  amount: 4999,
  method: "card",
  customerName: "Jane Doe",
  customerEmail: "jane@example.com",
  customerPhone: "+1234567890",
});

// => { trxId, status, checkoutUrl, createdAt }
```

#### `client.verifyPayment(trxId)`

Verifies the status of an existing payment.

```ts
const verification = await client.verifyPayment("trx_abc123");

// => { trxId, status, amount, currency, method, paidAt }
```

#### `client.refundPayment(params)`

Initiates a refund for a completed payment.

```ts
const refund = await client.refundPayment({
  trxId: "trx_abc123",
  amount: 2500,       // Optional: partial refund
  reason: "Defective", // Optional
});

// => { refundId, trxId, status, amount, createdAt }
```

---

### Handler Factories

#### `createPaymentHandler(options?)`

Returns a Next.js App Router `POST` handler for payment creation.

```ts
import { createPaymentHandler } from "@easypayment/nextjs/handlers";

export const POST = createPaymentHandler({
  apiKey: process.env.EASYPAYMENT_API_KEY!,
  baseUrl: "https://api.easypayment.io",
  onSuccess: ({ trxId, checkoutUrl }) => { /* ... */ },
  onError: ({ message, code }) => { /* ... */ },
});
```

#### `webhookHandler(options?)`

Returns a Next.js App Router `POST` handler for webhook processing.

```ts
import { webhookHandler } from "@easypayment/nextjs/handlers";

export const POST = webhookHandler({
  webhookSecret: process.env.EASYPAYMENT_WEBHOOK_SECRET!,
  onPaymentCompleted: (payload) => { /* ... */ },
  onPaymentFailed: (payload) => { /* ... */ },
  onPaymentCancelled: (payload) => { /* ... */ },
  onRefundCompleted: (payload) => { /* ... */ },
  onRefundFailed: (payload) => { /* ... */ },
  onEvent: (payload) => { /* fires for every event */ },
});
```

---

### React Hook: `useEasyPayment`

```ts
import { useEasyPayment } from "@easypayment/nextjs/hooks/useEasyPayment";
```

#### Return Value

| Property        | Type                                                |
|-----------------|-----------------------------------------------------|
| `loading`       | `boolean`                                           |
| `error`         | `string \| null`                                    |
| `payment`       | `CreatePaymentResponse \| null`                     |
| `verification`  | `VerifyPaymentResponse \| null`                     |
| `createPayment` | `(params) => Promise<CreatePaymentResponse \| null>` |
| `verifyPayment` | `(trxId) => Promise<VerifyPaymentResponse \| null>`  |
| `reset`         | `() => void`                                        |

#### Example

```tsx
"use client";

import { useEasyPayment } from "@easypayment/nextjs/hooks/useEasyPayment";

function PaymentButton() {
  const { createPayment, loading, error, payment } = useEasyPayment();

  const handlePay = async () => {
    const result = await createPayment({
      slug: "pro-plan",
      amount: 4999,
      method: "card",
      customerName: "Jane Doe",
      customerEmail: "jane@example.com",
      customerPhone: "+1234567890",
    });

    if (result) {
      window.location.href = result.checkoutUrl;
    }
  };

  return (
    <div>
      <button onClick={handlePay} disabled={loading}>
        {loading ? "Processing…" : "Pay $49.99"}
      </button>
      {error && <p className="text-red-500">{error}</p>}
      {payment && <p>Transaction: {payment.trxId}</p>}
    </div>
  );
}
```

---

### Component: `<PaymentCheckout />`

```tsx
import { PaymentCheckout } from "@easypayment/nextjs/components/PaymentCheckout";
```

#### Props

| Prop           | Type                         | Required | Default     |
|----------------|------------------------------|----------|-------------|
| `slug`         | `string`                     | ✅       | —           |
| `amount`       | `number`                     | ✅       | —           |
| `currency`     | `string`                     | ❌       | `"USD"`     |
| `methods`      | `string[]`                   | ❌       | `["card"]`  |
| `submitLabel`  | `string`                     | ❌       | `"Pay Now"` |
| `onSuccess`    | `(result) => void`           | ❌       | —           |
| `onError`      | `(error) => void`            | ❌       | —           |
| `className`    | `string`                     | ❌       | `""`        |

---

## Webhook Events

| Event                  | Trigger                                |
|------------------------|----------------------------------------|
| `payment.completed`    | Customer successfully completed payment |
| `payment.failed`       | Payment attempt failed                 |
| `payment.cancelled`    | Customer cancelled the payment         |
| `refund.completed`     | Refund was successfully processed      |
| `refund.failed`        | Refund attempt failed                  |

### Webhook Payload

```ts
interface WebhookPayload {
  id: string;
  event: WebhookEventType;
  timestamp: string;
  trxId: string;
  status: PaymentStatus | RefundStatus;
  amount: number;
  data: Record<string, unknown>;
}
```

---

## Error Handling

All client methods throw `EasyPaymentClientError` on API errors:

```ts
import { EasyPaymentClientError } from "@easypayment/nextjs";

try {
  const payment = await client.createPayment(params);
} catch (error) {
  if (error instanceof EasyPaymentClientError) {
    console.error(`API Error [${error.code}]: ${error.message}`);
    console.error(`HTTP Status: ${error.statusCode}`);
  } else {
    console.error("Unexpected error:", error);
  }
}
```

---

## TypeScript

This package is written in TypeScript and exports comprehensive type definitions. All types are available from the main entry point:

```ts
import type {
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
} from "@easypayment/nextjs";
```

---

## Security Best Practices

1. **Never expose your API key in client-side code.** Always use API routes or server actions to communicate with the gateway.
2. **Always verify webhook signatures.** Set `EASYPAYMENT_WEBHOOK_SECRET` and use the `webhookHandler` which performs automatic verification.
3. **Use HTTPS in production.** The webhook endpoint must be publicly accessible over HTTPS.
4. **Idempotency.** Design your webhook handlers to be idempotent — the gateway may deliver the same webhook more than once.

---

## License

MIT © [Easy Payment](https://easypayment.io)
