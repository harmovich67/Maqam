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
const run = async (label, text) => { const r = await sql.query(text, []); console.log('ok', label, JSON.stringify(r)); return r; };
const check = async (label, text) => { const rows = await sql.query(text, []); console.log('##', label, JSON.stringify(rows)); };

const before = await sql.query(`SELECT
  (SELECT count(*) FROM listings WHERE status = 'published')::int AS published,
  (SELECT count(*) FROM listings WHERE status = 'pending')::int AS pending,
  (SELECT count(*) FROM listings WHERE status = 'rented')::int AS rented,
  (SELECT count(*) FROM commission_entries)::int AS commissions,
  (SELECT count(*) FROM receipts)::int AS receipts,
  (SELECT count(*) FROM package_requests)::int AS packages,
  (SELECT count(*) FROM users)::int AS users,
  (SELECT count(*) FROM media)::int AS media,
  (SELECT count(*) FROM inquiries)::int AS inquiries,
  (SELECT count(*) FROM live_tours)::int AS tours`, []);
console.log('BEFORE', JSON.stringify(before));

const media = await sql.query("SELECT id FROM media", []);
console.log('media ids', JSON.stringify(media));

await run('listing 10 published', "UPDATE listings SET status = 'published', updated_at = now() WHERE id = 10");
await run('commissions', "DELETE FROM commission_entries");
await run('receipts', "DELETE FROM receipts");
await run('media', "DELETE FROM media");
await run('package requests', "DELETE FROM package_requests");
await run('signals', "DELETE FROM signals");
await run('live tours', "DELETE FROM live_tours");
await run('inquiries', "DELETE FROM inquiries");
await run('favourites', "DELETE FROM favourites");
await run('qa user', "DELETE FROM users WHERE email = 'qa.round2@example.com'");

await check('listings', "SELECT status, count(*)::int AS n FROM listings GROUP BY status ORDER BY status");
await check('money', "SELECT (SELECT count(*) FROM commission_entries)::int AS commissions, (SELECT count(*) FROM receipts)::int AS receipts, (SELECT count(*) FROM package_requests)::int AS packages");
await check('people', "SELECT count(*)::int AS users FROM users");
await check('activity', "SELECT (SELECT count(*) FROM inquiries)::int AS inquiries, (SELECT count(*) FROM live_tours)::int AS tours, (SELECT count(*) FROM media)::int AS media, (SELECT count(*) FROM favourites)::int AS favourites");
