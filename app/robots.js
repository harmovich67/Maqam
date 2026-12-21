import { SITE_URL } from '@/lib/site';

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // لوحة التحكم والـ API وغرف البث المباشر مش للفهرسة
        disallow: ['/app/', '/api/', '/live/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
