import { createHmac, timingSafeEqual } from 'node:crypto';

export function getPaymentsConfig() {
  const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  const feePct = Math.min(20, Math.max(0, Number(process.env.PLATFORM_FEE_PCT ?? 2.5)));
  return {
    razorpayConfigured,
    razorpayKeyId: razorpayConfigured ? process.env.RAZORPAY_KEY_ID : null,
    razorpayWebhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
    stripeConfigured,
    stripeWebhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
    platformFeePct: feePct,
    mode: razorpayConfigured || stripeConfigured ? 'live-or-sandbox' : 'unconfigured'
  };
}

export function computeSplit(amountInr) {
  const cfg = getPaymentsConfig();
  const amount = Math.round(Number(amountInr) * 100) / 100;
  const fee = Math.round(amount * (cfg.platformFeePct / 100) * 100) / 100;
  return { amountInr: amount, platformFeeInr: fee, farmerPayoutInr: Math.round((amount - fee) * 100) / 100 };
}

function safeEqualHex(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function verifyRazorpayPaymentSignature({ orderId, paymentId, signature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqualHex(expected, signature);
}

export function verifyRazorpayWebhookSignature(rawBody, signatureHeader) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !rawBody || !signatureHeader) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqualHex(expected, signatureHeader);
}

export function verifyStripeWebhookSignature(rawBody, sigHeader) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !rawBody || !sigHeader) return false;
  const parts = Object.fromEntries(
    String(sigHeader).split(',').map(kv => {
      const [k, v] = kv.split('=');
      return [k?.trim(), v?.trim()];
    })
  );
  if (!parts.t || !parts.v1) return false;
  const ageSec = Math.abs(Date.now() / 1000 - Number(parts.t));
  if (!Number.isFinite(ageSec) || ageSec > 300) return false;
  const payload = `${parts.t}.${rawBody.toString('utf8')}`;
  const expected = createHmac('sha256', secret).update(payload).digest('hex');
  return safeEqualHex(expected, parts.v1);
}

export async function createRazorpayOrder({ amountInr, receipt, notes = {} }) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error('Razorpay credentials are not configured.');
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const r = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: Math.round(amountInr * 100), currency: 'INR', receipt: String(receipt).slice(0, 40), notes }),
    signal: AbortSignal.timeout(10000)
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error?.description || 'Razorpay order creation failed');
  return { providerOrderId: data.id, raw: data };
}

export async function refundRazorpayPayment({ paymentId, amountInr, reason = '' }) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error('Razorpay credentials are not configured.');
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const r = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: Math.round(amountInr * 100), notes: { reason: String(reason).slice(0, 120) } }),
    signal: AbortSignal.timeout(10000)
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error?.description || 'Razorpay refund failed');
  return { refundId: data.id };
}

export async function createStripeCheckoutSession({ amountInr, orderId, cropName, successUrl, cancelUrl }) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error('Stripe credentials are not configured.');
  const params = new URLSearchParams();
  params.set('mode', 'payment');
  params.set('success_url', successUrl);
  params.set('cancel_url', cancelUrl);
  params.set('client_reference_id', String(orderId));
  params.set('line_items[0][price_data][currency]', 'inr');
  params.set('line_items[0][price_data][unit_amount]', String(Math.round(amountInr * 100)));
  params.set('line_items[0][price_data][product_data][name]', `FarmPulse Order — ${cropName}`);
  params.set('line_items[0][quantity]', '1');
  params.set('metadata[orderId]', String(orderId));

  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
    signal: AbortSignal.timeout(10000)
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error?.message || 'Stripe checkout creation failed');
  return { providerOrderId: data.id, checkoutUrl: data.url };
}

export async function refundStripePayment({ paymentIntentId, amountInr }) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error('Stripe credentials are not configured.');
  const params = new URLSearchParams();
  params.set('payment_intent', paymentIntentId);
  if (amountInr) params.set('amount', String(Math.round(amountInr * 100)));
  const r = await fetch('https://api.stripe.com/v1/refunds', {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
    signal: AbortSignal.timeout(10000)
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error?.message || 'Stripe refund failed');
  return { refundId: data.id };
}
