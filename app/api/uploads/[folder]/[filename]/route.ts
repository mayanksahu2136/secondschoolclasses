import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest } from 'next/server';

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
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return new Response('Unsupported file', { status: 404 });
  }

  const filePath = path.join(process.cwd(), 'storage', 'uploads', folder, filename);
  try {
    const data = await fs.readFile(filePath);
    return new Response(data, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(data.length),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
