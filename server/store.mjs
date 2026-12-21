import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeLicenseKey(key) {
  const compact = String(key ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^RD[A-Z2-9]{16}$/.test(compact)) {
    const groups = compact.slice(2).match(/.{4}/g);
    return `RD-${groups.join('-')}`;
  }
  return compact;
}

export function hashLicenseKey(key) {
  return createHash('sha256').update(normalizeLicenseKey(key)).digest('hex');
}

export function generateLicenseKey(bytes = randomBytes(16)) {
  const groups = [];
  for (let group = 0; group < 4; group += 1) {
    let text = '';
    for (let i = 0; i < 4; i += 1) {
      text += KEY_ALPHABET[bytes[group * 4 + i] & 31];
    }
    groups.push(text);
  }
  return `RD-${groups.join('-')}`;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export class Store {
  constructor({ dataDir, now = Date.now }) {
    this.dataDir = dataDir;
    this.now = now;
    this.file = join(dataDir, 'state.json');
    this.state = { version: 1, orders: {}, licenses: {}, usedTx: {} };
    mkdirSync(dataDir, { recursive: true, mode: 0o700 });
    if (existsSync(this.file)) {
      const loaded = JSON.parse(readFileSync(this.file, 'utf8'));
      this.state = {
        version: 1,
        orders: loaded.orders || {},
        licenses: loaded.licenses || {},
        usedTx: loaded.usedTx || {},
      };
    }
  }

  persist() {
    const temp = `${this.file}.tmp-${process.pid}`;
    writeFileSync(temp, JSON.stringify(this.state, null, 2), { encoding: 'utf8', mode: 0o600 });
    renameSync(temp, this.file);
    try {
      chmodSync(this.file, 0o600);
    } catch {
      // Windows does not expose POSIX modes; access is still scoped to the user profile.
    }
  }

  newOrderId() {
    return `ord_${randomBytes(12).toString('hex')}`;
  }

  createOrder(fields) {
    const now = this.now();
    const order = {
      id: fields.id || this.newOrderId(),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
      ...fields,
    };
    this.state.orders[order.id] = order;
    this.persist();
    return clone(order);
  }

  getOrder(id) {
    const order = this.state.orders[id];
    return order ? clone(order) : null;
  }

  updateOrder(id, patch) {
    const order = this.state.orders[id];
    if (!order) return null;
    Object.assign(order, patch, { updatedAt: this.now() });
    this.persist();
    return clone(order);
  }

  expireIfDue(order) {
    if (order.status === 'pending' && order.expiresAt && this.now() > order.expiresAt) {
      return this.updateOrder(order.id, { status: 'expired' });
    }
    return order;
  }

  allocCryptoAmount(basePriceCents) {
    const now = this.now();
    const occupied = new Set();
    for (const order of Object.values(this.state.orders)) {
      if (order.provider !== 'crypto' || order.status !== 'pending') continue;
      if (order.expiresAt && order.expiresAt < now) continue;
      occupied.add(order.amountCents);
    }
    for (let offset = 1; offset <= 999; offset += 1) {
      if (!occupied.has(basePriceCents + offset)) return basePriceCents + offset;
    }
    throw new Error('Too many open crypto orders; try again shortly.');
  }

  isTxUsed(txHash, exceptOrderId = null) {
    const usedBy = this.state.usedTx[txHash];
    return Boolean(usedBy && usedBy !== exceptOrderId);
  }

  markPaid(orderId, { txHash = null, stripeSessionId = null, paidAt = this.now() } = {}) {
    const order = this.state.orders[orderId];
    if (!order) return null;
    if (order.status === 'paid' && order.licenseKey) return clone(order);
    if (txHash) {
      if (this.state.usedTx[txHash]) throw new Error('Transaction already used.');
      this.state.usedTx[txHash] = orderId;
    }
    let key = order.licenseKey;
    if (!key) {
      do {
        key = generateLicenseKey();
      } while (this.state.licenses[hashLicenseKey(key)]);
      const keyHash = hashLicenseKey(key);
      this.state.licenses[keyHash] = {
        keyHash,
        plan: 'pro_lifetime',
        orderId,
        issuedAt: paidAt,
        revoked: false,
      };
      order.licenseKey = key;
    }
    Object.assign(order, {
      status: 'paid',
      paidAt,
      updatedAt: this.now(),
      ...(txHash ? { txHash } : {}),
      ...(stripeSessionId ? { stripeSessionId } : {}),
    });
    this.persist();
    return clone(order);
  }

  verifyLicense(key) {
    const normalized = normalizeLicenseKey(key);
    if (!/^RD-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(normalized)) {
      return { valid: false };
    }
    const license = this.state.licenses[hashLicenseKey(normalized)];
    if (!license || license.revoked) return { valid: false };
    return {
      valid: true,
      plan: license.plan,
      issuedAt: license.issuedAt,
    };
  }

  stats() {
    const orders = Object.values(this.state.orders);
    const paid = orders.filter((order) => order.status === 'paid');
    const revenueCents = paid.reduce((sum, order) => sum + (order.amountCents || 0), 0);
    const now = this.now();
    const dayAgo = now - 24 * 60 * 60 * 1000;
    return {
      ordersTotal: orders.length,
      ordersPaid: paid.length,
      ordersPending: orders.filter((order) => order.status === 'pending' && order.expiresAt > now).length,
      revenueCents,
      revenueUsd: (revenueCents / 100).toFixed(2),
      paidLast24h: paid.filter((order) => order.paidAt >= dayAgo).length,
      revenueLast24hCents: paid
        .filter((order) => order.paidAt >= dayAgo)
        .reduce((sum, order) => sum + (order.amountCents || 0), 0),
      byProvider: paid.reduce((acc, order) => {
        acc[order.provider] = (acc[order.provider] || 0) + 1;
        return acc;
      }, {}),
      recentOrders: [...orders]
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 20)
        .map((order) => ({
          id: order.id,
          status: order.status,
          provider: order.provider,
          amountCents: order.amountCents,
          createdAt: order.createdAt,
          paidAt: order.paidAt || null,
        })),
    };
  }
}
