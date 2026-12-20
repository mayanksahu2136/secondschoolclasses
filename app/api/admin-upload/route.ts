import crypto from 'node:crypto';
import { NextRequest } from 'next/server';
import { verifyAdminSession, writeAuditLog } from '@/lib/queries';
import { getAdminTokenFromReq, handleApiError, jsonResponse, optionsResponse } from '@/lib/http';
import { saveUploadedObject } from '@/lib/storage';
import { hasPermission } from '@/lib/rbac';

const ALLOWED_FOLDERS = new Set([
  'courses',
  'faculty',
  'papers',
  'materials',
  'ebooks',
  'achievements',
  'testimonials',
  'slider',
  'assignments',
  'site',
  'general',
]);

const FOLDER_PERMISSION: Record<string, string> = {
  papers: 'papers',
  materials: 'materials',
  ebooks: 'ebooks',
  assignments: 'assignments',
  slider: 'cms',
  courses: 'cms',
  faculty: 'cms',
  achievements: 'cms',
  testimonials: 'cms',
  site: 'cms',
  general: 'materials',
};

const ALLOWED_TYPES: Record<string, { ext: string; maxBytes: number }> = {
  'application/pdf': { ext: '.pdf', maxBytes: 20 * 1024 * 1024 },
  'image/png': { ext: '.png', maxBytes: 5 * 1024 * 1024 },
  'image/jpeg': { ext: '.jpg', maxBytes: 5 * 1024 * 1024 },
  'image/webp': { ext: '.webp', maxBytes: 5 * 1024 * 1024 },
};

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(req: NextRequest) {
  try {
    const token = getAdminTokenFromReq(req);
    if (!token) return jsonResponse({ error: 'Unauthorized' }, 401);

    const session = await verifyAdminSession(token);
    if (!session) return jsonResponse({ error: 'Session expired' }, 401);

    const formData = await req.formData();
    const file = formData.get('file');
    const rawFolder = String(formData.get('folder') || 'general').toLowerCase();
    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'general';
    const requiredPerm = FOLDER_PERMISSION[folder] || 'cms';
    if (session.role !== 'superadmin' && !hasPermission(session, requiredPerm) && !hasPermission(session, 'cms')) {
      return jsonResponse({ error: 'Permission denied for uploading to this folder.' }, 403);
    }

    if (!(file instanceof File)) {
      return jsonResponse({ error: 'No file provided' }, 400);
    }

    const spec = ALLOWED_TYPES[file.type];
    if (!spec) {
      return jsonResponse(
        { error: 'Unsupported file type. Allowed: PDF, PNG, JPG, WebP.' },
        400
      );
    }

    if (file.size <= 0 || file.size > spec.maxBytes) {
      const mb = Math.round(spec.maxBytes / (1024 * 1024));
      return jsonResponse({ error: `File size must be under ${mb} MB.` }, 400);
    }

    const buf = Buffer.from(await file.arrayBuffer());

    // Basic magic-byte signature verification
    if (spec.ext === '.pdf' && !buf.subarray(0, 4).equals(Buffer.from('%PDF'))) {
      return jsonResponse({ error: 'Invalid PDF file content.' }, 400);
    }
    if (spec.ext === '.png' && !buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) {
      return jsonResponse({ error: 'Invalid PNG image content.' }, 400);
    }
    if (spec.ext === '.jpg' && !(buf[0] === 0xff && buf[1] === 0xd8)) {
      return jsonResponse({ error: 'Invalid JPEG image content.' }, 400);
    }
    if (
      spec.ext === '.webp' &&
      (buf.length < 12 ||
        !buf.subarray(0, 4).equals(Buffer.from('RIFF')) ||
        !buf.subarray(8, 12).equals(Buffer.from('WEBP')))
    ) {
      return jsonResponse({ error: 'Invalid WebP image content.' }, 400);
    }

    const baseName = (file.name || 'file')
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .slice(0, 40) || 'upload';

    const filename = `${baseName}-${crypto.randomUUID().slice(0, 8)}${spec.ext}`;
    const objectKey = `${folder}/${filename}`;
    const backend = await saveUploadedObject(objectKey, buf, file.type);

    const url = `/api/uploads/${folder}/${filename}`;

    await writeAuditLog({
      admin_id: session.admin_id,
      admin_email: session.email,
      action: 'upload',
      table_name: 'uploads',
      record_id: filename,
      details: { folder, mime: file.type, size: file.size, url, storage: backend },
    }).catch(() => {});

    return jsonResponse({ url, filename, size: file.size, storage: backend });
  } catch (err) {
    return handleApiError('admin-upload', err, 'File upload failed');
  }
}
