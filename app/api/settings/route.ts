import { getWebsiteSettings } from '@/lib/queries';
import { handleApiError, jsonResponse, optionsResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET() {
  try {
    const settings = await getWebsiteSettings();
    return jsonResponse({ settings });
  } catch (err) {
    return handleApiError('settings', err, 'Failed to load settings');
  }
}
