export interface StripeConfig {
  enabled: boolean;
  mode: 'live' | 'test' | 'off';
}

export interface CryptoConfig {
  enabled: boolean;
  chainName: string;
  chainId: number;
  tokenSymbol: string;
  tokenContract: string;
  payTo: string;
  minConfirmations: number;
}

export interface AppConfig {
  priceCents: number;
  currency: string;
  planName: string;
  freePageLimit: number;
  stripe: StripeConfig;
  crypto: CryptoConfig;
}

export interface CryptoOrderDetails {
  chainName: string;
  chainId: number;
  tokenSymbol: string;
  tokenContract: string;
  payTo: string;
  amountMicro: string;
  amountDisplay: string;
  minConfirmations: number;
}

export interface Order {
  id: string;
  status: 'pending' | 'paid' | 'expired' | 'failed';
  provider: 'stripe' | 'crypto';
  amountCents: number;
  amountDisplay: string;
  basePriceCents: number;
  createdAt: string;
  expiresAt: string;
  paidAt: string | null;
  licenseKey?: string;
  crypto?: CryptoOrderDetails;
  checkoutUrl?: string;
  txHash?: string;
}

export interface LicenseResult {
  valid: boolean;
  plan?: string;
  issuedAt?: number;
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        accept: 'application/json',
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...(init.headers || {}),
      },
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0, 'network_error');
  }
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const body = payload as { error?: { message?: string; code?: string } } | null;
    throw new ApiError(
      body?.error?.message || 'Something went wrong. Please try again.',
      response.status,
      body?.error?.code || 'request_failed',
    );
  }
  return payload as T;
}

export const api = {
  getConfig: () => request<AppConfig>('/api/config'),
  createOrder: (provider: 'stripe' | 'crypto') =>
    request<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify({ provider }),
    }).then((payload) => payload.order),
  getOrder: (id: string) =>
    request<{ order: Order }>(`/api/orders/${encodeURIComponent(id)}`).then((payload) => payload.order),
  verifyOrder: (id: string) =>
    request<{ order: Order }>(`/api/orders/${encodeURIComponent(id)}/verify`, {
      method: 'POST',
      body: '{}',
    }).then((payload) => payload.order),
  completeStripe: (sessionId: string) =>
    request<{ order: Order }>('/api/stripe/complete', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }).then((payload) => payload.order),
  verifyLicense: (key: string) =>
    request<LicenseResult>('/api/license/verify', {
      method: 'POST',
      body: JSON.stringify({ key }),
    }),
};
