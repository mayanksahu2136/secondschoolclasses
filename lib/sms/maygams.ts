/**
 * Server-side client for Maygam SMS Gateway (https://github.com/mayanksahu2136/maygams-sms-gateway).
 *
 * Verified REST API contract (from backend/server/src/modules/sms-gateway/public-sms.routes.ts):
 * - Send SMS:     POST {base}/api/v1/sms/send          (scope: sms:write)
 * - Check Status: GET  {base}/api/v1/sms/status/:jobId (scope: sms:read)
 * - Auth Header:  Authorization: Bearer <MAYGAM_API_KEY>
 * - Idempotency:  Idempotency-Key: <A-Za-z0-9_.:- max 128>
 * - Phone Format: Strict E.164 (e.g. +919876543210)
 * - Body Fields:  { to, message, purpose: 'OTP' | 'TRANSACTIONAL' | 'ALERT' | 'TEST', ttlSeconds?, idempotencyKey? }
 * - Webhook Sig:  X-SMS-Gateway-Signature: t=<unix_sec>,v1=<hmac_sha256_hex>
 *
 * Security invariants:
 * - Never expose MAYGAM_API_KEY or MAYGAM_API_BASE_URL to browser code.
 * - Never log API keys, bearer headers, or plaintext OTP message bodies.
 * - Never treat QUEUED, CLAIMED, SENDING, or SENT_TO_MODEM as DELIVERED.
 */

import crypto from 'node:crypto';

export type MaygamSmsStatus =
  | 'QUEUED'
  | 'CLAIMED'
  | 'SENDING'
  | 'SENT_TO_MODEM'
  | 'DELIVERED'
  | 'FAILED'
  | 'UNKNOWN'
  | 'EXPIRED'
  | 'CANCELLED';

export type MaygamSmsPurpose = 'OTP' | 'TRANSACTIONAL' | 'ALERT' | 'TEST';

export type MaygamErrorCode =
  | 'CONFIG_MISSING'
  | 'INVALID_BASE_URL'
  | 'INVALID_PHONE'
  | 'INVALID_MESSAGE'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'RATE_LIMITED'
  | 'NOT_FOUND'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'GATEWAY_ERROR'
  | 'MALFORMED_RESPONSE';

export interface MaygamConfigResult {
  configured: boolean;
  baseUrl?: string;
  apiKey?: string;
  timeoutMs: number;
  errorCode?: 'CONFIG_MISSING' | 'INVALID_BASE_URL';
  error?: string;
}

export interface MaygamSendSuccess {
  ok: true;
  provider: 'maygam';
  /** Request was accepted by the gateway; this does NOT guarantee handset delivery. */
  accepted: true;
  /** True only when the gateway reports carrier delivery receipt confirmation. */
  delivered: boolean;
  jobId: string;
  status: MaygamSmsStatus;
  idempotent: boolean;
  segmentCount: number;
  toMasked: string;
  expiresAt: string | null;
  createdAt: string | null;
}

export interface MaygamSendFailure {
  ok: false;
  provider: 'maygam';
  code: MaygamErrorCode;
  httpStatus: number;
  error: string;
  retryable: boolean;
}

export type MaygamSendResult = MaygamSendSuccess | MaygamSendFailure;

export interface MaygamStatusSuccess {
  ok: true;
  provider: 'maygam';
  jobId: string;
  status: MaygamSmsStatus;
  internalStatus: string;
  delivered: boolean;
  toMasked: string;
  segmentCount: number;
  attempts: number;
  deviceId: string | null;
  reason: string | null;
  createdAt: string | null;
  sentToModemAt: string | null;
  deliveredAt: string | null;
  completedAt: string | null;
}

export type MaygamStatusResult = MaygamStatusSuccess | MaygamSendFailure;

const E164_RE = /^\+[1-9]\d{7,14}$/;
const JOB_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const IDEMPOTENCY_KEY_RE = /^[A-Za-z0-9_.:-]{1,128}$/;
const KNOWN_STATUSES = new Set<MaygamSmsStatus>([
  'QUEUED',
  'CLAIMED',
  'SENDING',
  'SENT_TO_MODEM',
  'DELIVERED',
  'FAILED',
  'UNKNOWN',
  'EXPIRED',
  'CANCELLED',
]);

function normalizeBaseUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return { ok: false, error: 'MAYGAM_API_BASE_URL is empty.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'MAYGAM_API_BASE_URL must be a valid URL (e.g. https://your-gateway-host).' };
  }
  const isLoopback =
    parsed.hostname === 'localhost' ||
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === '::1';
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && (isLoopback || process.env.NODE_ENV !== 'production'))) {
    return { ok: false, error: 'MAYGAM_API_BASE_URL must use HTTPS in production.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'MAYGAM_API_BASE_URL must not embed credentials.' };
  }
  // Allow users to configure either https://host OR https://host/api/v1 without doubling the prefix
  const cleanPath = parsed.pathname.replace(/\/+$/, '').replace(/\/api\/v1$/i, '');
  const normalized = `${parsed.origin}${cleanPath}`.replace(/\/+$/, '');
  return { ok: true, url: normalized };
}

function resolveTimeoutMs(): number {
  const raw = Number(process.env.MAYGAM_REQUEST_TIMEOUT_MS || 10_000);
  if (!Number.isFinite(raw)) return 10_000;
  return Math.min(30_000, Math.max(1_000, Math.trunc(raw)));
}

export function getMaygamConfig(): MaygamConfigResult {
  if (typeof window !== 'undefined') {
    throw new Error('Maygams SMS Gateway client must only run on the server.');
  }
  const timeoutMs = resolveTimeoutMs();
  const rawUrl = (process.env.MAYGAM_API_BASE_URL || '').trim();
  const apiKey = (process.env.MAYGAM_API_KEY || '').trim();

  if (!rawUrl || !apiKey) {
    const missing: string[] = [];
    if (!rawUrl) missing.push('MAYGAM_API_BASE_URL');
    if (!apiKey) missing.push('MAYGAM_API_KEY');
    return {
      configured: false,
      timeoutMs,
      errorCode: 'CONFIG_MISSING',
      error: `Maygam SMS Gateway is not configured (missing: ${missing.join(', ')}).`,
    };
  }

  const normalized = normalizeBaseUrl(rawUrl);
  if (!normalized.ok) {
    return {
      configured: false,
      timeoutMs,
      errorCode: 'INVALID_BASE_URL',
      error: normalized.error,
    };
  }

  return {
    configured: true,
    baseUrl: normalized.url,
    apiKey,
    timeoutMs,
  };
}

function parseGatewayErrorMessage(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const errObj = (payload as { error?: unknown }).error;
  if (errObj && typeof errObj === 'object' && typeof (errObj as { message?: unknown }).message === 'string') {
    return (errObj as { message: string }).message;
  }
  if (typeof (payload as { message?: unknown }).message === 'string') {
    return (payload as { message: string }).message;
  }
  return '';
}

function mapHttpError(status: number, payload: unknown): MaygamSendFailure {
  const gatewayMsg = parseGatewayErrorMessage(payload);
  if (status === 401) {
    return {
      ok: false,
      provider: 'maygam',
      code: 'UNAUTHORIZED',
      httpStatus: 502,
      error: 'SMS gateway rejected the API key credentials.',
      retryable: false,
    };
  }
  if (status === 403) {
    return {
      ok: false,
      provider: 'maygam',
      code: 'FORBIDDEN',
      httpStatus: 502,
      error: gatewayMsg
        ? 'SMS gateway API key lacks the required permissions.'
        : 'SMS gateway denied permission for this operation.',
      retryable: false,
    };
  }
  if (status === 404) {
    return {
      ok: false,
      provider: 'maygam',
      code: 'NOT_FOUND',
      httpStatus: 404,
      error: 'SMS job was not found on the gateway.',
      retryable: false,
    };
  }
  if (status === 429) {
    return {
      ok: false,
      provider: 'maygam',
      code: 'RATE_LIMITED',
      httpStatus: 429,
      error: 'SMS gateway rate limit reached. Please wait a moment and retry.',
      retryable: true,
    };
  }
  return {
    ok: false,
    provider: 'maygam',
    code: 'GATEWAY_ERROR',
    httpStatus: status >= 500 ? 503 : 502,
    error:
      status >= 500
        ? 'Maygam SMS Gateway is temporarily unavailable. Please try again shortly.'
        : 'SMS gateway rejected the message request.',
    retryable: status >= 500,
  };
}

function normalizeStatus(raw: unknown): MaygamSmsStatus | null {
  if (typeof raw !== 'string') return null;
  const upper = raw.trim().toUpperCase();
  if (upper === 'PENDING') return 'QUEUED';
  if (upper === 'SUBMITTED') return 'SENT_TO_MODEM';
  return KNOWN_STATUSES.has(upper as MaygamSmsStatus) ? (upper as MaygamSmsStatus) : null;
}

export async function sendMaygamSms(input: {
  to: string;
  message: string;
  purpose?: MaygamSmsPurpose;
  ttlSeconds?: number;
  idempotencyKey?: string;
}): Promise<MaygamSendResult> {
  const cfg = getMaygamConfig();
  if (!cfg.configured || !cfg.baseUrl || !cfg.apiKey) {
    return {
      ok: false,
      provider: 'maygam',
      code: cfg.errorCode || 'CONFIG_MISSING',
      httpStatus: 503,
      error: cfg.error || 'Maygam SMS Gateway is not configured.',
      retryable: false,
    };
  }

  const to = String(input.to || '').trim();
  if (!E164_RE.test(to)) {
    return {
      ok: false,
      provider: 'maygam',
      code: 'INVALID_PHONE',
      httpStatus: 400,
      error: 'Recipient number must be in E.164 format (e.g. +919876543210).',
      retryable: false,
    };
  }

  const message = String(input.message || '').trim();
  if (!message || message.length > 765) {
    return {
      ok: false,
      provider: 'maygam',
      code: 'INVALID_MESSAGE',
      httpStatus: 400,
      error: 'SMS message body must be between 1 and 765 characters.',
      retryable: false,
    };
  }

  const idemKey =
    input.idempotencyKey && IDEMPOTENCY_KEY_RE.test(input.idempotencyKey.trim())
      ? input.idempotencyKey.trim()
      : `ssc-${crypto.randomUUID()}`;

  const body: Record<string, unknown> = {
    to,
    message,
    purpose: input.purpose || 'OTP',
    idempotencyKey: idemKey,
  };
  if (typeof input.ttlSeconds === 'number' && Number.isFinite(input.ttlSeconds)) {
    body.ttlSeconds = Math.min(86_400, Math.max(10, Math.trunc(input.ttlSeconds)));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);

  try {
    const res = await fetch(`${cfg.baseUrl}/api/v1/sms/send`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Idempotency-Key': idemKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: 'no-store',
    });

    const rawText = await res.text();
    let parsed: any = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      return mapHttpError(res.status, parsed);
    }

    const status = normalizeStatus(parsed?.status);
    const jobId = typeof parsed?.job_id === 'string' ? parsed.job_id.trim() : '';
    if (!parsed || parsed.success !== true || !jobId || !status) {
      return {
        ok: false,
        provider: 'maygam',
        code: 'MALFORMED_RESPONSE',
        httpStatus: 502,
        error: 'Received an unexpected response from Maygam SMS Gateway.',
        retryable: false,
      };
    }

    return {
      ok: true,
      provider: 'maygam',
      accepted: true,
      delivered: status === 'DELIVERED',
      jobId,
      status,
      idempotent: Boolean(parsed.idempotent),
      segmentCount: Number(parsed.segment_count) > 0 ? Number(parsed.segment_count) : 1,
      toMasked: typeof parsed.to_masked === 'string' ? parsed.to_masked : '',
      expiresAt: typeof parsed.expires_at === 'string' ? parsed.expires_at : null,
      createdAt: typeof parsed.created_at === 'string' ? parsed.created_at : null,
    };
  } catch (err: any) {
    if (err?.name === 'AbortError' || err?.name === 'TimeoutError') {
      return {
        ok: false,
        provider: 'maygam',
        code: 'TIMEOUT',
        httpStatus: 504,
        error: 'Maygam SMS Gateway timed out. Please try again shortly.',
        retryable: true,
      };
    }
    return {
      ok: false,
      provider: 'maygam',
      code: 'NETWORK_ERROR',
      httpStatus: 503,
      error: 'Unable to reach Maygam SMS Gateway. Please try again later.',
      retryable: true,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function getMaygamSmsStatus(jobIdInput: string): Promise<MaygamStatusResult> {
  const cfg = getMaygamConfig();
  if (!cfg.configured || !cfg.baseUrl || !cfg.apiKey) {
    return {
      ok: false,
      provider: 'maygam',
      code: cfg.errorCode || 'CONFIG_MISSING',
      httpStatus: 503,
      error: cfg.error || 'Maygam SMS Gateway is not configured.',
      retryable: false,
    };
  }

  const jobId = String(jobIdInput || '').trim();
  if (!JOB_ID_RE.test(jobId)) {
    return {
      ok: false,
      provider: 'maygam',
      code: 'NOT_FOUND',
      httpStatus: 400,
      error: 'Invalid Maygam job ID format.',
      retryable: false,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);

  try {
    const res = await fetch(`${cfg.baseUrl}/api/v1/sms/status/${encodeURIComponent(jobId)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
      cache: 'no-store',
    });

    const rawText = await res.text();
    let parsed: any = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      return mapHttpError(res.status, parsed);
    }

    const status = normalizeStatus(parsed?.status);
    const returnedId = typeof parsed?.job_id === 'string' ? parsed.job_id.trim() : '';
    if (!parsed || parsed.success !== true || !returnedId || !status) {
      return {
        ok: false,
        provider: 'maygam',
        code: 'MALFORMED_RESPONSE',
        httpStatus: 502,
        error: 'Received an unexpected status response from Maygam SMS Gateway.',
        retryable: false,
      };
    }

    return {
      ok: true,
      provider: 'maygam',
      jobId: returnedId,
      status,
      internalStatus: typeof parsed.internal_status === 'string' ? parsed.internal_status : status,
      delivered: status === 'DELIVERED',
      toMasked: typeof parsed.to_masked === 'string' ? parsed.to_masked : '',
      segmentCount: Number(parsed.segment_count) > 0 ? Number(parsed.segment_count) : 1,
      attempts: Number(parsed.attempts) || 0,
      deviceId: typeof parsed.device_id === 'string' ? parsed.device_id : null,
      reason: typeof parsed.reason === 'string' ? parsed.reason : null,
      createdAt: typeof parsed.created_at === 'string' ? parsed.created_at : null,
      sentToModemAt: typeof parsed.sent_to_modem_at === 'string' ? parsed.sent_to_modem_at : null,
      deliveredAt: typeof parsed.delivered_at === 'string' ? parsed.delivered_at : null,
      completedAt: typeof parsed.completed_at === 'string' ? parsed.completed_at : null,
    };
  } catch (err: any) {
    if (err?.name === 'AbortError' || err?.name === 'TimeoutError') {
      return {
        ok: false,
        provider: 'maygam',
        code: 'TIMEOUT',
        httpStatus: 504,
        error: 'Maygam SMS Gateway status check timed out.',
        retryable: true,
      };
    }
    return {
      ok: false,
      provider: 'maygam',
      code: 'NETWORK_ERROR',
      httpStatus: 503,
      error: 'Unable to reach Maygam SMS Gateway.',
      retryable: true,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Verifies Maygam SMS Gateway webhook HMAC signature:
 *   X-SMS-Gateway-Signature: t=<unix_sec>,v1=<hmac_sha256_hex>
 * Signed message: `${timestamp}.${rawBody}`
 * Rejects timestamps older/newer than maxAgeSeconds (default 300s).
 */
export function verifyMaygamWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string,
  nowUnixSec = Math.floor(Date.now() / 1000),
  maxAgeSeconds = 300
): boolean {
  if (!secret || !signatureHeader || !rawBody) return false;
  let timestamp = '';
  let sigHex = '';
  for (const part of signatureHeader.split(',')) {
    const [k, v] = part.split('=').map((s) => s.trim());
    if (k === 't') timestamp = v || '';
    if (k === 'v1') sigHex = v || '';
  }
  if (!/^\d+$/.test(timestamp) || !/^[a-f0-9]{64}$/i.test(sigHex)) return false;

  const tsNum = Number(timestamp);
  if (Math.abs(nowUnixSec - tsNum) > maxAgeSeconds) return false;

  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  const a = Buffer.from(expectedHex, 'hex');
  const b = Buffer.from(sigHex, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
