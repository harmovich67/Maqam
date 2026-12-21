import fs from 'node:fs';
import { neon } from '@neondatabase/serverless';

const env = fs.readFileSync('/downloads/riwaq/.env.local', 'utf8');
const line = env.split('\n').find((l) => l.startsWith('DATABASE_URL='));
const url = line.split('=').slice(1).join('=').replace(/^"|"$/g, '');
const sql = neon(url);

const before = await sql.query('SELECT count(*)::int AS n FROM listings');
const testListings = await sql.query(
  `SELECT id FROM listings WHERE title_ar LIKE 'شقة اختبار الرفع%' OR title_en = 'Upload test apartment'`
);
console.log('listings before', before[0].n, 'test listings', testListings.map((r) => r.id));

const ids = testListings.map((r) => r.id);
if (ids.length) {
  await sql.query(`DELETE FROM listing_photos WHERE listing_id = ANY($1::int[])`, [ids]);
  await sql.query(`DELETE FROM favourites WHERE listing_id = ANY($1::int[])`, [ids]);
  await sql.query(`DELETE FROM inquiries WHERE listing_id = ANY($1::int[])`, [ids]);
  await sql.query(`DELETE FROM reports WHERE listing_id = ANY($1::int[])`, [ids]);
  await sql.query(`DELETE FROM listings WHERE id = ANY($1::int[])`, [ids]);
}

await sql.query(`DELETE FROM signals`);
await sql.query(`DELETE FROM live_tours`);
await sql.query(`DELETE FROM media`);

// restore the two seeded listings that my test approvals published
await sql.query(
  `UPDATE listings SET status = 'pending' WHERE district IN ('الشيخ زايد', 'مدينة نصر') AND title_ar LIKE '%عائلية%' OR title_ar LIKE '%اقتصادية%'`
);

const after = await sql.query(
  `SELECT status, count(*)::int AS n FROM listings GROUP BY status ORDER BY status`
);
const tours = await sql.query('SELECT count(*)::int AS n FROM live_tours');
const media = await sql.query('SELECT count(*)::int AS n FROM media');
console.log('after', JSON.stringify(after), 'tours', tours[0].n, 'media', media[0].n);
