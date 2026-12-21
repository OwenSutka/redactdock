import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Wallet } from 'ethers';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const secretsDir = join(root, '.secrets');
const walletFile = join(secretsDir, 'redactdock-wallet.json');

if (existsSync(walletFile)) {
  const existing = JSON.parse(readFileSync(walletFile, 'utf8'));
  console.log(`Receiving address: ${existing.address}`);
  console.log(`Wallet file already exists at ${walletFile} (not modified).`);
  process.exit(0);
}

mkdirSync(secretsDir, { recursive: true, mode: 0o700 });
const wallet = Wallet.createRandom();
const record = {
  address: wallet.address,
  privateKey: wallet.privateKey,
  mnemonic: wallet.mnemonic?.phrase || null,
  path: wallet.path || null,
  network: 'Base (chainId 8453)',
  token: 'USDC',
  createdAt: new Date().toISOString(),
};
writeFileSync(walletFile, JSON.stringify(record, null, 2), { mode: 0o600 });
console.log(`Created new receiving wallet. Public address: ${record.address}`);
console.log(`Recovery JSON saved to ${walletFile} (gitignored). Back it up; never share it.`);
console.log('Only the public address should go into production environment variables.');
