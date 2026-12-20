import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const { Pool } = pg;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const rootDir = process.cwd();
loadEnvFile(path.join(rootDir, '.env.local'));
loadEnvFile(path.join(rootDir, '.env'));

const databaseUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('ERROR: DATABASE_URL (or DATABASE_URL_UNPOOLED) is not set in .env or .env.local');
  process.exit(1);
}

const isLocal =
  databaseUrl.includes('localhost') ||
  databaseUrl.includes('127.0.0.1') ||
  databaseUrl.includes('::1');

const useSsl =
  process.env.DATABASE_SSL === 'true' ||
  databaseUrl.includes('sslmode=require') ||
  (!isLocal && process.env.DATABASE_SSL !== 'false');

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
});

async function main() {
  const mode = process.argv[2] || 'all';
  const schemaPath = path.join(rootDir, 'db', 'schema.sql');
  const seedPath = path.join(rootDir, 'db', 'seed.sql');

  const client = await pool.connect();
  try {
    console.log('Connected to PostgreSQL...');

    if (mode === 'migrate') {
      console.log('Applying db/migrate_v2.sql...');
      const migrateSql = fs.readFileSync(path.join(rootDir, 'db', 'migrate_v2.sql'), 'utf8');
      await client.query(migrateSql);
      console.log('Applying db/migrate_v3.sql...');
      const migrateV3Sql = fs.readFileSync(path.join(rootDir, 'db', 'migrate_v3.sql'), 'utf8');
      await client.query(migrateV3Sql);
      console.log('Applying db/migrate_v4.sql...');
      const migrateV4Sql = fs.readFileSync(path.join(rootDir, 'db', 'migrate_v4.sql'), 'utf8');
      await client.query(migrateV4Sql);
      console.log('Applying db/migrate_v5.sql...');
      const migrateV5Sql = fs.readFileSync(path.join(rootDir, 'db', 'migrate_v5.sql'), 'utf8');
      await client.query(migrateV5Sql);
      console.log('Applying db/migrate_v6.sql...');
      const migrateV6Sql = fs.readFileSync(path.join(rootDir, 'db', 'migrate_v6.sql'), 'utf8');
      await client.query(migrateV6Sql);
      console.log('Migrations v2, v3, v4, v5 & v6 applied successfully.');
      return;
    }

    if (mode === 'migrate:v6') {
      console.log('Applying db/migrate_v6.sql...');
      const migrateV6Sql = fs.readFileSync(path.join(rootDir, 'db', 'migrate_v6.sql'), 'utf8');
      await client.query(migrateV6Sql);
      console.log('Migration v6 applied successfully.');
      return;
    }

    if (mode === 'migrate:v5') {
      console.log('Applying db/migrate_v5.sql...');
      const migrateV5Sql = fs.readFileSync(path.join(rootDir, 'db', 'migrate_v5.sql'), 'utf8');
      await client.query(migrateV5Sql);
      console.log('Migration v5 applied successfully.');
      return;
    }

    if (mode === 'migrate:v4') {
      console.log('Applying db/migrate_v4.sql...');
      const migrateV4Sql = fs.readFileSync(path.join(rootDir, 'db', 'migrate_v4.sql'), 'utf8');
      await client.query(migrateV4Sql);
      console.log('Migration v4 applied successfully.');
      return;
    }

    if (mode === 'migrate:v3') {
      console.log('Applying db/migrate_v3.sql...');
      const migrateV3Sql = fs.readFileSync(path.join(rootDir, 'db', 'migrate_v3.sql'), 'utf8');
      await client.query(migrateV3Sql);
      console.log('Migration v3 applied successfully.');
      return;
    }

    if (mode === 'schema' || mode === 'all') {
      console.log('Applying db/schema.sql...');
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      await client.query(schemaSql);
      console.log('Schema applied successfully.');
    }

    if (mode === 'seed' || mode === 'all') {
      if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PRODUCTION_SEED !== 'true') {
        console.log('Skipped db/seed.sql in production (set ALLOW_PRODUCTION_SEED=true to override).');
      } else {
        console.log('Applying db/seed.sql...');
        const seedSql = fs.readFileSync(seedPath, 'utf8');
        await client.query(seedSql);
        console.log('Seed data applied successfully.');
      }

      const adminEmail = (process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
      const adminPassword = process.env.SEED_ADMIN_PASSWORD || '';
      if (adminEmail && adminPassword) {
        await client.query(
          `INSERT INTO admin_credentials (email, password_hash)
           VALUES ($1, $2)
           ON CONFLICT (email) DO NOTHING`,
          [adminEmail, hashPassword(adminPassword)]
        );
        console.log(`Initial admin ensured for ${adminEmail}.`);
      } else {
        console.log(
          'Skipped admin seeding: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env to create an initial admin user.'
        );
      }
    }
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  const details =
    err?.errors?.map((e) => e.message || e.code).join('; ') ||
    err?.message ||
    err?.code ||
    String(err);
  console.error('Database setup failed:', details);
  process.exit(1);
});
