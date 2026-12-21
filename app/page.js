import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Box, Search, ShieldCheck, Sparkles, MapPin } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import PublicFooter from '@/components/PublicFooter';
import PublicActionBar from '@/components/PublicActionBar';
import ListingCard from '@/components/ListingCard';
import Reveal from '@/components/Reveal';
import Tour3D from '@/components/Tour3D';
import { t, pick, money } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { featuredListings, categories, cities, favouriteIds } from '@/lib/queries';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export const metadata = { alternates: { canonical: '/' } };

export default async function HomePage() {
  const locale = await getLocale();
  const [featured, cats, cityList, user] = await Promise.all([
    featuredListings(6),
    categories(),
    cities(),
    currentUser(),
  ]);
  const saved = await favouriteIds(user?.id);
  const hero = featured[0] || null;
  const Arrow = locale === 'en' ? ArrowRight : ArrowLeft;

  return (
    <div className="min-h-dvh bg-cream">
      <SiteHeader tone="dark" />

      <section className="hero-mesh grain relative overflow-hidden text-cream">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 sm:pt-14 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <p className="eyebrow text-brass-soft">{t(locale, 'hero_kicker')}</p>
              <h1 className="mt-3 font-display text-[2.6rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-[4.2rem]">
                {locale === 'en' ? (
                  <>
                    Live somewhere
                    <br />
                    that <span className="font-serif-display italic text-brass">earns</span> it.
                  </>
                ) : (
                  <>
                    اسكن في مكان
                    <br />
                    <span className="text-brass">يستاهلك</span> فعلاً.
                  </>
                )}
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-cream/70 sm:text-base">
                {t(locale, 'hero_sub')}
              </p>

              <form action="/explore" className="mt-7 rounded-[1.6rem] border border-white/15 bg-white/5 p-3 backdrop-blur-md">
                <div className="grid gap-2 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
                  <div className="relative">
                    <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-cream/50" />
                    <input
                      name="q"
                      placeholder={t(locale, 'search_placeholder')}
                      className="h-12 w-full rounded-2xl border border-white/10 bg-night/40 ps-9 pe-3 text-sm font-semibold text-cream placeholder:text-cream/40 focus:border-brass focus:outline-none"
                    />
                  </div>
                  <select name="city" className="h-12 rounded-2xl border border-white/10 bg-night/40 px-3 text-sm font-semibold text-cream focus:border-brass focus:outline-none">
                    <option value="">{t(locale, 'all_cities')}</option>
                    {cityList.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select name="max" className="h-12 rounded-2xl border border-white/10 bg-night/40 px-3 text-sm font-semibold text-cream focus:border-brass focus:outline-none">
                    <option value="">{t(locale, 'budget')}</option>
                    <option value="10000">≤ 10,000</option>
                    <option value="20000">≤ 20,000</option>
                    <option value="30000">≤ 30,000</option>
                    <option value="50000">≤ 50,000</option>
                  </select>
                  <button className="btn btn-brass h-12">
                    {t(locale, 'explore')}
                    <Arrow size={16} className="rtl:-scale-x-100" />
                  </button>
                </div>
              </form>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-bold text-cream/60">
                <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-brass" />{t(locale, 'trust1')}</span>
                <span className="flex items-center gap-1.5"><Box size={14} className="text-brass" />{t(locale, 'trust2')}</span>
                <span className="flex items-center gap-1.5"><Sparkles size={14} className="text-brass" />{t(locale, 'trust3')}</span>
              </div>
            </div>

            {hero ? (
              <Reveal className="relative" delay={0.1}>
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] border border-white/10 shadow-[0_40px_80px_-40px_rgba(0,0,0,0.8)] sm:aspect-[5/4] lg:aspect-[4/5]">
                  <Image
                    src={hero.cover}
                    alt={pick(hero, 'title', locale)}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/10 to-transparent" />
                  <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/15 bg-night/60 p-3.5 backdrop-blur-md">
                    <p className="text-[0.72rem] font-black uppercase tracking-[0.18em] text-brass">{t(locale, 'featured')}</p>
                    <p className="mt-1 font-display text-sm font-extrabold leading-snug">{pick(hero, 'title', locale)}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[0.7rem] font-bold text-cream/70">
                      <MapPin size={11} className="text-brass" />
                      {hero.district} · {money(hero.price_monthly, locale)}
                    </p>
                  </div>
                </div>
                <div className="absolute -start-3 top-6 hidden rounded-2xl border border-white/15 bg-night/70 px-3 py-2 text-[0.72rem] font-black text-cream backdrop-blur-md sm:block">
                  3D · {locale === 'en' ? 'walkthrough' : 'جولة جوه الوحدة'}
                </div>
              </Reveal>
            ) : null}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <section className="mt-10">
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {cats.map((cat) => (
              <Link
                key={cat.id}
                href={`/explore?category=${cat.slug}`}
                className="shrink-0 rounded-full border border-ink/10 bg-shell px-4 py-2.5 text-sm font-bold text-ink-soft transition hover:border-ink hover:bg-ink hover:text-cream"
              >
                {locale === 'en' ? cat.name_en : cat.name_ar}
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-9">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <p className="eyebrow">{t(locale, 'featured_units')}</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
                {locale === 'en' ? 'Hand-picked this week' : 'مختارة الأسبوع ده'}
              </h2>
            </div>
            <Link href="/explore" className="hidden items-center gap-1.5 text-sm font-bold text-ink-soft hover:text-ink sm:flex">
              {t(locale, 'view_all')}
              <Arrow size={15} className="rtl:-scale-x-100" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.slice(0, 6).map((listing, i) => (
              <Reveal key={listing.id} delay={i * 0.06}>
                <ListingCard listing={listing} locale={locale} saved={saved.includes(listing.id)} priority={i === 0} />
              </Reveal>
            ))}
          </div>
          <Link href="/explore" className="btn btn-ghost mt-4 w-full sm:hidden">
            {t(locale, 'view_all')}
          </Link>
        </section>

        <section className="mt-14 overflow-hidden rounded-[2rem] bg-night p-5 text-cream sm:p-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow text-brass-soft">{t(locale, 'view_3d')}</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
                {locale === 'en' ? 'Walk the unit before you visit' : 'اتفرج على الشقة قبل ما تروح'}
              </h2>
              <p className="mt-2 max-w-xl text-sm text-cream/60">
                {locale === 'en'
                  ? 'Every unit ships with a real model of its layout: rooms, light, furniture and the balcony view.'
                  : 'كل وحدة معاها موديل حقيقي لتوزيعها: الغرف والنور والأثاث وفيو البلكونة.'}
              </p>
            </div>
            {hero ? (
              <Link href={`/listing/${hero.id}`} className="btn btn-brass btn-sm">
                {locale === 'en' ? 'Open the tour' : 'افتح الجولة'}
                <Arrow size={15} className="rtl:-scale-x-100" />
              </Link>
            ) : null}
          </div>
          <Tour3D
            locale={locale}
            labels={{
              living: t(locale, 'room_living'),
              kitchen: t(locale, 'room_kitchen'),
              bedroom: t(locale, 'room_bedroom'),
              balcony: t(locale, 'room_balcony'),
            }}
          />
        </section>

        <section id="how" className="mt-14 scroll-mt-24">
          <p className="eyebrow">{t(locale, 'how_it_works')}</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
            {locale === 'en' ? 'Three steps, no noise' : 'تلات خطوات، من غير دوشة'}
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {[
              ['01', 'step1_t', 'step1_d'],
              ['02', 'step2_t', 'step2_d'],
              ['03', 'step3_t', 'step3_d'],
            ].map(([num, title, body], i) => (
              <Reveal key={num} delay={i * 0.08}>
                <div className="card h-full p-5">
                  <span className="font-serif-display text-3xl text-brass">{num}</span>
                  <h3 className="mt-2 font-display text-base font-extrabold">{t(locale, title)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{t(locale, body)}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mt-12 overflow-hidden rounded-[2rem] bg-brass-soft/60 p-6 sm:p-9">
          <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
                {locale === 'en' ? 'A broker? This is your daily desk.' : 'سمسار؟ ده مكتبك اليومي.'}
              </h2>
              <p className="mt-2 max-w-xl text-sm text-ink-soft/80">
                {locale === 'en'
                  ? 'List a unit in two minutes, track views and requests, and get it in front of serious tenants.'
                  : 'انشر وحدة في دقيقتين، تابع المشاهدات والطلبات، وخلّيها توصل لمستأجرين جادين.'}
              </p>
            </div>
            <Link href="/signup" className="btn btn-primary">
              {t(locale, 'join_cta')}
              <Arrow size={16} className="rtl:-scale-x-100" />
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter locale={locale} />
      <PublicActionBar locale={locale} signedIn={!!user} />
    </div>
  );
}
