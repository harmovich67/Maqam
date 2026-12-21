import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft, ArrowRight, Bath, BedDouble, Building2, Check, Layers, MapPin,
  Maximize, MessageCircle, Phone, ShieldCheck, Sparkles, Sofa, CalendarDays, Box,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import ListingCtaBar from '@/components/ListingCtaBar';
import Gallery from '@/components/Gallery';
import Tour3D from '@/components/Tour3D';
import InquiryForm from '@/components/InquiryForm';
import LiveTourRequest from '@/components/LiveTourRequest';
import ReportForm from '@/components/ReportForm';
import FavouriteButton from '@/components/FavouriteButton';
import { t, pick, money, dateLabel } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { getListing } from '@/lib/queries';
import { currentUser } from '@/lib/auth';
import { get, run } from '@/lib/db';
import { SITE_URL, absoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const locale = await getLocale();
  const listing = Number.isInteger(Number(id)) ? await getListing(Number(id)) : null;
  if (!listing || listing.status !== 'published') {
    return { title: locale === 'en' ? 'Listing' : 'إعلان', robots: { index: false, follow: false } };
  }

  const title = pick(listing, 'title', locale);
  const place = [listing.district, listing.city].filter(Boolean).join(' · ');
  const facts =
    locale === 'en'
      ? `${listing.rooms} bed · ${listing.bathrooms} bath · ${listing.area_m2} m² · ${money(listing.price_monthly, 'en')}/month`
      : `${listing.rooms} غرف · ${listing.bathrooms} حمام · ${listing.area_m2} م² · ${money(listing.price_monthly, 'ar')} شهريًا`;
  const body = String(pick(listing, 'description', locale)).replace(/\s+/g, ' ').trim().slice(0, 150);
  const description = [place, facts, body].filter(Boolean).join(' — ').slice(0, 300);
  const cover = listing.photos?.[0]?.url || listing.cover;
  const image = cover ? absoluteUrl(cover) : absoluteUrl('/og.png');

  return {
    title,
    description,
    alternates: { canonical: `/listing/${listing.id}` },
    openGraph: {
      type: 'website',
      url: `/listing/${listing.id}`,
      title,
      description,
      images: [{ url: image, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function ListingPage({ params }) {
  const { id } = await params;
  const locale = await getLocale();
  const listing = await getListing(Number(id));
  if (!listing) notFound();

  const user = await currentUser();
  const saved = user
    ? await get(`SELECT id FROM favourites WHERE user_id = ? AND listing_id = ?`, [user.id, listing.id])
    : null;

  try {
    await run(`UPDATE listings SET views = views + 1 WHERE id = ?`, [listing.id]);
  } catch {
    /* view counting must never break the page */
  }

  const amenities = JSON.parse(listing.amenities || '[]');
  const Arrow = locale === 'en' ? ArrowRight : ArrowLeft;
  const isOwner = user && (user.id === listing.broker_id || user.role === 'admin');
  const canSee = listing.status === 'published' || isOwner;

  if (!canSee) notFound();

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Apartment',
    name: pick(listing, 'title', locale),
    description: pick(listing, 'description', locale),
    url: `${SITE_URL}/listing/${listing.id}`,
    image: (listing.photos || []).slice(0, 6).map((photo) => absoluteUrl(photo.url)),
    numberOfRooms: listing.rooms,
    numberOfBathroomsTotal: listing.bathrooms,
    floorSize: { '@type': 'QuantitativeValue', value: listing.area_m2, unitCode: 'MTK' },
    address: { '@type': 'PostalAddress', addressLocality: listing.city, addressRegion: listing.district, addressCountry: 'EG' },
    offers: {
      '@type': 'Offer',
      price: listing.price_monthly,
      priceCurrency: 'EGP',
      availability: 'https://schema.org/InStock',
      priceSpecification: { '@type': 'UnitPriceSpecification', price: listing.price_monthly, priceCurrency: 'EGP', unitText: 'MON' },
    },
  };

  const facts = [
    { icon: BedDouble, label: `${listing.rooms} ${t(locale, 'rooms_count')}` },
    { icon: Bath, label: `${listing.bathrooms} ${t(locale, 'baths')}` },
    { icon: Maximize, label: `${listing.area_m2} ${t(locale, 'm2')}` },
    { icon: Layers, label: `${t(locale, 'floor')} ${listing.floor}/${listing.total_floors}` },
    { icon: Sofa, label: listing.furnished ? t(locale, 'furnished') : locale === 'en' ? 'Unfurnished' : 'غير مفروشة' },
    { icon: Building2, label: locale === 'en' ? listing.category_en : listing.category_ar },
  ];

  return (
    <div className="min-h-dvh bg-cream pb-24 lg:pb-0">
      {listing.status === 'published' ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }}
        />
      ) : null}
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-4 sm:px-6 lg:pb-10">
        <Link href="/explore" className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink">
          <Arrow size={14} className="rtl:-scale-x-100" />
          {t(locale, 'explore')}
        </Link>

        <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
          <div>
            <div className="relative">
              <Gallery photos={listing.photos} title={pick(listing, 'title', locale)} />
              <div className="absolute end-4 top-4 z-10">
                <FavouriteButton listingId={listing.id} initial={Boolean(saved)} label={t(locale, 'save')} />
              </div>
            </div>

            <div className="mt-6">
              <div className="flex flex-wrap items-center gap-2">
                {listing.status !== 'published' ? (
                  <span className="pill bg-[#f7ecd2] text-[#7a5a15]">{t(locale, listing.status)}</span>
                ) : null}
                {listing.featured ? <span className="pill bg-brass text-night">{t(locale, 'featured')}</span> : null}
                <span className="pill">{locale === 'en' ? listing.category_en : listing.category_ar}</span>
                <span className="pill">
                  <CalendarDays size={12} />
                  {dateLabel(listing.available_from, locale)}
                </span>
              </div>

              <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-4xl">
                {pick(listing, 'title', locale)}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-muted">
                <MapPin size={15} className="text-brass" />
                {listing.address || `${listing.district} · ${listing.city}`}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {facts.map((fact) => (
                  <div key={fact.label} className="flex items-center gap-2 rounded-2xl border border-ink/8 bg-shell px-3 py-2.5">
                    <fact.icon size={15} className="text-brass" />
                    <span className="text-xs font-bold text-ink-soft">{fact.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <section className="mt-7">
              <h2 className="font-display text-lg font-extrabold">{t(locale, 'about')}</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft/85">
                {pick(listing, 'description', locale)}
              </p>
            </section>

            <section className="mt-7">
              <h2 className="font-display text-lg font-extrabold">{t(locale, 'amenities')}</h2>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {amenities.map((amenity) => (
                  <div key={amenity} className="flex items-center gap-2 rounded-xl bg-shell px-3 py-2 text-xs font-bold text-ink-soft">
                    <Check size={13} className="text-brass" />
                    {t(locale, `amen_${amenity}`)}
                  </div>
                ))}
              </div>
            </section>

            {listing.video_url ? (
              <section className="mt-7">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="font-display text-lg font-extrabold">
                    {locale === 'en' ? 'A real look at the unit' : 'الوحدة على الطبيعة'}
                  </h2>
                  <span className="rounded-full bg-clay/10 px-2.5 py-1 text-[0.72rem] font-black text-clay">
                    {locale === 'en' ? 'live 30s clip' : 'فيديو ٣٠ ثانية'}
                  </span>
                </div>
                <div className="overflow-hidden rounded-[1.8rem] bg-night ring-1 ring-ink/10">
                  <video
                    src={listing.video_url}
                    controls
                    playsInline
                    preload="metadata"
                    poster={listing.cover}
                    className="aspect-video w-full"
                  />
                </div>
              </section>
            ) : null}

            <section className="mt-7">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display text-lg font-extrabold">{t(locale, 'view_3d')}</h2>
                <span className="flex items-center gap-1 text-[0.72rem] font-bold text-muted">
                  <Box size={12} />
                  {locale === 'en' ? 'real-time 3D' : 'ثلاثي الأبعاد'}
                </span>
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

            <section className="mt-7 card overflow-hidden p-5">
              <h2 className="font-display text-lg font-extrabold">{t(locale, 'location')}</h2>
              <p className="mt-1 text-sm font-semibold text-muted">{listing.address}</p>
              <div className="relative mt-3 h-40 overflow-hidden rounded-2xl bg-[#e7e0d1]">
                <div className="absolute inset-0 opacity-70" style={{ backgroundImage: 'radial-gradient(circle at 30% 40%, #d8cdb6 0 18%, transparent 19%), radial-gradient(circle at 70% 60%, #d8cdb6 0 22%, transparent 23%), linear-gradient(115deg, transparent 46%, #cfc4ad 47% 49%, transparent 50%), linear-gradient(25deg, transparent 60%, #cfc4ad 61% 63%, transparent 64%)' }} />
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-clay text-white shadow-lg">
                    <MapPin size={18} />
                  </span>
                </div>
                <span className="absolute bottom-2 start-2 rounded-full bg-white/85 px-2.5 py-1 text-[0.72rem] font-bold text-ink-soft">
                  {listing.district} · {listing.city}
                </span>
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-24 lg:h-fit">
            <div className="card p-5">
              <div className="flex items-end justify-between">
                <div>
                  <p className="eyebrow">{t(locale, 'price')}</p>
                  <p className="mt-1 font-display text-3xl font-extrabold">
                    {money(listing.price_monthly, locale)}
                    <span className="ms-1 text-xs font-bold text-muted">{t(locale, 'per_month')}</span>
                  </p>
                </div>
                <span className="pill">
                  {listing.views} {t(locale, 'views_count')}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-sand/60 p-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-sm font-black text-cream">
                  {listing.broker_name?.slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-sm font-extrabold">
                    {listing.broker_name}
                    {listing.broker_verified ? <ShieldCheck size={14} className="text-brass" /> : null}
                  </p>
                  <p className="truncate text-[0.7rem] font-semibold text-muted">
                    {listing.broker_company || t(locale, 'broker')}
                  </p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <a
                  href={`tel:${listing.broker_phone || ''}`}
                  className="btn btn-ghost btn-sm"
                  dir="ltr"
                >
                  <Phone size={14} />
                  {listing.broker_phone || '—'}
                </a>
                <a
                  href={`https://wa.me/${(listing.broker_phone || '').replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  <MessageCircle size={14} />
                  {t(locale, 'contact_whatsapp')}
                </a>
              </div>

              <div id="contact" className="mt-5 border-t hairline pt-4">
                <h2 className="mb-3 flex items-center gap-1.5 font-display text-base font-extrabold">
                  <Sparkles size={15} className="text-brass" />
                  {t(locale, 'contact')}
                </h2>
                <InquiryForm
                  listingId={listing.id}
                  locale={locale}
                  defaults={{ name: user?.name || '', phone: user?.phone || '' }}
                />
              </div>

              <div className="mt-5 rounded-2xl border border-ink/10 bg-cream/70 p-4">
                <h2 className="mb-1 flex items-center gap-1.5 font-display text-base font-extrabold">
                  <span className="grid h-6 w-9 place-items-center rounded-full bg-clay/15 text-[0.55rem] font-black text-clay">LIVE</span>
                  {t(locale, 'live_tour')}
                </h2>
                <p className="mb-3 text-[0.7rem] font-semibold text-muted">
                  {locale === 'en' ? 'See the unit on a live call with the broker, now or at a time you pick.' : 'شوف الوحدة لايف مع السمسار، دلوقتي أو في ميعاد تحدده.'}
                </p>
                <LiveTourRequest listingId={listing.id} locale={locale} defaults={{ name: user?.name || '', phone: user?.phone || '' }} />
              </div>

              <div className="mt-4 flex items-center justify-between">
                <ReportForm listingId={listing.id} locale={locale} />
                {isOwner ? (
                  <Link href={`/app/listings/${listing.id}`} className="text-xs font-bold text-ink underline underline-offset-4">
                    {t(locale, 'edit')}
                  </Link>
                ) : null}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <ListingCtaBar
        locale={locale}
        title={pick(listing, 'title', locale)}
        price={money(listing.price_monthly, locale)}
        perMonth={t(locale, 'per_month')}
        label={t(locale, 'request_viewing')}
      />
    </div>
  );
}
