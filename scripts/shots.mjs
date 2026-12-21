import puppeteer from 'puppeteer-core';
import { SignJWT } from 'jose';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:3100';
const OUT = process.env.OUT || '/downloads/riwaq-shots';
fs.mkdirSync(OUT, { recursive: true });

const secret = new TextEncoder().encode(process.env.AUTH_SECRET || 'riwaq-dev-secret-change-me-2026');

const users = {
  broker: { uid: 1, role: 'broker', name: 'نادر فتحي', email: 'broker@riwaq.app' },
  admin: { uid: 4, role: 'admin', name: 'إدارة رواق', email: 'admin@riwaq.app' },
  tenant: { uid: 5, role: 'tenant', name: 'هدى سامي', email: 'tenant@riwaq.app' },
};

async function token(uid, role, name, email) {
  return new SignJWT({ uid, role, name, email })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret);
}

const SHOTS = [
  { name: 'phone-home-ar', path: '/', w: 390, h: 844, locale: 'ar', tour: true },
  { name: 'phone-home-en', path: '/', w: 390, h: 844, locale: 'en', tour: true },
  { name: 'phone-explore-ar', path: '/explore', w: 390, h: 844, locale: 'ar' },
  { name: 'phone-listing-ar', path: '/listing/1', w: 390, h: 844, locale: 'ar', tour: true },
  { name: 'phone-listing-en', path: '/listing/3', w: 390, h: 844, locale: 'en', tour: true },
  { name: 'phone-login-ar', path: '/login', w: 390, h: 844, locale: 'ar' },
  { name: 'phone-broker-app-ar', path: '/app', w: 390, h: 844, locale: 'ar', user: 'broker' },
  { name: 'phone-broker-listings-ar', path: '/app/listings', w: 390, h: 844, locale: 'ar', user: 'broker' },
  { name: 'phone-broker-new-en', path: '/app/listings/new', w: 390, h: 844, locale: 'en', user: 'broker' },
  { name: 'phone-admin-ar', path: '/app/admin', w: 390, h: 844, locale: 'ar', user: 'admin' },
  { name: 'phone-tenant-saved-ar', path: '/app/saved', w: 390, h: 844, locale: 'ar', user: 'tenant' },
  { name: 'tablet-home-ar', path: '/', w: 820, h: 1180, locale: 'ar', tour: true, full: true },
  { name: 'tablet-explore-ar', path: '/explore', w: 820, h: 1180, locale: 'ar', full: true },
  { name: 'tablet-listing-en', path: '/listing/2', w: 820, h: 1180, locale: 'en', tour: true, full: true },
  { name: 'tablet-admin-en', path: '/app/admin', w: 820, h: 1180, locale: 'en', user: 'admin', full: true },
  { name: 'phone-tour-ar', path: '/listing/1', w: 390, h: 844, locale: 'ar', tour: true, stop: true },
  { name: 'tablet-tour-en', path: '/listing/3', w: 820, h: 1180, locale: 'en', tour: true, stop: true },
  { name: 'desktop-home-ar', path: '/', w: 1440, h: 1000, locale: 'ar', tour: true, full: true },
];

const only = process.env.SHOTS ? process.env.SHOTS.split(',') : null;
const list = only ? SHOTS.filter((s) => only.includes(s.name)) : SHOTS;

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--font-render-hinting=none'],
});

const errors = [];

for (const shot of list) {
  const page = await browser.newPage();
  await page.setViewport({ width: shot.w, height: shot.h, deviceScaleFactor: 1.5, isMobile: shot.w < 900, hasTouch: shot.w < 900 });
  await page.setCacheEnabled(false);
  page.on('pageerror', (err) => errors.push(`${shot.name}: ${String(err).slice(0, 160)}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`${shot.name}: console ${msg.text().slice(0, 160)}`);
  });

  await page.goto(BASE + '/explore', { waitUntil: 'domcontentloaded' });
  const jwt = shot.user ? await token(users[shot.user].uid, users[shot.user].role, users[shot.user].name, users[shot.user].email) : '';
  await page.evaluate(
    ({ locale, jwt }) => {
      document.cookie = `riwaq_locale=${locale}; path=/`;
      if (jwt) document.cookie = `riwaq_session=${jwt}; path=/`;
      else document.cookie = 'riwaq_session=; path=/; max-age=0';
    },
    { locale: shot.locale, jwt }
  );

  await page.goto(BASE + shot.path, { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 900));

  if (shot.tour) {
    await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      const target = canvas || document.querySelector('[class*="bg-night"]');
      if (target) target.scrollIntoView({ block: 'center' });
    });
    await new Promise((r) => setTimeout(r, 2600));
  }

  if (shot.full) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await new Promise((r) => setTimeout(r, 700));
  }
  if (!shot.stop) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await new Promise((r) => setTimeout(r, 500));
  }

  const file = `${OUT}/${shot.name}.png`;
  await page.screenshot({ path: file, fullPage: Boolean(shot.full) });
  const info = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    lang: document.documentElement.lang,
    h: document.body.scrollHeight,
  }));
  console.log(`${shot.name}\t${shot.w}x${shot.h}\tlang=${info.lang}\toverflow=${info.overflow}\th=${info.h}`);
  await page.close();
}

await browser.close();
if (errors.length) {
  console.log('--- browser errors ---');
  console.log([...new Set(errors)].slice(0, 25).join('\n'));
}
