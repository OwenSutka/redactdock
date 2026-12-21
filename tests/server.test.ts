import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { loadConfig } from '../server/config.mjs';
import {
  Store,
  generateLicenseKey,
  normalizeLicenseKey,
} from '../server/store.mjs';
import {
  PaymentError,
  TRANSFER_TOPIC,
  completeStripeOrder,
  createCryptoOrder,
  createStripeOrder,
  padAddress,
  verifyCryptoOrder,
} from '../server/payments.mjs';
import { createApp } from '../server/app.mjs';

const tempDirs: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'redactdock-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length) rmSync(tempDirs.pop()!, { recursive: true, force: true });
});

const PAY_TO = `0x${'1'.repeat(40)}`;

function makeConfig(overrides: Record<string, string | undefined> = {}) {
  return loadConfig({
    PUBLIC_URL: 'https://redactdock.test',
    PRICE_CENTS: '1900',
    DATA_DIR: tempDir(),
    ADMIN_TOKEN: 'admin-test-token',
    CRYPTO_ENABLED: 'true',
    CRYPTO_PAY_TO: PAY_TO,
    CRYPTO_RPC_URL: 'https://rpc.test',
    CRYPTO_MIN_CONFIRMATIONS: '2',
    STRIPE_SECRET_KEY: 'sk_test_example',
    STRIPE_API_BASE: 'https://stripe.test',
    ...overrides,
  });
}

function rpcResponse(result: unknown) {
  return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

describe('licenses and storage', () => {
  it('creates normalized, high-entropy license keys that verify once issued to an order', () => {
    const bytes = Uint8Array.from({ length: 16 }, (_, index) => index + 1);
    const key = generateLicenseKey(bytes);
    expect(key).toMatch(/^RD(?:-[A-Z2-9]{4}){4}$/);
    expect(normalizeLicenseKey(` ${key.toLowerCase()} `)).toBe(key);

    const store = new Store({ dataDir: tempDir() });
    expect(store.verifyLicense(key)).toEqual({ valid: false });
    const order = store.createOrder({ provider: 'crypto', amountCents: 1901 });
    const paid = store.markPaid(order.id, { txHash: '0xaaa' });
    expect(paid.status).toBe('paid');
    expect(store.verifyLicense(paid.licenseKey.replace(/-/g, ' '))).toMatchObject({
      valid: true,
      plan: 'pro_lifetime',
    });
    expect(store.verifyLicense(`${paid.licenseKey.slice(0, -1)}X`)).toEqual({ valid: false });
    expect(store.stats()).toMatchObject({ ordersTotal: 1, ordersPaid: 1, revenueCents: 1901 });
  });

  it('persists state across restarts and never treats a used transaction as reusable', () => {
    const dir = tempDir();
    const first = new Store({ dataDir: dir });
    const order = first.createOrder({ provider: 'crypto', amountCents: 1901 });
    first.markPaid(order.id, { txHash: '0xused' });
    const second = new Store({ dataDir: dir });
    expect(second.getOrder(order.id)?.status).toBe('paid');
    expect(second.verifyLicense(second.getOrder(order.id)!.licenseKey).valid).toBe(true);
    expect(second.isTxUsed('0xused')).toBe(true);
    expect(second.isTxUsed('0xused', order.id)).toBe(false);
  });
});

describe('USDC on Base checkout', () => {
  it('allocates distinct cent amounts to open orders and verifies a matching transfer', async () => {
    const config = makeConfig();
    const store = new Store({ dataDir: config.dataDir });
    let latestBlock = '0x1000';
    const fetchMock = async () => rpcResponse(latestBlock);

    const first = await createCryptoOrder({ store, config, fetchImpl: fetchMock });
    const second = await createCryptoOrder({ store, config, fetchImpl: fetchMock });
    expect(first.amountCents).toBe(1901);
    expect(second.amountCents).toBe(1902);
    expect(first.amountMicro).toBe('19010000');
    expect(first.expiresAt - first.createdAt).toBe(45 * 60_000);

    const transferLog = {
      address: config.crypto.tokenContract,
      topics: [TRANSFER_TOPIC, padAddress(PAY_TO), padAddress(PAY_TO)],
      data: `0x${BigInt(first.amountMicro).toString(16)}`,
      blockNumber: '0x1000',
      logIndex: '0x0',
      transactionHash: '0x' + 'a'.repeat(64),
      removed: false,
    };
    latestBlock = '0x1001';
    const fetchWithLog = async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      if (body.method === 'eth_blockNumber') return rpcResponse(latestBlock);
      if (body.method === 'eth_getLogs') return rpcResponse([transferLog]);
      throw new Error(`Unexpected RPC method ${body.method}`);
    };
    const paid = await verifyCryptoOrder({
      order: first,
      store,
      config,
      fetchImpl: fetchWithLog as typeof fetch,
      now: () => first.createdAt + 5000,
    });
    expect(paid.status).toBe('paid');
    expect(store.verifyLicense(paid.licenseKey).valid).toBe(true);
    expect(paid.txHash).toBe(transferLog.transactionHash);

    const replay = await verifyCryptoOrder({
      order: second,
      store,
      config,
      fetchImpl: fetchWithLog as typeof fetch,
      now: () => second.createdAt + 5000,
    });
    expect(replay.status).toBe('pending');
  });

  it('does not mark an order paid before the required confirmations', async () => {
    const config = makeConfig();
    const store = new Store({ dataDir: config.dataDir });
    const order = await createCryptoOrder({
      store,
      config,
      fetchImpl: (async () => rpcResponse('0x1000')) as typeof fetch,
    });
    const log = {
      address: config.crypto.tokenContract,
      topics: [TRANSFER_TOPIC, null, padAddress(PAY_TO)],
      data: `0x${BigInt(order.amountMicro).toString(16)}`,
      blockNumber: '0x1000',
      logIndex: '0x0',
      transactionHash: '0x' + 'b'.repeat(64),
    };
    const fetchMock = async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      return body.method === 'eth_blockNumber' ? rpcResponse('0x1000') : rpcResponse([log]);
    };
    const pending = await verifyCryptoOrder({
      order,
      store,
      config,
      fetchImpl: fetchMock as typeof fetch,
    });
    expect(pending.status).toBe('pending');
    expect(store.stats().ordersPaid).toBe(0);
  });

  it('fails cleanly when the RPC is unreachable', async () => {
    const config = makeConfig();
    const store = new Store({ dataDir: config.dataDir });
    await expect(
      createCryptoOrder({
        store,
        config,
        fetchImpl: (async () => {
          throw new Error('offline');
        }) as typeof fetch,
      }),
    ).rejects.toMatchObject({ name: 'PaymentError', status: 503 });
  });
});

describe('Stripe card checkout', () => {
  it('uses a configured Stripe Price ID and recognizes restricted live keys', async () => {
    const config = makeConfig({
      STRIPE_SECRET_KEY: 'rk_live_example',
      STRIPE_PRICE_ID: 'price_existing_123',
    });
    expect(config.stripe).toMatchObject({ enabled: true, mode: 'live', priceId: 'price_existing_123' });
    const store = new Store({ dataDir: config.dataDir });
    let form: URLSearchParams | null = null;
    const createFetch = async (_url: string, init: RequestInit) => {
      form = new URLSearchParams(String(init.body));
      return new Response(
        JSON.stringify({
          id: 'cs_test_price',
          url: 'https://checkout.stripe.test/c/pay/cs_test_price',
          expires_at: Math.floor(Date.now() / 1000) + 1800,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    };
    await createStripeOrder({ store, config, fetchImpl: createFetch as typeof fetch });
    expect(form?.get('line_items[0][price]')).toBe('price_existing_123');
    expect(form?.get('line_items[0][quantity]')).toBe('1');
    expect(form?.get('line_items[0][price_data][unit_amount]')).toBeNull();
    expect(form?.get('branding_settings[display_name]')).toBe('RedactDock');
  });

  it('creates a dynamic Checkout Session and issues Pro only after a verified payment', async () => {
    const config = makeConfig();
    const store = new Store({ dataDir: config.dataDir });
    let form: URLSearchParams | null = null;
    const createFetch = async (_url: string, init: RequestInit) => {
      form = new URLSearchParams(String(init.body));
      return new Response(
        JSON.stringify({
          id: 'cs_test_12345',
          url: 'https://checkout.stripe.test/c/pay/cs_test_12345',
          expires_at: Math.floor(Date.now() / 1000) + 1800,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    };
    const order = await createStripeOrder({
      store,
      config,
      fetchImpl: createFetch as typeof fetch,
    });
    expect(order.status).toBe('pending');
    expect(form?.get('mode')).toBe('payment');
    expect(form?.get('line_items[0][price_data][unit_amount]')).toBe('1900');
    expect(form?.get('metadata[order_id]')).toBe(order.id);
    expect(form?.get('success_url')).toContain('{CHECKOUT_SESSION_ID}');

    const completeFetch = async () =>
      new Response(
        JSON.stringify({
          id: 'cs_test_12345',
          status: 'complete',
          payment_status: 'paid',
          amount_total: 1900,
          currency: 'usd',
          metadata: { order_id: order.id },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    const paid = await completeStripeOrder({
      sessionId: 'cs_test_12345',
      store,
      config,
      fetchImpl: completeFetch as typeof fetch,
    });
    expect(paid.status).toBe('paid');
    expect(store.verifyLicense(paid.licenseKey).valid).toBe(true);
    expect(store.stats().revenueCents).toBe(1900);
  });

  it('rejects a session with a mismatched amount', async () => {
    const config = makeConfig();
    const store = new Store({ dataDir: config.dataDir });
    const order = store.createOrder({
      provider: 'stripe',
      stripeSessionId: 'cs_test_bad_amount',
      amountCents: 1900,
      basePriceCents: 1900,
    });
    const completeFetch = async () =>
      new Response(
        JSON.stringify({
          id: 'cs_test_bad_amount',
          status: 'complete',
          payment_status: 'paid',
          amount_total: 100,
          currency: 'usd',
          metadata: { order_id: order.id },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    await expect(
      completeStripeOrder({
        sessionId: 'cs_test_bad_amount',
        store,
        config,
        fetchImpl: completeFetch as typeof fetch,
      }),
    ).rejects.toMatchObject({ name: 'PaymentError', status: 409, code: 'amount_mismatch' });
    expect(store.getOrder(order.id)?.status).toBe('pending');
  });
});

describe('HTTP API', () => {
  it('serves health/config, enforces admin auth, and validates license keys', async () => {
    const config = makeConfig({ CRYPTO_ENABLED: 'false', STRIPE_SECRET_KEY: '' });
    const store = new Store({ dataDir: config.dataDir });
    const server = createApp({
      config,
      store,
      logger: { log() {}, error() {} },
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const base = `http://127.0.0.1:${port}`;
    try {
      const health = await fetch(`${base}/api/health`).then((r) => r.json());
      expect(health).toMatchObject({ ok: true, service: 'redactdock' });

      const cfg = await fetch(`${base}/api/config`).then((r) => r.json());
      expect(cfg).toMatchObject({
        priceCents: 1900,
        currency: 'USD',
        freePageLimit: 2,
        stripe: { enabled: false },
        crypto: { enabled: false },
      });
      expect(JSON.stringify(cfg)).not.toContain('secret');

      const denied = await fetch(`${base}/api/admin/stats`);
      expect(denied.status).toBe(401);
      const allowed = await fetch(`${base}/api/admin/stats`, {
        headers: { authorization: 'Bearer admin-test-token' },
      });
      expect(allowed.status).toBe(200);
      expect(await allowed.json()).toMatchObject({ ordersPaid: 0, revenueCents: 0 });

      const badKey = await fetch(`${base}/api/license/verify`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: 'nope' }),
      }).then((r) => r.json());
      expect(badKey).toEqual({ valid: false });

      const disabledOrder = await fetch(`${base}/api/orders`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider: 'stripe' }),
      });
      expect(disabledOrder.status).toBe(400);

      const notFound = await fetch(`${base}/api/unknown`);
      expect(notFound.status).toBe(404);
    } finally {
      server.close();
      await once(server, 'close');
    }
  });
});
