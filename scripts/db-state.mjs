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
const q = async (label, text) => { const rows = await sql.query(text, []); console.log('##', label, JSON.stringify(rows)); return rows; };

await q('users', "SELECT id, name, email, role FROM users ORDER BY id");
await q('listings', "SELECT id, broker_id, title_ar, status FROM listings ORDER BY id");
await q('media', "SELECT id, kind, byte_size, owner_id, listing_id FROM media ORDER BY id");
await q('inquiries', "SELECT id, listing_id, tenant_id, name, status FROM inquiries ORDER BY id");
await q('live_tours', "SELECT id, listing_id, tenant_id, status FROM live_tours ORDER BY id");
await q('package_requests', "SELECT id, broker_id, package_key, status FROM package_requests ORDER BY id");
await q('receipts', "SELECT id, broker_id, target_type, target_id, amount, status FROM receipts ORDER BY id");
await q('commissions', "SELECT id, broker_id, listing_id, amount, status FROM commission_entries ORDER BY id");
await q('favourites', "SELECT id, user_id, listing_id FROM favourites ORDER BY id");
await q('reports', "SELECT id, listing_id, reporter_id, status FROM reports ORDER BY id");
await q('signals', "SELECT tour_id, count(*)::int AS n FROM signals GROUP BY tour_id ORDER BY tour_id");
