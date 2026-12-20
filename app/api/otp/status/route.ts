import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { verifyAdminSession } from '@/lib/queries';
import { updateOtpGatewayStatus } from '@/lib/queries-v3';
import { getMaygamSmsStatus } from '@/lib/sms/maygams';
import { getAdminTokenFromReq, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';

const JOB_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

export async function OPTIONS() {
  return optionsResponse();
}

/**
 * Superadmin-only delivery status lookup backed by Maygam SMS Gateway:
 *   GET /api/otp/status?jobId=<gateway_job_id>
 * Never exposes plaintext OTPs or otp_hash.
 */
export async function GET(req: NextRequest) {
  try {
    const token = getAdminTokenFromReq(req);
    if (!token) return jsonResponse({ error: 'Unauthorized' }, 401);
    const session = await verifyAdminSession(token);
    if (!session) return jsonResponse({ error: 'Session expired' }, 401);
    if (session.role !== 'superadmin') return jsonResponse({ error: 'Forbidden' }, 403);

    const jobId = (req.nextUrl.searchParams.get('jobId') || '').trim();
    if (!JOB_ID_RE.test(jobId)) {
      return jsonResponse({ error: 'Valid jobId query parameter is required.' }, 400);
    }

    const dbRes = await query(
      `SELECT id, portal, sms_provider, gateway_job_id, gateway_status, gateway_reason,
              gateway_updated_at, segment_count, attempts, max_attempts, expires_at, used_at, created_at
       FROM otp_verifications
       WHERE gateway_job_id = $1
       LIMIT 1`,
      [jobId]
    );

    const live = await getMaygamSmsStatus(jobId);
    if (!live.ok) {
      if (dbRes.rows[0]) {
        return jsonResponse({
          ok: true,
          source: 'database',
          gatewayError: live.error,
          record: dbRes.rows[0],
        });
      }
      return jsonResponse({ error: live.error, code: live.code }, live.httpStatus);
    }

    const updated = await updateOtpGatewayStatus(live.jobId, live.status, live.reason).catch(() => null);
    return jsonResponse({
      ok: true,
      source: 'maygam',
      delivery: live,
      record: updated || dbRes.rows[0] || null,
    });
  } catch (err) {
    return handleApiError('otp/status', err, 'Could not fetch SMS delivery status.');
  }
}
