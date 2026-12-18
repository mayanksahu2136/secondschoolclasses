'use client';

import { getAdminToken } from '@/lib/admin-auth';

async function postAdminCrud(payload: Record<string, unknown>) {
  const token = getAdminToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch('/api/admin-crud', {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || 'Operation failed');
  return json;
}

/**
 * Thin client for the admin-crud API route. All writes are performed by
 * the server with a validated admin session; the browser never touches the
 * database directly for admin operations.
 */
export async function adminCrud<T = any>(payload: {
  operation: 'select' | 'insert' | 'update' | 'delete';
  table: string;
  id?: string;
  data?: any;
  filters?: Record<string, any>;
}): Promise<T[]> {
  const json = await postAdminCrud(payload);
  return (json.rows || []) as T[];
}

export async function adminFetchStats(): Promise<{
  enquiries: number;
  new_enquiries: number;
  courses: number;
  faculty: number;
  question_papers: number;
  study_materials: number;
  ebooks: number;
  test_series: number;
  tests: number;
  resources: number;
  students: number;
  active_students: number;
  attempts: number;
}> {
  const json = await postAdminCrud({ operation: 'stats' });
  return json.stats;
}

export async function adminUpsertSettings(settings: Record<string, string>) {
  const json = await postAdminCrud({
    operation: 'upsert-settings',
    data: settings,
  });
  return json.rows || [];
}

export async function adminUploadFile(file: File, folder = 'general'): Promise<{ url: string; filename: string; size: number }> {
  const token = getAdminToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);

  const res = await fetch('/api/admin-upload', {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: form,
  });
  if (res.status === 413) {
    throw new Error('File exceeds the 4.5 MB serverless upload limit. Upload a file under 4.5 MB or paste an external file URL.');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || 'Upload failed');
  return json;
}
