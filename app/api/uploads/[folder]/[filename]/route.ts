import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { readUploadedObject } from '@/lib/storage';
import { getAdminTokenFromReq, getStudentTokenFromReq } from '@/lib/http';
import { verifyAdminSession, verifyStudentSession } from '@/lib/queries';

export const dynamic = 'force-dynamic';

const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

const PRIVATE_FOLDERS = new Set(['assignments']);
const SAFE_SEGMENT = /^[a-z0-9_-]+(\.[a-z0-9]+)?$/i;

export async function GET(
  req: NextRequest,
  { params }: { params: { folder: string; filename: string } }
) {
  const folder = (params?.folder || '').toLowerCase();
  const filename = params?.filename || '';

  if (!SAFE_SEGMENT.test(folder) || !SAFE_SEGMENT.test(filename)) {
    return new Response('Not found', { status: 404 });
  }

  const ext = path.extname(filename).toLowerCase();
  const fallbackContentType = MIME_BY_EXT[ext];
  if (!fallbackContentType) {
    return new Response('Unsupported file', { status: 404 });
  }

  const isPrivate = PRIVATE_FOLDERS.has(folder);
  if (isPrivate) {
    const adminToken = getAdminTokenFromReq(req);
    const studentToken = getStudentTokenFromReq(req);
    const [adminSession, studentSession] = await Promise.all([
      adminToken ? verifyAdminSession(adminToken).catch(() => null) : Promise.resolve(null),
      studentToken ? verifyStudentSession(studentToken).catch(() => null) : Promise.resolve(null),
    ]);
    if (!adminSession && !studentSession) {
      return new Response('Unauthorized', { status: 401 });
    }
  }

  const result = await readUploadedObject(`${folder}/${filename}`);
  if (!result) {
    return new Response('Not found', { status: 404 });
  }

  if (result.mode === 'redirect') {
    return NextResponse.redirect(result.url, {
      status: 307,
      headers: {
        'Cache-Control': 'private, no-store',
      },
    });
  }

  const contentType = result.contentType || fallbackContentType;
  return new Response(new Uint8Array(result.data), {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(result.data.length),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': isPrivate ? 'private, no-store' : 'public, max-age=31536000, immutable',
    },
  });
}
