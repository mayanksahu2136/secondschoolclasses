import { checkDatabaseHealth } from '@/lib/queries';
import { jsonResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const ok = await checkDatabaseHealth();
    return jsonResponse({ ok, database: 'postgresql' }, ok ? 200 : 503);
  } catch (err) {
    console.error('health check error:', err);
    return jsonResponse({ ok: false, error: 'Database connection failed' }, 503);
  }
}
