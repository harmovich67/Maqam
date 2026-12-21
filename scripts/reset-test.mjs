import fs from 'node:fs';
const env = {};
for (const line of fs.readFileSync('/downloads/riwaq/.env.local', 'utf8').split('\n')) {
  if (!line.includes('=') || line.trim().startsWith('#')) continue;
  const i = line.indexOf('=');
  let v = line.slice(i + 1).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  env[line.slice(0, i).trim()] = v;
}
const { neon } = await import('/downloads/riwaq/node_modules/@neondatabase/serverless/index.mjs');
const sql = neon(env.DATABASE_URL);
const run = async (q) => { const r = await sql.query(q, []); console.log('OK', q.slice(0, 60), JSON.stringify(r)); };

await run("UPDATE listings SET status = 'published', updated_at = now() WHERE id = 10 AND status = 'rented'");
await run("DELETE FROM receipts WHERE id = 1");
await run("DELETE FROM media WHERE id = 26");
await run("DELETE FROM commission_entries WHERE id = 1");
await run("DELETE FROM signals WHERE tour_id IN (6, 7)");
await run("DELETE FROM live_tours WHERE id IN (6, 7)");
await run("DELETE FROM favourites WHERE user_id = 7");
await run("DELETE FROM inquiries WHERE user_id = 7");
await run("DELETE FROM users WHERE id = 7");

const check = async (label, q) => console.log(label, JSON.stringify(await sql.query(q, [])));
await check('listing10', "SELECT id, status FROM listings WHERE id = 10");
await check('commissions', "SELECT count(*)::int AS n, coalesce(sum(amount),0)::int AS total FROM commission_entries");
await check('receipts', "SELECT count(*)::int AS n FROM receipts");
await check('live_tours', "SELECT id, status FROM live_tours ORDER BY id");
await check('users', "SELECT id, name FROM users ORDER BY id");
await check('media', "SELECT id, kind FROM media ORDER BY id");
