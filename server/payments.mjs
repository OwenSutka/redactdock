export const TRANSFER_TOPIC =
  '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

export class PaymentError extends Error {
  constructor(message, status = 502, code = 'payment_error') {
    super(message);
    this.name = 'PaymentError';
    this.status = status;
    this.code = code;
  }
}

export function padAddress(address) {
  return `0x${'0'.repeat(24)}${address.toLowerCase().replace(/^0x/, '')}`;
}

export function usdToMicro(amountCents) {
  return BigInt(amountCents) * 10_000n;
}

async function rpcCallOnce(url, method, params, fetchImpl) {
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new PaymentError(
      'Could not reach the payment network. Please try again shortly.',
      503,
      'network_unavailable',
    );
  }
  if (!response.ok) {
    throw new PaymentError(
      'The payment network returned an error. Please try again shortly.',
      502,
      'network_error',
    );
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new PaymentError('The payment network returned an invalid response.', 502, 'network_error');
  }
  if (payload.error) {
    throw new PaymentError(
      'The payment network could not verify the transfer. Please try again shortly.',
      502,
      'network_error',
    );
  }
  return payload.result;
}

async function rpcCall(config, method, params, fetchImpl) {
  let lastError = null;
  for (const url of config.crypto.rpcUrls) {
    try {
      return await rpcCallOnce(url, method, params, fetchImpl);
    } catch (error) {
      lastError = error;
    }
  }
  if (lastError instanceof PaymentError) throw lastError;
  throw new PaymentError(
    'Could not reach the payment network. Please try again shortly.',
    503,
    'network_unavailable',
  );
}

export async function createCryptoOrder({ store, config, fetchImpl = fetch, now = Date.now }) {
  if (!config.crypto.enabled) {
    throw new PaymentError('Crypto checkout is not enabled.', 400, 'provider_disabled');
  }
  const createdBlock = await rpcCall(config, 'eth_blockNumber', [], fetchImpl);
  if (typeof createdBlock !== 'string' || !/^0x[0-9a-f]+$/i.test(createdBlock)) {
    throw new PaymentError('The payment network returned an invalid block.', 502, 'network_error');
  }
  const amountCents = store.allocCryptoAmount(config.priceCents);
  const amountMicro = usdToMicro(amountCents).toString();
  const createdAt = now();
  return store.createOrder({
    provider: 'crypto',
    basePriceCents: config.priceCents,
    amountCents,
    amountMicro,
    payTo: config.crypto.payTo,
    chainName: config.crypto.chainName,
    chainId: config.crypto.chainId,
    tokenSymbol: config.crypto.tokenSymbol,
    tokenContract: config.crypto.tokenContract,
    createdBlock,
    expiresAt: createdAt + config.crypto.orderTtlMs,
  });
}

export async function verifyCryptoOrder({
  order,
  store,
  config,
  fetchImpl = fetch,
  now = Date.now,
}) {
  if (order.provider !== 'crypto') {
    throw new PaymentError('This order is not a crypto order.', 400, 'wrong_provider');
  }
  if (order.status === 'paid') return order;
  if (now() > order.createdAt + 24 * 60 * 60 * 1000) {
    return store.expireIfDue(order);
  }

  const latestHex = await rpcCall(config, 'eth_blockNumber', [], fetchImpl);
  const latest = BigInt(latestHex);
  const logs = await rpcCall(
    config,
    'eth_getLogs',
    [
      {
        address: config.crypto.tokenContract,
        fromBlock: order.createdBlock,
        toBlock: latestHex,
        topics: [TRANSFER_TOPIC, null, padAddress(order.payTo)],
      },
    ],
    fetchImpl,
  );
  if (!Array.isArray(logs)) {
    throw new PaymentError('The payment network returned an invalid log response.', 502, 'network_error');
  }

  const expectedPayTo = padAddress(order.payTo);
  const expectedAmount = BigInt(order.amountMicro);
  const candidates = logs
    .filter((log) => {
      if (!log || log.removed) return false;
      if (String(log.address || '').toLowerCase() !== config.crypto.tokenContract.toLowerCase()) {
        return false;
      }
      if (!Array.isArray(log.topics) || log.topics.length < 3) return false;
      if (String(log.topics[2]).toLowerCase() !== expectedPayTo) return false;
      let value;
      try {
        value = BigInt(log.data);
      } catch {
        return false;
      }
      return value === expectedAmount;
    })
    .sort((a, b) => {
      const blockDiff = BigInt(a.blockNumber) - BigInt(b.blockNumber);
      if (blockDiff !== 0n) return blockDiff < 0n ? -1 : 1;
      return Number(BigInt(a.logIndex) - BigInt(b.logIndex));
    });

  for (const log of candidates) {
    if (store.isTxUsed(log.transactionHash, order.id)) continue;
    const confirmations = latest - BigInt(log.blockNumber) + 1n;
    if (confirmations < BigInt(config.crypto.minConfirmations)) continue;
    const updated = store.markPaid(order.id, { txHash: log.transactionHash, paidAt: now() });
    return updated;
  }
  return store.expireIfDue(order);
}

function encodeStripeForm(params) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    body.append(key, String(value));
  }
  return body;
}

async function stripeRequest(config, method, path, params, fetchImpl) {
  let response;
  try {
    response = await fetchImpl(`${config.stripe.apiBase}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${config.stripe.secretKey}`,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: params ? encodeStripeForm(params) : undefined,
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new PaymentError('Card checkout is temporarily unavailable.', 503, 'stripe_unreachable');
  }
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok || !payload) {
    throw new PaymentError('Card checkout is temporarily unavailable.', 502, 'stripe_error');
  }
  return payload;
}

export async function createStripeOrder({ store, config, fetchImpl = fetch, now = Date.now }) {
  if (!config.stripe.enabled) {
    throw new PaymentError('Card checkout is not enabled.', 400, 'provider_disabled');
  }
  const orderId = store.newOrderId();
  const expiresAtSeconds = Math.floor(now() / 1000) + 30 * 60;
  const lineItems = config.stripe.priceId
    ? {
        'line_items[0][quantity]': 1,
        'line_items[0][price]': config.stripe.priceId,
      }
    : {
        'line_items[0][quantity]': 1,
        'line_items[0][price_data][currency]': 'usd',
        'line_items[0][price_data][unit_amount]': config.priceCents,
        'line_items[0][price_data][product_data][name]': config.planName,
        'line_items[0][price_data][product_data][description]':
          'One-time purchase. Unlimited pages, sensitive-data detection, and redact-all-matches.',
      };
  const session = await stripeRequest(
    config,
    'POST',
    '/v1/checkout/sessions',
    {
      mode: 'payment',
      ...lineItems,
      'branding_settings[display_name]': 'RedactDock',
      success_url: `${config.publicUrl}/checkout?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${config.publicUrl}/pricing?checkout=cancelled`,
      'metadata[order_id]': orderId,
      expires_at: expiresAtSeconds,
    },
    fetchImpl,
  );
  if (!session.id || !session.url) {
    throw new PaymentError('Card checkout is temporarily unavailable.', 502, 'stripe_error');
  }
  return store.createOrder({
    id: orderId,
    provider: 'stripe',
    basePriceCents: config.priceCents,
    amountCents: config.priceCents,
    stripeSessionId: session.id,
    checkoutUrl: session.url,
    expiresAt: Number(session.expires_at || expiresAtSeconds) * 1000,
  });
}

export async function completeStripeOrder({
  sessionId,
  store,
  config,
  fetchImpl = fetch,
  now = Date.now,
}) {
  if (!config.stripe.enabled) {
    throw new PaymentError('Card checkout is not enabled.', 400, 'provider_disabled');
  }
  if (typeof sessionId !== 'string' || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    throw new PaymentError('Invalid checkout session.', 400, 'invalid_session');
  }
  const session = await stripeRequest(
    config,
    'GET',
    `/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
    null,
    fetchImpl,
  );
  if (session.payment_status !== 'paid' || session.status !== 'complete') {
    throw new PaymentError('Payment has not completed yet.', 409, 'not_paid');
  }
  if (
    session.amount_total !== config.priceCents ||
    String(session.currency || '').toLowerCase() !== 'usd'
  ) {
    throw new PaymentError('The payment amount did not match the order.', 409, 'amount_mismatch');
  }
  const orderId = session.metadata && session.metadata.order_id;
  const order = orderId ? store.getOrder(orderId) : null;
  if (!order || order.provider !== 'stripe' || order.stripeSessionId !== session.id) {
    throw new PaymentError('This payment does not match an open order.', 404, 'order_mismatch');
  }
  if (order.status === 'paid') return order;
  return store.markPaid(order.id, { stripeSessionId: session.id, paidAt: now() });
}
