import puppeteer from 'puppeteer-core';

const BASE = 'https://riwaq-two.vercel.app';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const locale of ['ar', 'en']) {
  for (const path of ['/signup', '/login']) {
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
    await page.goto(BASE + '/explore', { waitUntil: 'domcontentloaded' });
    await page.evaluate((value) => { document.cookie = `riwaq_locale=${value}; path=/`; }, locale);
    await page.goto(BASE + path, { waitUntil: 'load' });
    await sleep(800);
    const counts = await page.evaluate(() => {
      const text = document.body.innerText;
      const count = (needle) => text.split(needle).length - 1;
      return {
        switchLineAr: count('عندك حساب؟') + count('أول مرة؟'),
        switchLineEn: count('Already have an account?') + count('New here?'),
        links: [...document.querySelectorAll('a')].filter((a) => ['/login', '/signup'].includes(a.getAttribute('href'))).map((a) => a.getAttribute('href')),
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      };
    });
    console.log(locale, path, JSON.stringify(counts));
    await page.screenshot({ path: `/downloads/riwaq-signup/${locale}${path.replace('/', '-')}.png` });
    await ctx.close();
  }
}
await browser.close();
