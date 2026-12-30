import { Client, Pool, type PoolClient, type QueryResult } from 'pg';

const globalForPg = globalThis as unknown as {
  __sscPgPool?: Pool;
};

function isWorkersRuntime(): boolean {
  return (
    typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !== 'undefined' ||
    (typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers')
  );
}

function getDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set. Add it to .env');
  }
  return databaseUrl;
}

function resolveSsl(databaseUrl: string) {
  if (process.env.DATABASE_SSL === 'false') return false;
  if (process.env.DATABASE_SSL === 'true') return { rejectUnauthorized: false };
  if (databaseUrl.includes('sslmode=require')) return { rejectUnauthorized: false };
  const isLocal =
    databaseUrl.includes('localhost') ||
    databaseUrl.includes('127.0.0.1') ||
    databaseUrl.includes('::1');
  return isLocal ? false : { rejectUnauthorized: false };
}

function createWorkerClient(): Client {
  const databaseUrl = getDatabaseUrl();
  return new Client({
    connectionString: databaseUrl,
    ssl: resolveSsl(databaseUrl),
    connectionTimeoutMillis: 10_000,
  });
}

export function getPool(): Pool {
  if (!globalForPg.__sscPgPool) {
    const databaseUrl = getDatabaseUrl();
    globalForPg.__sscPgPool = new Pool({
      connectionString: databaseUrl,
      ssl: resolveSsl(databaseUrl),
      max: process.env.VERCEL ? 5 : 20,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      allowExitOnIdle: Boolean(process.env.VERCEL),
    });
  }
  return globalForPg.__sscPgPool;
}

export async function query(sql: string, params?: unknown[]): Promise<QueryResult<any>> {
  if (isWorkersRuntime()) {
    const client = createWorkerClient();
    await client.connect();
    try {
      return await client.query(sql, params);
    } finally {
      await client.end().catch(() => {});
    }
  }
  const pool = getPool();
  return pool.query(sql, params);
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  if (isWorkersRuntime()) {
    const client = createWorkerClient();
    await client.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client as unknown as PoolClient);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      await client.end().catch(() => {});
    }
  }
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function closePool(): Promise<void> {
  if (globalForPg.__sscPgPool) {
    await globalForPg.__sscPgPool.end();
    globalForPg.__sscPgPool = undefined;
  }
}
