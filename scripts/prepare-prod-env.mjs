import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const secrets = join(root, '.secrets');
const walletFile = join(secrets, 'redactdock-wallet.json');
const envFile = join(secrets, 'prod.env');
const host = 'redactdock.104-248-122-142.sslip.io';
if (!existsSync(walletFile)) throw new Error('Generate the receiving wallet first.');
const { address } = JSON.parse(readFileSync(walletFile, 'utf8'));

let adminToken = '';
let existingStripePriceId = '';
if (existsSync(envFile)) {
  const existing = readFileSync(envFile, 'utf8');
  const match = existing.match(/^ADMIN_TOKEN=(.+)$/m);
  if (match) adminToken = match[1].trim();
  const priceMatch = existing.match(/^STRIPE_PRICE_ID=(.+)$/m);
  if (priceMatch) existingStripePriceId = priceMatch[1].trim();
}
if (!adminToken) adminToken = randomBytes(32).toString('hex');
const stripeKeyFile = join(secrets, 'stripe-secret.txt');
const stripeKey = existsSync(stripeKeyFile) ? readFileSync(stripeKeyFile, 'utf8').trim() : '';
const stripePriceId = process.env.STRIPE_PRICE_ID || existingStripePriceId || 'price_1Up1R1E3WjQ8bCHjNLQ3Km6d';

const env = [
  'PORT=3101',
  'HOST=127.0.0.1',
  `PUBLIC_URL=https://${host}`,
  'PRICE_CENTS=1900',
  'DATA_DIR=/var/lib/redactdock',
  `ADMIN_TOKEN=${adminToken}`,
  `STRIPE_SECRET_KEY=${stripeKey}`,
  `STRIPE_PRICE_ID=${stripePriceId}`,
  'STRIPE_API_BASE=https://api.stripe.com',
  'CRYPTO_ENABLED=true',
  `CRYPTO_PAY_TO=${address}`,
  'CRYPTO_RPC_URL=https://base-rpc.publicnode.com,https://base.drpc.org,https://base-mainnet.public.blastapi.io',
  'CRYPTO_MIN_CONFIRMATIONS=2',
  'CRYPTO_ORDER_TTL_MINUTES=45',
  'CRYPTO_CHAIN_NAME=Base',
  'CRYPTO_CHAIN_ID=8453',
  'CRYPTO_USDC_CONTRACT=0x833589fCD6eDb6E08f4c7C32D4f71b54bda02913',
  '',
].join('\n');

mkdirSync(secrets, { recursive: true, mode: 0o700 });
writeFileSync(envFile, env, { mode: 0o600 });
try {
  chmodSync(envFile, 0o600);
} catch {
  // POSIX modes are best-effort on Windows.
}
console.log(`Wrote production env file with public receiving address ${address}.`);
console.log('Admin token is stored only in .secrets/prod.env.');
