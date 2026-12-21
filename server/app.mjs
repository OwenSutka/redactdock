import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import {
  PaymentError,
  completeStripeOrder,
  createCryptoOrder,
  createStripeOrder,
  verifyCryptoOrder,
} from './payments.mjs';

const VERSION = '0.1.0';
const MAX_BODY_BYTES = 16 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.bcmap': 'application/octet-stream',
  '.pfb': 'application/octet-stream',
  '.ttf': 'font/ttf',
};

class HttpError extends Error {
  constructor(status, message, code = 'request_error') {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

function setSecurityHeaders(res) {
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self'",
      "worker-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; '),
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
}

function sendJson(res, status, payload) {
  if (res.writableEnded) return;
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Length', Buffer.byteLength(body));
  res.end(body);
}

function readJson(req) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        rejectBody(new HttpError(413, 'Request body is too large.', 'body_too_large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (total === 0) return resolveBody({});
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          rejectBody(new HttpError(400, 'Request body must be a JSON object.', 'invalid_json'));
          return;
        }
        resolveBody(parsed);
      } catch {
        rejectBody(new HttpError(400, 'Request body must be valid JSON.', 'invalid_json'));
      }
    });
    req.on('error', () => rejectBody(new HttpError(400, 'Could not read request body.', 'bad_request')));
  });
}

function safeEqual(left, right) {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function iso(ms) {
  return ms ? new Date(ms).toISOString() : null;
}

export function publicOrder(order, config) {
  const amountCents = order.amountCents ?? order.basePriceCents ?? config.priceCents;
  const result = {
    id: order.id,
    status: order.status,
    provider: order.provider,
    amountCents,
    amountDisplay: (amountCents / 100).toFixed(2),
    basePriceCents: order.basePriceCents ?? config.priceCents,
    createdAt: iso(order.createdAt),
    expiresAt: iso(order.expiresAt),
    paidAt: iso(order.paidAt),
  };
  if (order.status === 'paid' && order.licenseKey) result.licenseKey = order.licenseKey;
  if (order.provider === 'crypto') {
    result.crypto = {
      chainName: order.chainName,
      chainId: order.chainId,
      tokenSymbol: order.tokenSymbol,
      tokenContract: order.tokenContract,
      payTo: order.payTo,
      amountMicro: order.amountMicro,
      amountDisplay: (amountCents / 100).toFixed(2),
      minConfirmations: config.crypto.minConfirmations,
    };
  }
  if (order.provider === 'stripe' && order.status === 'pending' && order.checkoutUrl) {
    result.checkoutUrl = order.checkoutUrl;
  }
  if (order.txHash) result.txHash = order.txHash;
  return result;
}

export function publicConfig(config) {
  return {
    priceCents: config.priceCents,
    currency: config.currency,
    planName: config.planName,
    freePageLimit: config.freePageLimit,
    stripe: { enabled: config.stripe.enabled, mode: config.stripe.mode },
    crypto: {
      enabled: config.crypto.enabled,
      chainName: config.crypto.chainName,
      chainId: config.crypto.chainId,
      tokenSymbol: config.crypto.tokenSymbol,
      tokenContract: config.crypto.tokenContract,
      payTo: config.crypto.payTo,
      minConfirmations: config.crypto.minConfirmations,
    },
  };
}

function serveStatic(req, res, config, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    throw new HttpError(405, 'Method not allowed.', 'method_not_allowed');
  }
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    throw new HttpError(400, 'Invalid URL.', 'invalid_url');
  }
  if (decoded.includes('\0')) throw new HttpError(400, 'Invalid URL.', 'invalid_url');

  const root = resolve(config.distDir);
  const relative = decoded === '/' ? '/index.html' : decoded;
  let candidate = resolve(root, `.${relative}`);
  if (candidate !== root && !candidate.startsWith(root + sep)) {
    throw new HttpError(403, 'Forbidden.', 'forbidden');
  }
  if (existsSync(candidate) && statSync(candidate).isDirectory()) {
    const directoryIndex = join(candidate, 'index.html');
    if (existsSync(directoryIndex)) {
      candidate = directoryIndex;
    } else if (extname(decoded)) {
      throw new HttpError(404, 'Not found.', 'not_found');
    } else {
      candidate = join(root, 'index.html');
    }
  } else if (!existsSync(candidate)) {
    if (extname(decoded)) throw new HttpError(404, 'Not found.', 'not_found');
    candidate = join(root, 'index.html');
  }
  if (!existsSync(candidate)) {
    throw new HttpError(503, 'The site is not built yet. Run npm run build.', 'not_built');
  }
  const stats = statSync(candidate);
  if (!stats.isFile()) throw new HttpError(404, 'Not found.', 'not_found');
  const extension = extname(candidate).toLowerCase();
  const body = readFileSync(candidate);
  res.statusCode = 200;
  res.setHeader('Content-Type', MIME_TYPES[extension] || 'application/octet-stream');
  res.setHeader('Content-Length', body.length);
  if (candidate.startsWith(join(root, 'assets')) && /-[A-Za-z0-9_-]{6,}\./.test(candidate)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (extension === '.html') {
    res.setHeader('Cache-Control', 'no-cache');
  } else {
    res.setHeader('Cache-Control', 'public, max-age=3600');
  }
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(body);
}

function clientIp(req) {
  const real = req.headers['x-real-ip'];
  if (typeof real === 'string' && real.length > 0) return real;
  return req.socket.remoteAddress || 'unknown';
}

export function createApp({ config, store, fetchImpl = fetch, now = Date.now, logger = console }) {
  const buckets = new Map();

  function hit(key, limit, windowMs = 60_000) {
    const current = now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= current) {
      bucket = { count: 0, resetAt: current + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > limit) {
      throw new HttpError(429, 'Too many requests. Please wait a moment and try again.', 'rate_limited');
    }
    if (buckets.size > 5000) {
      for (const [bucketKey, value] of buckets) {
        if (value.resetAt <= current) buckets.delete(bucketKey);
      }
    }
  }

  async function handleApi(req, res, url) {
    const { pathname } = url;
    const method = req.method || 'GET';
    const ip = clientIp(req);

    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        service: 'redactdock',
        version: VERSION,
        time: new Date(now()).toISOString(),
      });
    }
    if (method === 'GET' && pathname === '/api/config') {
      return sendJson(res, 200, publicConfig(config));
    }
    if (method === 'GET' && pathname === '/api/admin/stats') {
      if (!config.adminToken) throw new HttpError(404, 'Not found.', 'not_found');
      const header = req.headers.authorization || '';
      const token = header.startsWith('Bearer ') ? header.slice(7) : '';
      if (!safeEqual(token, config.adminToken)) {
        throw new HttpError(401, 'Unauthorized.', 'unauthorized');
      }
      return sendJson(res, 200, store.stats());
    }
    if (method === 'POST' && pathname === '/api/orders') {
      hit(`orders:${ip}`, 20);
      const body = await readJson(req);
      const provider = body.provider;
      if (provider !== 'stripe' && provider !== 'crypto') {
        throw new HttpError(400, 'Choose a valid checkout method.', 'invalid_provider');
      }
      const order =
        provider === 'stripe'
          ? await createStripeOrder({ store, config, fetchImpl, now })
          : await createCryptoOrder({ store, config, fetchImpl, now });
      return sendJson(res, 201, { order: publicOrder(order, config) });
    }
    if (method === 'POST' && pathname === '/api/stripe/complete') {
      hit(`stripe-complete:${ip}`, 30);
      const body = await readJson(req);
      const order = await completeStripeOrder({
        sessionId: body.sessionId,
        store,
        config,
        fetchImpl,
        now,
      });
      return sendJson(res, 200, { order: publicOrder(order, config) });
    }
    if (method === 'POST' && pathname === '/api/license/verify') {
      hit(`license:${ip}`, 120);
      const body = await readJson(req);
      if (typeof body.key !== 'string' || body.key.length > 100) {
        throw new HttpError(400, 'Enter a license key.', 'invalid_key');
      }
      return sendJson(res, 200, store.verifyLicense(body.key));
    }
    const orderMatch = pathname.match(/^\/api\/orders\/(ord_[a-f0-9]{24})(\/verify)?$/);
    if (orderMatch) {
      const orderId = orderMatch[1];
      if (!orderMatch[2] && method === 'GET') {
        hit(`order-read:${ip}`, 240);
        let order = store.getOrder(orderId);
        if (!order) throw new HttpError(404, 'Order not found.', 'not_found');
        order = store.expireIfDue(order);
        return sendJson(res, 200, { order: publicOrder(order, config) });
      }
      if (orderMatch[2] && method === 'POST') {
        hit(`order-verify:${ip}`, 180);
        let order = store.getOrder(orderId);
        if (!order) throw new HttpError(404, 'Order not found.', 'not_found');
        if (order.provider === 'crypto') {
          order = await verifyCryptoOrder({ order, store, config, fetchImpl, now });
          return sendJson(res, 200, { order: publicOrder(order, config) });
        }
        return sendJson(res, 200, { order: publicOrder(store.expireIfDue(order), config) });
      }
    }
    if (pathname.startsWith('/api/')) {
      const known = [
        '/api/health',
        '/api/config',
        '/api/admin/stats',
        '/api/orders',
        '/api/stripe/complete',
        '/api/license/verify',
      ].includes(pathname);
      if (known || orderMatch) throw new HttpError(405, 'Method not allowed.', 'method_not_allowed');
      throw new HttpError(404, 'Not found.', 'not_found');
    }
    throw new HttpError(404, 'Not found.', 'not_found');
  }

  const server = createServer(async (req, res) => {
    const started = Date.now();
    setSecurityHeaders(res);
    let pathname = '/';
    let url;
    try {
      url = new URL(req.url || '/', 'http://localhost');
      pathname = url.pathname;
      if (pathname.startsWith('/api/')) {
        await handleApi(req, res, url);
      } else {
        serveStatic(req, res, config, pathname);
      }
    } catch (error) {
      if (error instanceof HttpError || error instanceof PaymentError) {
        sendJson(res, error.status, {
          error: { code: error.code || 'request_error', message: error.message },
        });
      } else {
        logger.error('Unhandled request error:', error && error.name ? error.name : 'Error');
        if (!res.headersSent) {
          sendJson(res, 500, {
            error: { code: 'internal_error', message: 'Something went wrong. Please try again.' },
          });
        } else {
          res.end();
        }
      }
    } finally {
      const elapsed = Date.now() - started;
      logger.log(`${req.method || 'GET'} ${pathname} ${res.statusCode} ${elapsed}ms`);
    }
  });

  return server;
}
