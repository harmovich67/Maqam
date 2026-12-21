import { SITE_URL } from '@/lib/site';
import { all } from '@/lib/db';

// بيتولّد وقت الطلب عشان الإعلانات الجديدة تظهر على طول
export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const now = new Date();
  const pages = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/explore`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/signup`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
  ];

  try {
    const rows = await all(
      `SELECT id, updated_at FROM listings WHERE status = 'published' ORDER BY id DESC LIMIT 5000`
    );
    for (const row of rows) {
      const modified = new Date(row.updated_at);
      pages.push({
        url: `${SITE_URL}/listing/${row.id}`,
        lastModified: Number.isNaN(modified.getTime()) ? now : modified,
        changeFrequency: 'weekly',
        priority: 0.7,
      });
    }
  } catch {
    /* الـ sitemap لازم يطلع حتى لو القاعدة مش جاهزة */
  }
  return pages;
}
