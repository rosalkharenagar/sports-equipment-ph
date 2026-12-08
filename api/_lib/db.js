import mysql from 'mysql2/promise';
import pg from 'pg';

const { Pool } = pg;

/**
 * Dual-engine DB adapter:
 * - If DB_HOST is set (e.g. TiDB Cloud Serverless / Aiven MySQL), uses mysql2 with SSL.
 * - Otherwise uses pg (Neon / Supabase Postgres via DATABASE_URL / POSTGRES_URL).
 */
export const isMysql = Boolean(process.env.DB_HOST);

function convertPgSql(rawSql) {
  let idx = 0;
  let out = '';
  let inSingle = false;

  for (let i = 0; i < rawSql.length; i++) {
    const ch = rawSql[i];
    if (ch === "'") {
      if (inSingle && rawSql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingle = !inSingle;
      out += ch;
    } else if (ch === '?' && !inSingle) {
      idx++;
      out += `$${idx}`;
    } else {
      out += ch;
    }
  }

  out = out.replace(/\bLIKE\b/g, 'ILIKE');

  const trimmed = out.trim();
  if (/^INSERT\s+INTO\s+/i.test(trimmed) && !/\bRETURNING\b/i.test(trimmed) && !/\bON\s+CONFLICT\b/i.test(trimmed)) {
    out = `${trimmed.replace(/;+$/, '')} RETURNING id`;
  }
  return out;
}

function adaptPgToMysql(rawSql) {
  return rawSql
    .replace(/(\w+(?:\.\w+)?)::date/gi, 'DATE($1)')
    .replace(/CURRENT_DATE\s*-\s*INTERVAL\s*'(\d+)\s+days?'/gi, 'DATE_SUB(CURDATE(), INTERVAL $1 DAY)')
    .replace(/\bCURRENT_DATE\b/gi, 'CURDATE()')
    .replace(/TO_CHAR\(\s*([^,]+?)\s*,\s*'Mon DD'\s*\)/gi, "DATE_FORMAT($1, '%b %d')")
    .replace(
      /ON\s+CONFLICT\s*\(\s*setting_key\s*\)\s*DO\s+UPDATE\s+SET\s+setting_value\s*=\s*EXCLUDED\.setting_value/gi,
      'ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)'
    );
}

function getMysqlPool() {
  if (!globalThis.__seMysqlPool) {
    const host = process.env.DB_HOST;
    const isLocal = host === '127.0.0.1' || host === 'localhost';
    const useSsl = process.env.DB_SSL ? process.env.DB_SSL === 'true' : !isLocal;

    globalThis.__seMysqlPool = mysql.createPool({
      host,
      port: Number(process.env.DB_PORT || 4000),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'sports_equipment_db',
      waitForConnections: true,
      connectionLimit: 5,
      charset: 'utf8mb4',
      ssl: useSsl ? { minVersion: 'TLSv1.2', rejectUnauthorized: process.env.DB_SSL_STRICT === 'true' } : undefined,
    });
  }
  return globalThis.__seMysqlPool;
}

function getPgPool() {
  if (!globalThis.__sePgPool) {
    const connectionString =
      process.env.DATABASE_URL ||
      process.env.POSTGRES_URL ||
      process.env.POSTGRES_PRISMA_URL;

    if (!connectionString) {
      throw new Error('Set DB_HOST (TiDB Cloud MySQL) or DATABASE_URL (Neon/Supabase Postgres).');
    }

    globalThis.__sePgPool = new Pool({
      connectionString,
      max: 5,
      ssl: connectionString.includes('localhost') || connectionString.includes('127.0.0.1')
        ? false
        : { rejectUnauthorized: false },
    });
  }
  return globalThis.__sePgPool;
}

async function runPgQuery(executor, sql, params = []) {
  const pgSql = convertPgSql(sql);
  const res = await executor.query(pgSql, params);
  const rows = res.rows || [];
  if (/^\s*INSERT\s+INTO\s+/i.test(sql) && rows[0]?.id !== undefined) {
    rows.insertId = Number(rows[0].id);
  }
  return [rows, res];
}

export function getPool() {
  if (isMysql) {
    const pool = getMysqlPool();
    return {
      query(sql, params = []) {
        return pool.query(adaptPgToMysql(sql), params);
      },
      async getConnection() {
        const conn = await pool.getConnection();
        return {
          query(sql, params = []) {
            return conn.query(adaptPgToMysql(sql), params);
          },
          beginTransaction: () => conn.beginTransaction(),
          commit: () => conn.commit(),
          rollback: () => conn.rollback(),
          release: () => conn.release(),
        };
      },
    };
  }

  const raw = getPgPool();
  return {
    query(sql, params = []) {
      return runPgQuery(raw, sql, params);
    },
    async getConnection() {
      const client = await raw.connect();
      return {
        query(sql, params = []) {
          return runPgQuery(client, sql, params);
        },
        beginTransaction: () => client.query('BEGIN'),
        commit: () => client.query('COMMIT'),
        rollback: () => client.query('ROLLBACK'),
        release: () => client.release(),
      };
    },
  };
}
