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
const mode = process.argv[2];
if (mode === 'setup') {
  const buf = fs.readFileSync('/downloads/riwaq/public/photos/balcony-1.jpg');
  const b64 = buf.toString('base64');
  const m = await sql.query(`INSERT INTO media (kind, mime, byte_size, data, owner_id, created_at) VALUES ('photo','image/jpeg',${buf.length},'${b64}',1, now()) RETURNING id`, []);
  const c = await sql.query(`INSERT INTO commission_entries (broker_id, listing_id, rent, amount, rule, status, created_at, updated_at) VALUES (1, 3, 35000, 2000, 'percent', 'due', now(), now()) RETURNING id`, []);
  await sql.query(`INSERT INTO receipts (broker_id, target_type, target_id, amount, media_url, status, created_at, updated_at) VALUES (1,'commission',${c[0].id}, 2000, '/api/media/${m[0].id}', 'submitted', '2026-09-05T10:00:00Z', now())`, []);
  console.log('FIXTURE media', m[0].id, 'commission', c[0].id);
} else {
  const r = await sql.query(`DELETE FROM receipts WHERE target_type='commission' AND target_id IN (SELECT id FROM commission_entries WHERE amount=2000 AND status='due')`, []);
  await sql.query(`DELETE FROM commission_entries WHERE amount=2000 AND status='due'`, []);
  const m = await sql.query(`DELETE FROM media WHERE byte_size=180060`, []);
  const counts = await sql.query(`SELECT (SELECT count(*) FROM listings WHERE status='published') published, (SELECT count(*) FROM listings WHERE status='pending') pending, (SELECT count(*) FROM commission_entries) commissions, (SELECT count(*) FROM receipts) receipts, (SELECT count(*) FROM media) media`, []);
  console.log('CLEANED', JSON.stringify(counts[0]));
}
