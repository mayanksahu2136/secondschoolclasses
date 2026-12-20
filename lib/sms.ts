/**
 * Second School Classes (SSC) OTP SMS Gateway facade.
 * Uses ONLY the independent Maygam SMS Gateway (no MSG91 / Fast2SMS / Twilio).
 */

import {
  getMaygamConfig,
  sendMaygamSms,
  type MaygamErrorCode,
  type MaygamSmsStatus,
} from '@/lib/sms/maygams';

export interface OtpPolicyConfig {
  length: number;
  expirySeconds: number;
  resendCooldownSeconds: number;
  maxAttempts: number;
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

export function getOtpConfig(): OtpPolicyConfig {
  return {
    length: parseBoundedInt(process.env.OTP_LENGTH, 6, 4, 8),
    expirySeconds: parseBoundedInt(process.env.OTP_EXPIRY_SECONDS, 300, 60, 1800),
    resendCooldownSeconds: parseBoundedInt(process.env.OTP_RESEND_COOLDOWN_SECONDS, 60, 15, 600),
    maxAttempts: parseBoundedInt(process.env.OTP_MAX_ATTEMPTS, 5, 1, 10),
  };
}

export function normalizeIndianMobile(input: string): string | null {
  const digits = String(input || '').replace(/\D/g, '');
  let ten = digits;
  if (digits.length === 12 && digits.startsWith('91')) ten = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) ten = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(ten)) return null;
  return ten;
}

export function toE164IndianMobile(tenDigit: string): string | null {
  const normalized = normalizeIndianMobile(tenDigit);
  return normalized ? `+91${normalized}` : null;
}

export function maskMobile(tenDigit: string): string {
  if (tenDigit.length !== 10) return '**********';
  return `${tenDigit.slice(0, 2)}******${tenDigit.slice(8)}`;
}

export function buildOtpMessage(otpCode: string, expirySeconds: number): string {
  const minutes = Math.max(1, Math.round(expirySeconds / 60));
  const unit = minutes === 1 ? 'minute' : 'minutes';
  return `Your Second School Classes verification code is ${otpCode}. It is valid for ${minutes} ${unit}. Do not share this code with anyone.`;
}

export function getSmsProviderStatus(): {
  configured: boolean;
  provider: 'maygam';
  error?: string;
} {
  const cfg = getMaygamConfig();
  return {
    configured: cfg.configured,
    provider: 'maygam',
    ...(cfg.error ? { error: cfg.error } : {}),
  };
}

export type SendOtpResult =
  | {
      sent: true;
      provider: 'maygam';
      jobId: string;
      status: MaygamSmsStatus;
      delivered: boolean;
      idempotent: boolean;
      segmentCount: number;
    }
  | {
      sent: false;
      provider: 'maygam';
      code: MaygamErrorCode;
      httpStatus: number;
      error: string;
    };

export async function sendOtpSms(
  tenDigitMobile: string,
  otpCode: string,
  _portal: 'student' | 'parent',
  options?: { expirySeconds?: number; idempotencyKey?: string }
): Promise<SendOtpResult> {
  const e164 = toE164IndianMobile(tenDigitMobile);
  if (!e164) {
    return {
      sent: false,
      provider: 'maygam',
      code: 'INVALID_PHONE',
      httpStatus: 400,
      error: 'Enter a valid 10-digit Indian mobile number.',
    };
  }

  const cfg = getOtpConfig();
  const ttlSeconds = options?.expirySeconds ?? cfg.expirySeconds;
  const message = buildOtpMessage(otpCode, ttlSeconds);

  const result = await sendMaygamSms({
    to: e164,
    message,
    purpose: 'OTP',
    ttlSeconds,
    idempotencyKey: options?.idempotencyKey,
  });

  if (!result.ok) {
    return {
      sent: false,
      provider: 'maygam',
      code: result.code,
      httpStatus: result.httpStatus,
      error: result.error,
    };
  }

  return {
    sent: true,
    provider: 'maygam',
    jobId: result.jobId,
    status: result.status,
    delivered: result.delivered,
    idempotent: result.idempotent,
    segmentCount: result.segmentCount,
  };
}
