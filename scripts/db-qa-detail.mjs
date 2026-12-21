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

await q('listing19', "SELECT id, broker_id, title_ar, title_en, status FROM listings WHERE id = 19");
await q('photos19', "SELECT id, listing_id, url FROM listing_photos WHERE listing_id = 19");
await q('receipts', "SELECT id, media_url, target_type, target_id FROM receipts ORDER BY id");
await q('media', "SELECT id, kind, owner_id, listing_id FROM media ORDER BY id");
await q('all_listings', "SELECT id, status FROM listings ORDER BY id");
