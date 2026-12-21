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
const run = async (label, text) => { const r = await sql.query(text, []); console.log('ok', label, JSON.stringify(r)); };

// QA catalogue artifact
await run('listing 19 photos', "DELETE FROM listing_photos WHERE listing_id = 19");
await run('listing 19 media', "DELETE FROM media WHERE id IN (28, 29, 30, 31, 32)");
await run('listing 19', "DELETE FROM listings WHERE id = 19");

// QA money artifacts: package request + its two receipts, the paid commission + its receipt
await run('receipts', "DELETE FROM receipts WHERE id IN (2, 3, 4)");
await run('receipt media', "DELETE FROM media WHERE id IN (27, 33, 34)");
await run('package request', "DELETE FROM package_requests WHERE id = 1");
await run('commission', "DELETE FROM commission_entries WHERE id = 2");

// QA activity from the throwaway account and the seeded activity
await run('tours signals', "DELETE FROM signals WHERE tour_id IN (8, 9)");
await run('tours', "DELETE FROM live_tours WHERE id IN (8, 9)");
await run('qa inquiries', "DELETE FROM inquiries");
await run('qa favourites', "DELETE FROM favourites");
await run('reports', "DELETE FROM reports");
await run('qa user', "DELETE FROM users WHERE id = 8");

// restore the catalogue to its seeded status
await run('zamalek published', "UPDATE listings SET status = 'published', updated_at = now() WHERE id = 1");
await run('pending 5', "UPDATE listings SET status = 'pending', reject_reason = NULL, updated_at = now() WHERE id = 5");
await run('pending 8', "UPDATE listings SET status = 'pending', reject_reason = NULL, updated_at = now() WHERE id = 8");

const check = async (label, text) => { const rows = await sql.query(text, []); console.log('##', label, JSON.stringify(rows)); };
await check('listings', "SELECT id, status FROM listings ORDER BY id");
await check('counts', "SELECT status, count(*)::int AS n FROM listings GROUP BY status ORDER BY status");
await check('users', "SELECT count(*)::int AS n FROM users");
await check('media', "SELECT count(*)::int AS n FROM media");
await check('money', "SELECT (SELECT count(*) FROM commission_entries)::int AS commissions, (SELECT count(*) FROM receipts)::int AS receipts, (SELECT count(*) FROM package_requests)::int AS packages");
await check('activity', "SELECT (SELECT count(*) FROM inquiries)::int AS inquiries, (SELECT count(*) FROM favourites)::int AS favourites, (SELECT count(*) FROM live_tours)::int AS tours, (SELECT count(*) FROM reports)::int AS reports, (SELECT count(*) FROM signals)::int AS signals");
