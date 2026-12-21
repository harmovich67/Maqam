// عنوان الموقع الأساسي (بيتستخدم في الـ canonical/OG/sitemap).
// الأولوية: NEXT_PUBLIC_SITE_URL ← دومين الإنتاج على Vercel ← الدومين القديم.
const fromVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '';
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || fromVercel || 'https://riwaq-two.vercel.app').replace(/\/+$/, '');

export const COPY = {
  ar: {
    title: 'رواق · Riwaq — إيجار راقي',
    template: '%s · رواق',
    description:
      'رواق منصة إيجار عقارات في مصر: شقق ووحدات مراجَعة من سماسرة موثوقين، مع جولة ثلاثية الأبعاد لكل وحدة تشوفها قبل المعاينة.',
    keywords: ['إيجار شقق', 'شقق للإيجار في مصر', 'إيجار القاهرة', 'سماسرة موثوقين', 'جولة ثلاثية الأبعاد', 'رواق'],
    ogLocale: 'ar_EG',
  },
  en: {
    title: 'Riwaq — Premium apartment rentals in Egypt',
    template: '%s · Riwaq',
    description:
      'Riwaq is a rental marketplace in Egypt: reviewed apartments from trusted brokers, with a 3D tour of every unit before you visit.',
    keywords: ['apartments for rent in Egypt', 'Cairo rentals', 'trusted brokers', '3D apartment tour', 'Riwaq'],
    ogLocale: 'en_US',
  },
};

export function absoluteUrl(path = '/') {
  try {
    return new URL(path, SITE_URL).href;
  } catch {
    return SITE_URL;
  }
}
