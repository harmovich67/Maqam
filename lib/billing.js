// Single source of truth for money on Riwaq. Change these numbers here only.

export const COMMISSION = {
  mode: 'percent', // 'percent' | 'flat'
  percent: 10, // of one month's rent
  min: 300,
  max: 2000,
  flat: 500,
  currency: 'EGP',
};

export const PAYMENT = {
  method: 'instapay',
  handle: 'riwaq@instapay',
  name: 'Riwaq / رواق',
  note_ar: 'حوّل على حساب إنستاباي ده وبعدها ارفع صورة التحويل في الرسائل، والإدارة هتأكد الدفع.',
  note_en: 'Transfer to this InstaPay handle, then send the transfer screenshot in messages. Admin confirms it manually.',
};

export const PACKAGES = [
  {
    key: 'basic',
    price: 299,
    name_ar: 'أساسي',
    name_en: 'Basic',
    features_ar: ['تمييز في البحث والصفحة الرئيسية', 'بوست على صفحات رواق', 'تقرير مشاهدات شهري'],
    features_en: ['Boosted in search and on the home page', 'A post on Riwaq social', 'Monthly views report'],
  },
  {
    key: 'plus',
    price: 599,
    name_ar: 'مميز',
    name_en: 'Plus',
    features_ar: ['كل الأساسي', 'ريلز من صورك وفيديوك', 'أولوية في نتائج الفلترة', 'تقرير أداء كل أسبوع'],
    features_en: ['Everything in Basic', 'A reel from your photos and clip', 'Priority in filtered results', 'Weekly performance report'],
  },
  {
    key: 'premium',
    price: 1499,
    name_ar: 'بريميوم',
    name_en: 'Premium',
    features_ar: ['كل المميز', 'تصوير جوه الشقة', 'موديل 3D للوحدة', 'حملة إعلانية بميزانية 300 ج.م'],
    features_en: ['Everything in Plus', 'Photo shoot inside the unit', 'A 3D model of the unit', 'Ad campaign with 300 EGP budget'],
  },
];

export function commissionFor(rent, config = COMMISSION) {
  const amount =
    config.mode === 'flat'
      ? Number(config.flat)
      : Math.round((Number(rent || 0) * Number(config.percent)) / 100);
  return Math.max(Number(config.min), Math.min(Number(config.max), amount));
}

const SETTINGS_KEY = 'billing';

export async function getBilling() {
  const { get } = await import('./db');
  const row = await get(`SELECT value FROM settings WHERE key = ?`, [SETTINGS_KEY]);
  let stored = {};
  if (row?.value) {
    try {
      stored = JSON.parse(row.value);
    } catch {
      stored = {};
    }
  }
  return {
    commission: { ...COMMISSION, ...(stored.commission || {}) },
    instapay: stored.instapay || PAYMENT.handle,
    instapayName: stored.instapayName || PAYMENT.name,
    packages: PACKAGES.map((pack) => ({
      ...pack,
      price: Number(stored.prices?.[pack.key] ?? pack.price),
    })),
  };
}

export async function saveBilling(patch) {
  const { get, run } = await import('./db');
  const current = await getBilling();
  const next = {
    commission: { ...current.commission, ...(patch.commission || {}) },
    instapay: patch.instapay ?? current.instapay,
    instapayName: patch.instapayName ?? current.instapayName,
    prices: Object.fromEntries(current.packages.map((pack) => [pack.key, pack.price])),
  };
  if (patch.prices) next.prices = { ...next.prices, ...patch.prices };
  const value = JSON.stringify(next);
  const existing = await get(`SELECT key FROM settings WHERE key = ?`, [SETTINGS_KEY]);
  if (existing) {
    await run(`UPDATE settings SET value = ? WHERE key = ?`, [value, SETTINGS_KEY]);
  } else {
    await run(`INSERT INTO settings (key, value) VALUES (?, ?)`, [SETTINGS_KEY, value]);
  }
  return next;
}

export function packageByKey(key) {
  return PACKAGES.find((item) => item.key === key) || null;
}
