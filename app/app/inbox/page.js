import Link from 'next/link';
import Image from 'next/image';
import { Inbox, Phone, MessageCircle } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { InquiryStatus } from '@/components/AdminControls';
import { BrokerLiveTourControls, TenantLiveTourControls } from '@/components/LiveTourControls';
import { currentUser } from '@/lib/auth';
import { t, pick, money, dateLabel } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { inquiriesForBroker, inquiriesForTenant, liveToursForBroker, liveToursForTenant, allLiveTours } from '@/lib/queries';
import { all } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function InboxPage() {
  const user = await currentUser();
  const locale = await getLocale();

  if (user.role === 'tenant') {
    const [items, tours] = await Promise.all([inquiriesForTenant(user.id), liveToursForTenant(user.id)]);
    return (
      <div className="space-y-5 pb-24 lg:pb-0">
        <header>
          <p className="eyebrow">{t(locale, 'app')}</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{t(locale, 'inbox')}</h1>
          <p className="mt-1 text-sm font-semibold text-muted">
            {locale === 'en' ? 'Your viewing requests' : 'طلبات المعاينة بتاعتك'}
          </p>
        </header>

        {tours.length ? (
          <section className="space-y-2">
            <h2 className="font-display text-base font-extrabold">{t(locale, 'live_tours')}</h2>
            {tours.map((tour) => (
              <div key={tour.id} className="card p-3">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/listing/${tour.listing_id}`} className="text-sm font-extrabold hover:underline">
                    {pick(tour, 'title', locale)}
                  </Link>
                  <StatusBadge status={tour.status} locale={locale} />
                </div>
                <p className="mt-0.5 text-[0.7rem] font-semibold text-muted">
                  {tour.broker_name} · {tour.mode === 'now' ? (locale === 'en' ? 'requested now' : 'طلب دلوقتي') : dateLabel(tour.scheduled_at, locale)}
                </p>
                <div className="mt-2">
                  <TenantLiveTourControls id={tour.id} status={tour.status} joinUrl={tour.join_url} locale={locale} />
                </div>
              </div>
            ))}
          </section>
        ) : null}

        {items.length === 0 ? (
          <div className="card grid place-items-center gap-3 p-10 text-center">
            <Inbox size={22} className="text-brass" />
            <p className="text-sm font-bold text-muted">{t(locale, 'no_inquiries')}</p>
            <Link href="/explore" className="btn btn-brass btn-sm">{t(locale, 'browse_cta')}</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="card p-3">
                <div className="flex gap-3">
                  <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl">
                    <Image src={item.cover} alt="" fill sizes="96px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/listing/${item.listing_id}`} className="text-sm font-extrabold leading-snug hover:underline">
                        {pick(item, 'title', locale)}
                      </Link>
                      <StatusBadge status={item.status} locale={locale} />
                    </div>
                    <p className="mt-0.5 text-[0.7rem] font-semibold text-muted">
                      {item.broker_name} · {dateLabel(item.created_at, locale)}
                    </p>
                    {item.message ? (
                      <p className="mt-1 line-clamp-2 text-[0.72rem] font-semibold text-ink-soft/80">{item.message}</p>
                    ) : null}
                    {item.broker_phone ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <a href={`tel:${item.broker_phone}`} className="btn btn-ghost btn-sm" dir="ltr">
                          <Phone size={12} />
                          {item.broker_phone}
                        </a>
                        <a
                          href={`https://wa.me/${item.broker_phone.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-ghost btn-sm shrink-0"
                        >
                          <MessageCircle size={12} />
                          {t(locale, 'contact_whatsapp')}
                        </a>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const tours = user.role === 'admin' ? await allLiveTours() : await liveToursForBroker(user.id);

  const items =
    user.role === 'admin'
      ? await all(
          `SELECT i.*, l.title_ar, l.title_en, l.cover, u.name AS tenant_name, b.name AS broker_name
           FROM inquiries i JOIN listings l ON l.id = i.listing_id
           LEFT JOIN users u ON u.id = i.tenant_id LEFT JOIN users b ON b.id = i.broker_id
           ORDER BY i.created_at DESC LIMIT 60`
        )
      : await inquiriesForBroker(user.id);

  return (
    <div className="space-y-5 pb-24 lg:pb-0">
      <header>
        <p className="eyebrow">{t(locale, 'app')}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{t(locale, 'inbox')}</h1>
        <p className="mt-1 text-sm font-semibold text-muted">{items.length} {t(locale, 'inquiries')}</p>
      </header>

      {tours.length ? (
        <section className="space-y-2">
          <h2 className="font-display text-base font-extrabold">{t(locale, 'live_tours')}</h2>
          {tours.map((tour) => (
            <div key={tour.id} className="card p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold">{tour.name}</p>
                  <p className="truncate text-[0.7rem] font-semibold text-muted">
                    {pick(tour, 'title', locale)} · {tour.district}
                  </p>
                  <p className="mt-0.5 text-[0.72rem] font-bold text-ink-soft">
                    {tour.mode === 'now'
                      ? (locale === 'en' ? 'Wants it now' : 'عايزها دلوقتي')
                      : `${dateLabel(tour.scheduled_at, locale)}`}
                  </p>
                  <p className="text-[0.72rem] font-semibold text-muted" dir="ltr">{tour.phone}</p>
                </div>
                <StatusBadge status={tour.status} locale={locale} />
              </div>
              {tour.note ? <p className="mt-1.5 rounded-xl bg-sand/60 px-3 py-2 text-[0.72rem] font-semibold text-ink-soft">{tour.note}</p> : null}
              <div className="mt-2">
                <BrokerLiveTourControls id={tour.id} status={tour.status} joinUrl={tour.join_url} locale={locale} />
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {items.length === 0 ? (
        <div className="card grid place-items-center gap-3 p-10 text-center">
          <Inbox size={22} className="text-brass" />
          <p className="text-sm font-bold text-muted">{t(locale, 'no_inquiries')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold">{item.name}</p>
                  <p className="text-[0.7rem] font-semibold text-muted" dir="ltr">{item.phone}</p>
                </div>
                <StatusBadge status={item.status} locale={locale} />
              </div>
              <p className="mt-2 rounded-xl bg-sand/60 px-3 py-2 text-[0.75rem] font-semibold text-ink-soft">
                {item.message || (locale === 'en' ? 'No message.' : 'مفيش رسالة.')}
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <Link href={`/listing/${item.listing_id}`} className="text-[0.7rem] font-bold text-muted hover:text-ink">
                  {pick(item, 'title', locale)}
                </Link>
                <div className="flex items-center gap-2">
                  <a href={`https://wa.me/${String(item.phone).replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm shrink-0">
                    <MessageCircle size={12} />
                    {t(locale, 'contact_whatsapp')}
                  </a>
                  <InquiryStatus id={item.id} status={item.status} locale={locale} />
                </div>
              </div>
              <p className="mt-1 text-[0.72rem] font-semibold text-muted">{dateLabel(item.created_at, locale)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
