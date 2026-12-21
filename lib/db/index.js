import { SCHEMA, MIGRATIONS, DATA_FIXES } from './schema';
import { seed } from './seed';

const state = globalThis.__riwaqDb || (globalThis.__riwaqDb = { ready: null });

function dialect() {
  if (process.env.DB_DRIVER) return process.env.DB_DRIVER;
  return process.env.DATABASE_URL ? 'pg' : 'sqlite';
}

function toPg(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

async function connect() {
  const kind = dialect();
  if (kind === 'pg') {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);
    return {
      kind,
      all: async (text, params = []) => {
        const rows = await sql.query(toPg(text), params);
        return rows || [];
      },
      run: async (text, params = []) => {
        await sql.query(toPg(text), params);
        return { changes: 0 };
      },
    };
  }
  const { default: Database } = await import('better-sqlite3');
  // On Vercel the project directory is read-only, so fall back to /tmp (ephemeral).
  // Set DATABASE_URL (Neon/Postgres) or SQLITE_PATH for real persistence.
  const path = process.env.SQLITE_PATH || (process.env.VERCEL ? '/tmp/riwaq.db' : './data/riwaq.db');
  const fs = await import('node:fs');
  fs.mkdirSync(path.replace(/\/[^/]+$/, '') || '.', { recursive: true });
  const db = new Database(path);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return {
    kind,
    all: async (text, params = []) => db.prepare(text).all(...params),
    run: async (text, params = []) => db.prepare(text).run(...params),
  };
}

async function init() {
  const conn = await connect();
  for (const stmt of SCHEMA[conn.kind]) await conn.run(stmt);
  for (const stmt of MIGRATIONS) {
    try {
      await conn.run(stmt);
    } catch {
      /* column already exists */
    }
  }
  for (const stmt of DATA_FIXES) {
    try {
      await conn.run(stmt);
    } catch {
      /* nothing to fix */
    }
  }
  const rows = await conn.all(`SELECT value FROM settings WHERE key = 'seeded'`);
  if (!rows.length) {
    await seed(conn);
    await conn.run(`INSERT INTO settings (key, value) VALUES ('seeded', ?)`, [
      new Date().toISOString(),
    ]);
  }
  return conn;
}

async function db() {
  if (!state.ready) {
    state.ready = init().catch((err) => {
      state.ready = null;
      throw err;
    });
  }
  return state.ready;
}

export async function all(text, params = []) {
  const conn = await db();
  return conn.all(text, params);
}

export async function get(text, params = []) {
  const rows = await all(text, params);
  return rows[0] || null;
}

export async function run(text, params = []) {
  const conn = await db();
  return conn.run(text, params);
}

export async function insert(text, params = []) {
  const conn = await db();
  const rows = await conn.all(text, params);
  return rows[0] || null;
}

export function dbKind() {
  return dialect();
}
