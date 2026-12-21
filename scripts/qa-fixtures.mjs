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

const mode = process.argv[2];
if (mode === 'setup') {
  await run('inquiry', `INSERT INTO inquiries (listing_id, broker_id, tenant_id, name, phone, message, status, created_at)
    VALUES (2, 2, 5, 'هدى سامي', '+201098765432', 'ممكن معاينة الأسبوع ده؟', 'new', now())`);
  const tour = await run('tour', `INSERT INTO live_tours (listing_id, tenant_id, broker_id, name, phone, mode, status, join_url, created_at, updated_at)
    VALUES (1, 5, 1, 'هدى سامي', '+201098765432', 'now', 'accepted', '/live/PLACEHOLDER', now(), now()) RETURNING id`);
  console.log('TOUR_ID', JSON.stringify(tour));
} else {
  await run('inquiries', 'DELETE FROM inquiries');
  await run('tours', 'DELETE FROM live_tours');
  await run('signals', 'DELETE FROM signals');
  const rows = await sql.query("SELECT (SELECT count(*) FROM inquiries)::int AS inquiries, (SELECT count(*) FROM live_tours)::int AS tours", []);
  console.log('## after', JSON.stringify(rows));
}
