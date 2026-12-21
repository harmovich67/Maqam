import puppeteer from 'puppeteer-core';
const BASE = 'http://localhost:3100';
const b = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await p.setCacheEnabled(false);
let t0 = Date.now();
await p.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
console.log('dom ms', Date.now() - t0, 'lang', await p.evaluate(() => document.documentElement.lang));
await p.evaluate(() => { document.cookie = 'riwaq_locale=en; path=/'; });
t0 = Date.now();
await p.reload({ waitUntil: 'domcontentloaded' });
console.log('reload ms', Date.now() - t0, 'lang', await p.evaluate(() => document.documentElement.lang), 'hasEn', await p.evaluate(() => document.body.innerText.includes('Live somewhere')));
await p.evaluate(() => { document.cookie = 'riwaq_locale=ar; path=/'; });
await p.goto(BASE + '/listing/1', { waitUntil: 'domcontentloaded' });
console.log('listing lang', await p.evaluate(() => document.documentElement.lang));
const webgl = await p.evaluate(() => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2') || c.getContext('webgl');
  return gl ? gl.getParameter(gl.VERSION) : 'none';
});
console.log('webgl', webgl);
await b.close();
