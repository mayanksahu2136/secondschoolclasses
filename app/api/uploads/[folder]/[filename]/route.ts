import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { readUploadedObject } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

const SAFE_SEGMENT = /^[a-z0-9_-]+(\.[a-z0-9]+)?$/i;

export async function GET(
  _req: NextRequest,
  { params }: { params: { folder: string; filename: string } }
) {
  const folder = params?.folder || '';
  const filename = params?.filename || '';

  if (!SAFE_SEGMENT.test(folder) || !SAFE_SEGMENT.test(filename)) {
    return new Response('Not found', { status: 404 });
  }

  const ext = path.extname(filename).toLowerCase();
  const fallbackContentType = MIME_BY_EXT[ext];
  if (!fallbackContentType) {
    return new Response('Unsupported file', { status: 404 });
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
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
