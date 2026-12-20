import { NextRequest } from 'next/server';
import { updateOtpGatewayStatus } from '@/lib/queries-v3';
import { verifyMaygamWebhookSignature, type MaygamSmsStatus } from '@/lib/sms/maygams';
import { handleApiError, jsonResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';

const VALID_STATUSES = new Set<MaygamSmsStatus>([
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

/**
 * Maygam SMS Gateway delivery-status webhook receiver.
 * Verified headers (from Maygam backend sms-gateway.service.ts):
 *   X-SMS-Gateway-Event: sms.sent_to_modem | sms.delivered | sms.failed | sms.unknown | sms.expired
 *   X-SMS-Gateway-Signature: t=<unix_sec>,v1=<hmac_sha256_hex>
 */
export async function POST(req: NextRequest) {
  try {
    const secret = (process.env.MAYGAM_WEBHOOK_SECRET || '').trim();
    if (!secret) {
      return jsonResponse({ error: 'Webhook secret is not configured.' }, 503);
    }

    const rawBody = await req.text();
    const signature = req.headers.get('x-sms-gateway-signature');
    if (!verifyMaygamWebhookSignature(rawBody, signature, secret)) {
      return jsonResponse({ error: 'Invalid webhook signature.' }, 401);
    }

    let payload: any = null;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: 'Invalid JSON payload.' }, 400);
    }

    const jobId = typeof payload?.jobId === 'string' ? payload.jobId.trim() : '';
    const rawStatus = typeof payload?.status === 'string' ? payload.status.trim().toUpperCase() : '';
    const status = (
      rawStatus === 'PENDING'
        ? 'QUEUED'
        : rawStatus === 'SUBMITTED'
          ? 'SENT_TO_MODEM'
          : rawStatus
    ) as MaygamSmsStatus;

    if (!jobId || !VALID_STATUSES.has(status)) {
      return jsonResponse({ error: 'Missing or invalid jobId/status.' }, 400);
    }

    const reason = typeof payload?.reason === 'string' ? payload.reason : null;
    const updated = await updateOtpGatewayStatus(jobId, status, reason);
    return jsonResponse({
      ok: true,
      updated: Boolean(updated),
      jobId,
      status,
    });
  } catch (err) {
    return handleApiError('otp/maygam-webhook', err, 'Webhook processing failed.');
  }
}
