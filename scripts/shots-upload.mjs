import puppeteer from 'puppeteer-core';

const BASE = 'https://riwaq-two.vercel.app';
const OUT = '/downloads/riwaq-upload';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });

await page.goto(BASE + '/login', { waitUntil: 'load' });
await page.waitForSelector('#email');
await page.click('button[type="submit"], form button');
await new Promise((r) => setTimeout(r, 4500));
console.log('logged in', page.url());

const listingId = process.env.LISTING || '18';
await page.goto(`${BASE}/app/listings/${listingId}`, { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 2500));
await page.evaluate(() => {
  const heading = [...document.querySelectorAll('p')].find((p) => p.textContent.includes('صور الشقة'));
  heading?.scrollIntoView({ block: 'center' });
});
await new Promise((r) => setTimeout(r, 1200));
await page.screenshot({ path: `${OUT}/07-upload-section.png` });

await page.evaluate(() => {
  const heading = [...document.querySelectorAll('p')].find((p) => p.textContent.includes('فيديو الوحدة'));
  heading?.scrollIntoView({ block: 'center' });
});
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: `${OUT}/08-video-section.png` });

await page.goto(`${BASE}/listing/${listingId}`, { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 2000));
const media = await page.evaluate(() => ({
  photos: document.querySelectorAll('img[src*="/api/media/"]').length,
  video: Boolean(document.querySelector('video[src*="/api/media/"]')),
  videoBytes: (document.querySelector('video') || {}).currentSrc || '',
}));
console.log('public media', JSON.stringify(media));
await page.evaluate(() => {
  const v = document.querySelector('video');
  v?.scrollIntoView({ block: 'center' });
});
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: `${OUT}/09-public-video.png` });
await browser.close();
