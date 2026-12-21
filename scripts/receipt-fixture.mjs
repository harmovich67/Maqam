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
  const c = await sql.query(`INSERT INTO commission_entries (broker_id, listing_id, rent, amount, rule, status, created_at, updated_at)
    VALUES (1, 3, 35000, 2000, 'percent', 'due', now(), now()) RETURNING id`, []);
  const id = c[0].id;
  const m = await sql.query(`INSERT INTO media (kind, mime, byte_size, data, owner_id, created_at) VALUES ('photo','image/jpeg',10,'',1, now()) RETURNING id`, []);
  await sql.query(`INSERT INTO receipts (broker_id, target_type, target_id, amount, media_url, status, created_at, updated_at)
    VALUES (1, 'commission', ${id}, 2000, '/api/media/${m[0].id}', 'submitted', now(), now())`, []);
  console.log('FIXTURE', id, m[0].id);
} else {
  await sql.query('DELETE FROM receipts', []);
  await sql.query('DELETE FROM commission_entries', []);
  await sql.query('DELETE FROM media', []);
  console.log('CLEANED');
}
