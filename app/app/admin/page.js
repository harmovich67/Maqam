import Link from 'next/link';
import Image from 'next/image';
import StatusBadge from '@/components/StatusBadge';
import { ShieldAlert, Clock, CheckCircle2 } from 'lucide-react';
import { ApproveReject, ResolveReport } from '@/components/AdminControls';
import { BrokerLiveTourControls } from '@/components/LiveTourControls';
import { currentUser } from '@/lib/auth';
import { t, pick, money, dateLabel } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { pendingListings, openReports, allListings, allLiveTours } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await currentUser();
  const locale = await getLocale();
  if (user.role !== 'admin') {
    return <p className="card p-6 text-sm font-bold text-muted">{locale === 'en' ? 'Admins only.' : 'للأدمن بس.'}</p>;
  }
  const [queue, reports, all, tours] = await Promise.all([pendingListings(), openReports(), allListings(), allLiveTours()]);
  const published = all.filter((l) => l.status === 'published').length;

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">{t(locale, 'admin_role')}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{t(locale, 'admin_queue')}</h1>
        <p className="mt-1 text-sm font-semibold text-muted">{t(locale, 'review_note')}</p>
      </header>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-ink/8 bg-shell p-3 text-center">
          <Clock size={16} className="mx-auto text-brass" />
          <p className="mt-1 font-display text-xl font-extrabold">{queue.length}</p>
          <p className="text-[0.62rem] font-bold text-muted">{t(locale, 'pending')}</p>
        </div>
        <div className="rounded-2xl border border-ink/8 bg-shell p-3 text-center">
          <CheckCircle2 size={16} className="mx-auto text-brass" />
          <p className="mt-1 font-display text-xl font-extrabold">{published}</p>
          <p className="text-[0.62rem] font-bold text-muted">{t(locale, 'published')}</p>
        </div>
        <div className="rounded-2xl border border-ink/8 bg-shell p-3 text-center">
          <ShieldAlert size={16} className="mx-auto text-brass" />
          <p className="mt-1 font-display text-xl font-extrabold">{reports.length}</p>
          <p className="text-[0.62rem] font-bold text-muted">{t(locale, 'admin_reports')}</p>
        </div>
      </div>

      <section>
        <h2 className="mb-3 font-display text-lg font-extrabold">
          {t(locale, 'admin_queue')} · {queue.length}
        </h2>
        {queue.length === 0 ? (
          <p className="card p-5 text-sm font-semibold text-muted">
            {locale === 'en' ? 'Nothing waiting for review.' : 'مفيش حاجة مستنية المراجعة.'}
          </p>
        ) : (
          <div className="space-y-4">
            {queue.map((listing) => (
              <div key={listing.id} className="card overflow-hidden">
                <div className="grid grid-cols-2 gap-1">
                  {(listing.cover ? [listing.cover] : []).concat([]).map((src) => (
                    <div key={src} className="relative col-span-2 aspect-[16/9]">
                      <Image src={src} alt="" fill sizes="(max-width: 768px) 100vw, 640px" className="object-cover" />
                    </div>
                  ))}
                </div>
                <div className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/listing/${listing.id}`} className="text-sm font-extrabold leading-snug hover:underline">
                      {pick(listing, 'title', locale)}
                    </Link>
                    <span className="pill shrink-0">{locale === 'en' ? listing.category_en : listing.category_ar}</span>
                  </div>
                  <p className="text-[0.72rem] font-semibold text-muted">
                    {listing.broker_name} · {listing.district} · {listing.city}
                  </p>
                  <p className="text-[0.72rem] font-semibold text-muted">
                    {money(listing.price_monthly, locale)} · {listing.area_m2} {t(locale, 'm2')} · {listing.rooms} {t(locale, 'rooms_count')} · {dateLabel(listing.created_at, locale)}
                  </p>
                  <p className="line-clamp-2 text-[0.72rem] text-ink-soft/80">{pick(listing, 'description', locale)}</p>
                  <div className="pt-1">
                    <ApproveReject listingId={listing.id} locale={locale} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-extrabold">{t(locale, 'live_tours')} · {tours.length}</h2>
        {tours.length === 0 ? (
          <p className="card p-5 text-sm font-semibold text-muted">{locale === 'en' ? 'No live tour requests yet.' : 'مفيش طلبات لايف لسه.'}</p>
        ) : (
          <div className="space-y-2">
            {tours.slice(0, 8).map((tour) => (
              <div key={tour.id} className="card p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold">{tour.tenant_name || tour.name}</p>
                    <p className="truncate text-[0.7rem] font-semibold text-muted">
                      {pick(tour, 'title', locale)} · {tour.broker_name}
                    </p>
                    <p className="mt-0.5 text-[0.72rem] font-bold text-ink-soft">
                      {tour.mode === 'now' ? (locale === 'en' ? 'Now' : 'دلوقتي') : dateLabel(tour.scheduled_at, locale)}
                    </p>
                  </div>
                  <StatusBadge status={tour.status} locale={locale} />
                </div>
                <div className="mt-2">
                  <BrokerLiveTourControls id={tour.id} status={tour.status} joinUrl={tour.join_url} locale={locale} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-extrabold">{t(locale, 'reports_title')}</h2>
        {reports.length === 0 ? (
          <p className="card p-5 text-sm font-semibold text-muted">{t(locale, 'no_reports')}</p>
        ) : (
          <div className="space-y-2">
            {reports.map((report) => (
              <div key={report.id} className="card flex items-start justify-between gap-3 p-3">
                <div className="min-w-0">
                  <Link href={`/listing/${report.listing_id}`} className="text-sm font-extrabold hover:underline">
                    {pick(report, 'title', locale)}
                  </Link>
                  <p className="mt-1 text-xs font-semibold text-muted">{report.reason}</p>
                  <p className="mt-0.5 text-[0.72rem] font-semibold text-muted">
                    {report.reporter_name || '—'} · {dateLabel(report.created_at, locale)}
                  </p>
                </div>
                <ResolveReport id={report.id} locale={locale} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
