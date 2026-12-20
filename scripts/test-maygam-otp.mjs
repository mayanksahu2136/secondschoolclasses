/**
 * Safe manual single-SMS verification script for Maygam SMS Gateway.
 * - Never contains hardcoded phone numbers or credentials.
 * - Never logs MAYGAM_API_KEY or the generated OTP value.
 *
 * Usage:
 *   node scripts/test-maygam-otp.mjs --to +919876543210
 *   node scripts/test-maygam-otp.mjs --check-status job_xxxxx
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const raw of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!(k in process.env)) process.env[k] = v;
  }
}

loadEnv(path.join(process.cwd(), '.env.local'));
loadEnv(path.join(process.cwd(), '.env'));

const rawBase = (process.env.MAYGAM_API_BASE_URL || '').trim();
const apiKey = (process.env.MAYGAM_API_KEY || '').trim();
if (!rawBase || !apiKey) {
  console.error('Missing MAYGAM_API_BASE_URL or MAYGAM_API_KEY in .env');
  process.exit(1);
}

let parsed;
try {
  parsed = new URL(rawBase);
} catch {
  console.error('MAYGAM_API_BASE_URL is not a valid URL.');
  process.exit(1);
}
const baseUrl = `${parsed.origin}${parsed.pathname.replace(/\/+$/, '').replace(/\/api\/v1$/i, '')}`;

const args = process.argv.slice(2);
const checkIdx = args.indexOf('--check-status');
const toIdx = args.indexOf('--to');

async function main() {
  if (checkIdx !== -1 && args[checkIdx + 1]) {
    const jobId = args[checkIdx + 1].trim();
    const res = await fetch(`${baseUrl}/api/v1/sms/status/${encodeURIComponent(jobId)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
    });
    const json = await res.json().catch(() => null);
    console.log('HTTP:', res.status);
    if (!res.ok) {
      console.error('Error code:', json?.error?.code || 'UNKNOWN', json?.error?.message || '');
      process.exit(1);
    }
    console.log({
      job_id: json.job_id,
      status: json.status,
      delivered: json.status === 'DELIVERED',
      to_masked: json.to_masked,
      attempts: json.attempts,
      reason: json.reason,
      sent_to_modem_at: json.sent_to_modem_at,
      delivered_at: json.delivered_at,
    });
    return;
  }

  const to = toIdx !== -1 ? (args[toIdx + 1] || '').trim() : '';
  if (!/^\+91[6-9]\d{9}$/.test(to)) {
    console.error('Usage: node scripts/test-maygam-otp.mjs --to +91<10-digit-mobile>');
    console.error('   or: node scripts/test-maygam-otp.mjs --check-status <job_id>');
    process.exit(1);
  }

  const otpLen = Math.min(8, Math.max(4, Number(process.env.OTP_LENGTH) || 6));
  const expirySec = Math.min(1800, Math.max(60, Number(process.env.OTP_EXPIRY_SECONDS) || 300));
  const otp = String(crypto.randomInt(10 ** (otpLen - 1), 10 ** otpLen));
  const mins = Math.max(1, Math.round(expirySec / 60));
  const message = `Your Second School Classes verification code is ${otp}. It is valid for ${mins} ${mins === 1 ? 'minute' : 'minutes'}. Do not share this code with anyone.`;
  const idemKey = `ssc-manual-test-${crypto.randomUUID()}`;

  const res = await fetch(`${baseUrl}/api/v1/sms/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Idempotency-Key': idemKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      to,
      message,
      purpose: 'OTP',
      ttlSeconds: expirySec,
      idempotencyKey: idemKey,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  const json = await res.json().catch(() => null);
  console.log('HTTP:', res.status);
  if (!res.ok) {
    console.error('Error code:', json?.error?.code || 'UNKNOWN', json?.error?.message || '');
    process.exit(1);
  }

  console.log({
    accepted: true,
    delivered: json.status === 'DELIVERED',
    job_id: json.job_id,
    status: json.status,
    segment_count: json.segment_count,
    to_masked: json.to_masked,
    note: 'OTP code intentionally NOT printed. Check handset and run --check-status <job_id> to verify carrier delivery.',
  });
}

main().catch((err) => {
  console.error('Request failed:', err?.name || 'ERROR', err?.message || '');
  process.exit(1);
});
