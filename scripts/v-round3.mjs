import puppeteer from 'puppeteer-core';
const BASE = 'https://riwaq-two.vercel.app';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const mk = async (locale = 'ar') => {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  await p.goto(BASE + '/');
  await p.evaluate((c) => { document.cookie = 'riwaq_locale=' + c + '; path=/'; }, locale);
  return p;
};
const login = async (p, email) => {
  await p.goto(BASE + '/login', { waitUntil: 'load' });
  await p.waitForSelector('#email');
  await p.click('#email');
  await p.keyboard.down('Control'); await p.keyboard.press('KeyA'); await p.keyboard.up('Control');
  await p.keyboard.press('Backspace');
  await p.type('#email', email, { delay: 5 });
  await p.click('#password');
  await p.type('#password', 'Riwaq@2026', { delay: 5 });
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.type === 'submit').click());
  await sleep(3800);
};

// 13) reject a submitted receipt
const admin = await mk();
await login(admin, 'admin@riwaq.app');
await admin.goto(BASE + '/app/admin/billing', { waitUntil: 'load' });
await sleep(1600);
await admin.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'رفض');
  btn?.click();
});
await sleep(900);
const hasReason = await admin.evaluate(() => Boolean(document.querySelector('input[aria-label="سبب الرفض"]')));
await admin.evaluate(() => {
  const input = document.querySelector('input[aria-label="سبب الرفض"]');
  if (input) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(input, 'إيصال مش واضح');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
});
await sleep(400);
await admin.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('تأكيد الرفض'));
  btn?.click();
});
await sleep(3000);
const afterReject = await admin.evaluate(() => ({
  reasonField: Boolean(document.querySelector('input[aria-label="سبب الرفض"]')),
  done: document.body.innerText.includes('اترفض'),
  rejectedBadge: document.body.innerText.includes('مرفوض'),
}));
console.log('13 REJECT', JSON.stringify({ reasonFieldShown: hasReason, ...afterReject }));
await admin.screenshot({ path: '/downloads/riwaq-qa/r3-01-reject.png' });

// 16) undo the rental
await admin.goto(BASE + '/app/admin/billing', { waitUntil: 'load' });
await sleep(1500);
const hasUndo = await admin.evaluate(() => Boolean([...document.querySelectorAll('button')].find((x) => x.textContent.includes('تراجع عن التأجير'))));
await admin.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('تراجع عن التأجير'));
  btn?.click();
});
await sleep(700);
await admin.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('أيوه، رجّعها'));
  btn?.click();
});
await sleep(3200);
const afterUndo = await admin.evaluate(() => ({
  voidBadge: document.body.innerText.includes('ملغاة'),
  dueZero: /مستحق على السماسرة\s*٠/.test(document.body.innerText.replace(/\s+/g, ' ')),
}));
console.log('16 UNDO', JSON.stringify({ undoButton: hasUndo, ...afterUndo }));
await admin.screenshot({ path: '/downloads/riwaq-qa/r3-02-undo.png' });

// listing back to published?
await admin.goto(BASE + '/listing/10', { waitUntil: 'load' });
await sleep(1400);
console.log('16 LISTING10', JSON.stringify(await admin.evaluate(() => ({
  title: document.querySelector('h1')?.textContent?.trim().slice(0, 40),
  rented: document.body.innerText.includes('اتأجرت'),
}))));

// 15) mark rented again, then send the receipt twice quickly
const broker = await mk();
await login(broker, 'broker@riwaq.app');
await broker.goto(BASE + '/app/listings', { waitUntil: 'load' });
await sleep(1500);
await broker.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('تم التأجير'));
  btn?.click();
});
await sleep(3200);
await broker.goto(BASE + '/app/commissions', { waitUntil: 'load' });
await sleep(1600);
const fileInput = await broker.$('input[type=file][accept="image/*"]');
if (fileInput) {
  await fileInput.uploadFile('/downloads/riwaq/public/photos/dining-2.jpg');
  await sleep(4000);
  const ready = await broker.evaluate(() => document.body.innerText.includes('الإيصال اتجهز'));
  await broker.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('ابعت الإيصال'));
    btn?.click();
    btn?.click();
  });
  await sleep(4000);
  console.log('15 SEND', JSON.stringify({ ready, sent: await broker.evaluate(() => document.body.innerText.includes('مستني تأكيد الإدارة')) }));
  await broker.screenshot({ path: '/downloads/riwaq-qa/r3-03-receipt.png' });
}

// 14) listing CTA bar must not cover the in-form button
const v = await mk();
await v.goto(BASE + '/listing/1', { waitUntil: 'load' });
await sleep(1500);
const overlap = await v.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((x) => /اطلب معاينة|Request a viewing/.test(x.textContent) && x.closest('#contact'));
  if (!btn) return { noButton: true };
  btn.scrollIntoView({ block: 'center' });
  return new Promise((resolve) => setTimeout(() => {
    const r = btn.getBoundingClientRect();
    const hit = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2));
    const bar = [...document.querySelectorAll('div')].find((d) => d.className.includes('fixed') && d.className.includes('bottom-0'));
    resolve({
      buttonRect: { top: Math.round(r.top), bottom: Math.round(r.bottom) },
      hitTag: hit?.tagName,
      hitText: hit?.textContent?.trim().slice(0, 30),
      hitIsButton: hit === btn || btn.contains(hit),
      barHidden: bar ? bar.className.includes('pointer-events-none') : null,
      barTop: bar ? Math.round(bar.getBoundingClientRect().top) : null,
    });
  }, 700));
});
console.log('14 CTA', JSON.stringify(overlap));
await v.screenshot({ path: '/downloads/riwaq-qa/r3-04-listing-form.png' });
await v.close();
await b.close();
