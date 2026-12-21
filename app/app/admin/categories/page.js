import Link from 'next/link';
import CategoryForm from '@/components/CategoryForm';
import { currentUser } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { categories } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  const user = await currentUser();
  const locale = await getLocale();
  if (user.role !== 'admin') {
    return <p className="card p-6 text-sm font-bold text-muted">{locale === 'en' ? 'Admins only.' : 'للأدمن بس.'}</p>;
  }
  const cats = await categories();

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">{t(locale, 'admin_role')}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{t(locale, 'admin_categories')}</h1>
      </header>

      <section className="card p-4">
        <h2 className="mb-3 font-display text-base font-extrabold">{locale === 'en' ? 'New category' : 'نوع جديد'}</h2>
        <CategoryForm locale={locale} />
      </section>

      <section className="grid gap-2 sm:grid-cols-2">
        {cats.map((cat) => (
          <div key={cat.id} className="card flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-extrabold">{cat.name_ar}</p>
              <p className="text-[0.7rem] font-semibold text-muted" dir="ltr">{cat.name_en} · {cat.slug}</p>
            </div>
            <Link href={`/explore?category=${cat.slug}`} className="text-[0.7rem] font-bold text-brass">
              {t(locale, 'explore')}
            </Link>
          </div>
        ))}
      </section>
    </div>
  );
}
