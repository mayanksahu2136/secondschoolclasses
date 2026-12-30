import fs from 'node:fs/promises';
import path from 'node:path';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { isWorkersRuntime } from '@/lib/db';
import { ApiError } from '@/lib/queries';

const SAFE_STREAM_LIMIT = 4 * 1024 * 1024; // redirect larger files via short-lived presigned URL to keep Worker memory low

function getS3Config() {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3?.trim() || '';
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim() || '';
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim() || '';
  const region = process.env.AWS_REGION?.trim() || 'ap-southeast-1';
  const bucket = process.env.STORAGE_BUCKET?.trim() || 'uploads';

  return { endpoint, accessKeyId, secretAccessKey, region, bucket };
}

export function isObjectStorageConfigured(): boolean {
  const cfg = getS3Config();
  return Boolean(cfg.endpoint && cfg.accessKeyId && cfg.secretAccessKey && cfg.bucket);
}

let cachedS3Client: { key: string; client: S3Client } | null = null;

function getS3Client(): { client: S3Client; bucket: string } | null {
  const cfg = getS3Config();
  if (!cfg.endpoint || !cfg.accessKeyId || !cfg.secretAccessKey) {
    return null;
  }

  const cacheKey = `${cfg.endpoint}|${cfg.region}|${cfg.accessKeyId}|${cfg.bucket}`;
  if (!cachedS3Client || cachedS3Client.key !== cacheKey) {
    cachedS3Client = {
      key: cacheKey,
      client: new S3Client({
        region: cfg.region,
        endpoint: cfg.endpoint,
        forcePathStyle: true,
        credentials: {
          accessKeyId: cfg.accessKeyId,
          secretAccessKey: cfg.secretAccessKey,
        },
      }),
    };
  }
  return { client: cachedS3Client.client, bucket: cfg.bucket };
}

export async function saveUploadedObject(
  objectKey: string,
  body: Buffer,
  contentType: string
): Promise<'neon-s3' | 'local'> {
  const s3 = getS3Client();
  if (s3) {
    await s3.client.send(
      new PutObjectCommand({
        Bucket: s3.bucket,
        Key: objectKey,
        Body: body,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );
    return 'neon-s3';
  }

  if (isWorkersRuntime()) {
    throw new ApiError(
      500,
      'Persistent object storage is not configured. Set AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and STORAGE_BUCKET.'
    );
  }

  const parts = objectKey.split('/');
  const filePath = path.join(process.cwd(), 'storage', 'uploads', ...parts);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, body);
  return 'local';
}

export async function readUploadedObject(
  objectKey: string
): Promise<
  | { mode: 'bytes'; data: Buffer; contentType?: string }
  | { mode: 'redirect'; url: string }
  | null
> {
  const s3 = getS3Client();
  if (s3) {
    try {
      const head = await s3.client.send(
        new HeadObjectCommand({
          Bucket: s3.bucket,
          Key: objectKey,
        })
      );
      const size = Number(head.ContentLength || 0);
      if (size > SAFE_STREAM_LIMIT) {
        const signedUrl = await getSignedUrl(
          s3.client,
          new GetObjectCommand({ Bucket: s3.bucket, Key: objectKey }),
          { expiresIn: 600 }
        );
        return { mode: 'redirect', url: signedUrl };
      }

      const obj = await s3.client.send(
        new GetObjectCommand({
          Bucket: s3.bucket,
          Key: objectKey,
        })
      );
      const bytes = await obj.Body?.transformToByteArray();
      if (bytes) {
        return {
          mode: 'bytes',
          data: Buffer.from(bytes),
          contentType: obj.ContentType,
        };
      }
    } catch {
      // Fall through to local fallback only in non-Workers environments
    }
  }

  if (!isWorkersRuntime()) {
    const parts = objectKey.split('/');
    const filePath = path.join(process.cwd(), 'storage', 'uploads', ...parts);
    try {
      const data = await fs.readFile(filePath);
      return { mode: 'bytes', data };
    } catch {
      return null;
    }
  }

  return null;
}

export async function deleteUploadedObject(objectKey: string): Promise<boolean> {
  const s3 = getS3Client();
  if (s3) {
    try {
      await s3.client.send(
        new DeleteObjectCommand({
          Bucket: s3.bucket,
          Key: objectKey,
        })
      );
      return true;
    } catch {
      return false;
    }
  }

  if (!isWorkersRuntime()) {
    const parts = objectKey.split('/');
    const filePath = path.join(process.cwd(), 'storage', 'uploads', ...parts);
    try {
      await fs.unlink(filePath);
      return true;
    } catch {
      return false;
    }
  }

  return false;
}
