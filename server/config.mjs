import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE_USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bda02913';
const BASE_CHAIN_ID = 8453;

function positiveInt(value, fallback, name) {
  const parsed = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    if (value === undefined || value === '') return fallback;
    throw new Error(`${name} must be a positive integer`);
  }
  return parsed;
}

function resolveFromRoot(path) {
  return isAbsolute(path) ? path : resolve(ROOT, path);
}

export function loadConfig(env = process.env) {
  const port = positiveInt(env.PORT, 3101, 'PORT');
  const publicUrl = (env.PUBLIC_URL || `http://127.0.0.1:${port}`).replace(/\/+$/, '');
  const priceCents = positiveInt(env.PRICE_CENTS, 1900, 'PRICE_CENTS');
  const stripeSecretKey = (env.STRIPE_SECRET_KEY || '').trim();
  const stripePriceId = (env.STRIPE_PRICE_ID || '').trim();
  const cryptoPayTo = (env.CRYPTO_PAY_TO || '').trim();
  const cryptoEnabled = (env.CRYPTO_ENABLED || (cryptoPayTo ? 'true' : 'false')) === 'true';
  if (cryptoEnabled && !/^0x[0-9a-fA-F]{40}$/.test(cryptoPayTo)) {
    throw new Error('CRYPTO_PAY_TO must be a 42-character EVM address when crypto checkout is enabled');
  }
  const price = priceCents / 100;
  const rpcUrls = (env.CRYPTO_RPC_URL || 'https://base-rpc.publicnode.com,https://base.drpc.org')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);
  if (cryptoEnabled && rpcUrls.length === 0) {
    throw new Error('CRYPTO_RPC_URL must list at least one RPC endpoint when crypto is enabled');
  }
  return {
    root: ROOT,
    distDir: resolveFromRoot(env.DIST_DIR || 'dist'),
    host: env.HOST || '127.0.0.1',
    port,
    publicUrl,
    priceCents,
    currency: 'USD',
    planName: 'RedactDock Pro — Lifetime',
    freePageLimit: 2,
    adminToken: (env.ADMIN_TOKEN || '').trim(),
    dataDir: resolveFromRoot(env.DATA_DIR || 'server/data'),
    stripe: {
      enabled: stripeSecretKey.length > 0,
      secretKey: stripeSecretKey,
      priceId: stripePriceId,
      mode:
        stripeSecretKey.startsWith('sk_live_') || stripeSecretKey.startsWith('rk_live_')
          ? 'live'
          : stripeSecretKey
            ? 'test'
            : 'off',
      apiBase: (env.STRIPE_API_BASE || 'https://api.stripe.com').replace(/\/+$/, ''),
    },
    crypto: {
      enabled: cryptoEnabled,
      chainName: env.CRYPTO_CHAIN_NAME || 'Base',
      chainId: positiveInt(env.CRYPTO_CHAIN_ID, BASE_CHAIN_ID, 'CRYPTO_CHAIN_ID'),
      tokenSymbol: 'USDC',
      tokenContract: env.CRYPTO_USDC_CONTRACT || BASE_USDC,
      payTo: cryptoPayTo,
      rpcUrls,
      minConfirmations: positiveInt(env.CRYPTO_MIN_CONFIRMATIONS, 2, 'CRYPTO_MIN_CONFIRMATIONS'),
      orderTtlMs: positiveInt(env.CRYPTO_ORDER_TTL_MINUTES, 45, 'CRYPTO_ORDER_TTL_MINUTES') * 60_000,
    },
    usdCryptoPriceLabel: `${price.toFixed(2)} USDC`,
  };
}
