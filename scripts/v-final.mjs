import puppeteer from 'puppeteer-core';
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
await run('signals', 'DELETE FROM signals');
await run('tours', 'DELETE FROM live_tours');
await run('inquiries', 'DELETE FROM inquiries');
await run('media', 'DELETE FROM media');
const check = async (label, text) => console.log('##', label, JSON.stringify(await sql.query(text, [])));
await check('state', `SELECT
  (SELECT count(*) FROM listings WHERE status='published')::int AS published,
  (SELECT count(*) FROM listings WHERE status='pending')::int AS pending,
  (SELECT count(*) FROM commission_entries)::int AS commissions,
  (SELECT count(*) FROM receipts)::int AS receipts,
  (SELECT count(*) FROM package_requests)::int AS packages,
  (SELECT count(*) FROM users)::int AS users,
  (SELECT count(*) FROM live_tours)::int AS tours,
  (SELECT count(*) FROM media)::int AS media`);

const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const ctx = await b.createBrowserContext();
const p = await ctx.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
await p.goto(BASE + '/');
await p.evaluate(() => { document.cookie = 'riwaq_locale=ar; path=/'; });
await p.goto(BASE + '/login', { waitUntil: 'load' });
await p.waitForSelector('#email');
await p.click('#email');
await p.keyboard.down('Control'); await p.keyboard.press('KeyA'); await p.keyboard.up('Control');
await p.keyboard.press('Backspace');
await p.type('#email', 'admin@riwaq.app', { delay: 5 });
await p.click('#password');
await p.type('#password', 'Riwaq@2026', { delay: 5 });
await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.type === 'submit').click());
await sleep(4000);
await p.goto(BASE + '/app/admin/billing', { waitUntil: 'load' });
await sleep(1800);
await p.evaluate(() => window.scrollTo(0, 0));
await sleep(500);
console.log('BILLING_TEXT', JSON.stringify(await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 220))));
await p.screenshot({ path: '/downloads/riwaq-qa/r3-05-billing-clean.png' });
await b.close();
