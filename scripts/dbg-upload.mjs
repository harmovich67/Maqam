import puppeteer from 'puppeteer-core';

const BASE = 'https://riwaq-two.vercel.app';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });
await page.goto(BASE + '/login', { waitUntil: 'load' });
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.type === 'submit');
  btn.click();
});
await new Promise((r) => setTimeout(r, 4000));
console.log('url', page.url());

const result = await page.evaluate(async (base) => {
  const body = {
    type: 'blob.generate-client-token',
    payload: {
      pathname: 'listings/debug.jpg',
      callbackUrl: base + '/api/blob/upload',
      clientPayload: null,
      multipart: false,
    },
  };
  const res = await fetch(base + '/api/blob/upload', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, text: (await res.text()).slice(0, 500) };
}, BASE);
console.log(JSON.stringify(result, null, 2));
await browser.close();
