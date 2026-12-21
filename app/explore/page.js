import Link from 'next/link';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import PublicFooter from '@/components/PublicFooter';
import PublicActionBar from '@/components/PublicActionBar';
import ListingCard from '@/components/ListingCard';
import ExploreFilters from '@/components/ExploreFilters';
import Reveal from '@/components/Reveal';
import { t } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { searchListings, categories, cities, favouriteIds } from '@/lib/queries';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const locale = await getLocale();
  const filtered = Object.keys(params || {}).some((key) => key !== 'page' && params[key]);
  const title = locale === 'en' ? 'Explore apartments for rent' : 'استكشف شقق للإيجار';
  const description =
    locale === 'en'
      ? 'Browse reviewed apartments for rent in Egypt. Filter by city, budget and rooms, and take a 3D tour before you visit.'
      : 'تصفّح شقق مراجَعة للإيجار في مصر. فلتر بالمدينة والميزانية وعدد الغرف، واتفرج على جولة 3D قبل المعاينة.';
  return {
    title,
    description,
    alternates: { canonical: '/explore' },
    // صفحات الفلاتر المختلفة متتفهرسش عشان ما يتكررش المحتوى
    robots: filtered ? { index: false, follow: true } : undefined,
    openGraph: { title, description, url: '/explore' },
  };
}

export default async function ExplorePage({ searchParams }) {
  const params = await searchParams;
  const locale = await getLocale();
  const [cats, cityList, user] = await Promise.all([categories(), cities(), currentUser()]);
  const { items: results, total, page, pages } = await searchListings(params);
  const saved = await favouriteIds(user?.id);
  const Arrow = locale === 'en' ? ArrowRight : ArrowLeft;
  const values = {
    q: params.q || '',
    city: params.city || '',
    category: params.category || '',
    min: params.min || '',
    max: params.max || '',
    rooms: params.rooms || '',
    furnished: params.furnished || '',
    sort: params.sort || 'new',
  };

  return (
    <div className="min-h-dvh bg-cream">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-16">
        <div className="mb-5">
          <p className="eyebrow">{t(locale, 'explore')}</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-4xl">
            {locale === 'en' ? 'Apartments for rent' : 'شقق للإيجار'}
          </h1>
          <p className="mt-1.5 text-sm font-semibold text-muted">
            {total} {t(locale, 'results')}
            {values.city ? ` · ${values.city}` : ''}
          </p>
        </div>

        <form action="/explore" className="mb-4 lg:hidden">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
              <input name="q" defaultValue={values.q} placeholder={t(locale, 'search_placeholder')} className="field ps-9" />
            </div>
            <button className="btn btn-primary btn-sm shrink-0 px-4">{t(locale, 'explore')}</button>
          </div>
        </form>

        <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
          <aside className="space-y-3">
            <ExploreFilters locale={locale} cities={cityList} categories={cats} values={values} />
            <div className="card hidden p-4 lg:block">
              <p className="text-xs font-bold text-muted">
                {locale === 'en'
                  ? 'Every listing here has passed review. New ones are added daily.'
                  : 'كل إعلان هنا عدّى المراجعة. وبيتضاف جديد كل يوم.'}
              </p>
            </div>
          </aside>

          <div>
            {results.length === 0 ? (
              <div className="card grid place-items-center gap-3 p-10 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-sand text-2xl">🏙️</span>
                <h2 className="font-display text-lg font-extrabold">{t(locale, 'no_results')}</h2>
                <p className="text-sm text-muted">{t(locale, 'no_results_sub')}</p>
                <Link href="/explore" className="btn btn-ghost btn-sm mt-1">{t(locale, 'clear')}</Link>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {results.map((listing, i) => (
                  <Reveal key={listing.id} delay={Math.min(i * 0.04, 0.3)}>
                    <ListingCard listing={listing} locale={locale} saved={saved.includes(listing.id)} priority={i < 2} />
                  </Reveal>
                ))}
              </div>
            )}


            {pages > 1 ? (
              <nav className="mt-6 flex items-center justify-center gap-1.5" aria-label={locale === 'en' ? 'Pages' : 'الصفحات'}>
                {Array.from({ length: pages }, (_, i) => i + 1).map((n) => {
                  const query = new URLSearchParams(
                    Object.entries({ ...values, page: String(n) }).filter(([, v]) => v && v !== 'new')
                  );
                  const active = n === page;
                  return (
                    <Link
                      key={n}
                      href={`/explore?${query.toString()}`}
                      aria-current={active ? 'page' : undefined}
                      className={`grid h-9 min-w-9 place-items-center rounded-xl px-2 text-xs font-black transition ${
                        active ? 'bg-ink text-cream' : 'bg-white text-ink-soft ring-1 ring-ink/10 hover:bg-sand'
                      }`}
                    >
                      {n}
                    </Link>
                  );
                })}
              </nav>
            ) : null}
            <div className="mt-8 rounded-[1.6rem] border border-dashed border-ink/15 p-5 text-center">
              <p className="text-sm font-bold text-ink-soft">
                {locale === 'en' ? 'Looking for something specific?' : 'بتبحث عن حاجة معينة؟'}
              </p>
              <Link href="/signup" className="btn btn-ghost btn-sm mt-3">
                {locale === 'en' ? 'Create an account to save units' : 'اعمل حساب عشان تحفظ الوحدات'}
                <Arrow size={14} className="rtl:-scale-x-100" />
              </Link>
            </div>
          </div>
        </div>
      </main>
      <PublicFooter locale={locale} />
      <PublicActionBar locale={locale} signedIn={!!user} />
    </div>
  );
}
