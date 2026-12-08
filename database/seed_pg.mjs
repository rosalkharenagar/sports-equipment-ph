import fs from 'fs';
import path from 'path';
import pg from 'pg';

const envPath = path.resolve('.env.local');
const envLines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
for (const line of envLines) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) {
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    process.env[m[1]] = val;
  }
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL,
  ssl: { rejectUnauthorized: false },
});

const schemaSql = fs.readFileSync(path.resolve('database/schema_pg.sql'), 'utf8').replace(/^\uFEFF/, '');
let seedSql = fs.readFileSync(path.resolve('database/seed.sql'), 'utf8').replace(/^\uFEFF/, '');

seedSql = seedSql
  .replace(/--.*$/gm, '')
  .replace(/USE\s+sports_equipment_db;/gi, '')
  .replace(/DATE_SUB\(NOW\(\),\s*INTERVAL\s+(\d+)\s+DAY\)/gi, "NOW() - INTERVAL '$1 days'")
  .replace(/DATE_SUB\(NOW\(\),\s*INTERVAL\s+(\d+)\s+HOUR\)/gi, "NOW() - INTERVAL '$1 hours'");

const client = await pool.connect();
try {
  await client.query(schemaSql);
  await client.query(seedSql);

  const tables = [
    'roles', 'users', 'customers', 'categories', 'products',
    'orders', 'order_items', 'transactions', 'stock_movements',
    'system_settings', 'suppliers', 'activity_logs',
  ];
  for (const t of tables) {
    await client.query(`SELECT setval(pg_get_serial_sequence('${t}', 'id'), COALESCE((SELECT MAX(id) FROM ${t}), 1), true)`);
  }

  const pRes = await client.query('SELECT COUNT(*) AS cnt FROM products');
  const uRes = await client.query('SELECT email FROM users ORDER BY id ASC');
  console.log('NEON_SEED_PRODUCTS=' + pRes.rows[0].cnt);
  console.log('NEON_USERS=' + uRes.rows.map((r) => r.email).join(','));
} finally {
  client.release();
  await pool.end();
}
