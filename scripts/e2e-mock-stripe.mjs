import { createServer } from 'node:http';

const PORT = Number.parseInt(process.env.E2E_STRIPE_PORT || '3298', 10);
const sessions = new Map();
let counter = 0;

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  if (req.method === 'GET' && url.pathname === '/health') {
    return sendJson(res, 200, { ok: true, service: 'e2e-mock-stripe' });
  }
  if (req.method === 'POST' && url.pathname === '/v1/checkout/sessions') {
    const params = new URLSearchParams(await readBody(req));
    counter += 1;
    const id = `cs_test_${counter}`;
    const session = {
      id,
      url: `http://127.0.0.1:${PORT}/pay/${id}`,
      expires_at: Number(params.get('expires_at')) || Math.floor(Date.now() / 1000) + 1800,
      status: 'complete',
      payment_status: 'paid',
      amount_total: Number(params.get('line_items[0][price_data][unit_amount]')),
      currency: params.get('line_items[0][price_data][currency]') || 'usd',
      metadata: { order_id: params.get('metadata[order_id]') || '' },
      success_url: params.get('success_url') || '',
      unit_amount: Number(params.get('line_items[0][price_data][unit_amount]')),
    };
    sessions.set(id, session);
    return sendJson(res, 200, { id: session.id, url: session.url, expires_at: session.expires_at });
  }
  if (req.method === 'GET' && url.pathname.startsWith('/v1/checkout/sessions/')) {
    const id = decodeURIComponent(url.pathname.split('/').pop() || '');
    const session = sessions.get(id);
    if (!session) return sendJson(res, 404, { error: { message: 'No such session' } });
    return sendJson(res, 200, {
      id: session.id,
      status: session.status,
      payment_status: session.payment_status,
      amount_total: session.amount_total,
      currency: session.currency,
      metadata: session.metadata,
    });
  }
  const payMatch = url.pathname.match(/^\/pay\/(cs_test_\d+)$/);
  if (req.method === 'GET' && payMatch) {
    const session = sessions.get(payMatch[1]);
    if (!session) return sendJson(res, 404, { error: { message: 'No such session' } });
    const target = session.success_url.replace('{CHECKOUT_SESSION_ID}', encodeURIComponent(session.id));
    res.writeHead(302, { location: target });
    res.end();
    return;
  }
  sendJson(res, 404, { error: { message: 'Not found' } });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Mock Stripe listening on http://127.0.0.1:${PORT}`);
});
