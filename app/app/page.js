import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft, ArrowRight, Building2, Eye, Inbox, Plus, ShieldAlert, Users, Heart, Sparkles, Clock,
} from 'lucide-react';
import StatCard from '@/components/StatCard';
import ListingCard from '@/components/ListingCard';
import StatusBadge from '@/components/StatusBadge';
import { ApproveReject } from '@/components/AdminControls';
import { currentUser } from '@/lib/auth';
import { t, pick, money, dateLabel } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import {
  adminStats, brokerStats, tenantStats, brokerListings, inquiriesForBroker,
  favouritesFor, featuredListings, pendingListings, openReports,
} from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function AppOverview() {
  const user = await currentUser();
  const locale = await getLocale();
  const Arrow = locale === 'en' ? ArrowRight : ArrowLeft;

  if (user.role === 'broker') {
    const [stats, listings, inquiries] = await Promise.all([
      brokerStats(user.id),
      brokerListings(user.id),
      inquiriesForBroker(user.id),
    ]);
    return (
      <div className="space-y-6">
        <header>
          <p className="eyebrow">{t(locale, 'overview')}</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
            {t(locale, 'dashboard_hi')}, {user.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm font-semibold text-muted">{t(locale, 'broker_overview_sub')}</p>
        </header>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label={t(locale, 'published')} value={stats.published} icon={Building2} />
          <StatCard label={t(locale, 'pending')} value={stats.pending} icon={Clock} />
          <StatCard label={t(locale, 'views')} value={stats.views} icon={Eye} />
          <StatCard label={t(locale, 'inquiries')} value={stats.inquiries} hint={`${stats.new_inquiries} ${t(locale, 'new_badge')}`} icon={Inbox} />
        </div>

        <div className="flex gap-2">
          <Link href="/app/listings/new" className="btn btn-primary flex-1 sm:flex-none">
            <Plus size={16} />
            {t(locale, 'add_listing')}
          </Link>
          <Link href="/app/listings" className="btn btn-ghost flex-1 sm:flex-none">
            {t(locale, 'my_listings')}
            <Arrow size={15} className="rtl:-scale-x-100" />
          </Link>
        </div>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold">{t(locale, 'recent_inquiries')}</h2>
            <Link href="/app/inbox" className="text-xs font-bold text-muted hover:text-ink">{t(locale, 'inbox')}</Link>
          </div>
          {inquiries.length === 0 ? (
            <p className="card p-5 text-sm font-semibold text-muted">{t(locale, 'no_inquiries')}</p>
          ) : (
            <div className="space-y-2">
              {inquiries.slice(0, 3).map((inquiry) => (
                <div key={inquiry.id} className="card flex items-center gap-3 p-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sand text-sm font-black">
                    {inquiry.name?.slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">{inquiry.name}</p>
                    <p className="truncate text-[0.7rem] font-semibold text-muted">{pick(inquiry, 'title', locale)}</p>
                  </div>
                  <StatusBadge status={inquiry.status} locale={locale} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold">{t(locale, 'your_units')}</h2>
            <Link href="/app/listings" className="text-xs font-bold text-muted hover:text-ink">{t(locale, 'view_all')}</Link>
          </div>
          {listings.length === 0 ? (
            <div className="card grid place-items-center gap-2 p-8 text-center">
              <p className="text-sm font-bold text-muted">{t(locale, 'no_listings')}</p>
              <Link href="/app/listings/new" className="btn btn-brass btn-sm">{t(locale, 'empty_dashboard')}</Link>
            </div>
          ) : (
            <div className="space-y-2">
              {listings.slice(0, 4).map((listing) => (
                <Link key={listing.id} href={`/app/listings/${listing.id}`} className="card flex items-center gap-3 p-2.5 transition hover:shadow-md">
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl">
                    <Image src={listing.cover} alt="" fill sizes="80px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">{pick(listing, 'title', locale)}</p>
                    <p className="text-[0.7rem] font-semibold text-muted">
                      {listing.district} · {money(listing.price_monthly, locale)}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusBadge status={listing.status} locale={locale} />
                      <span className="text-[0.72rem] font-semibold text-muted">{listing.views} {t(locale, 'views_count')}</span>
                    </div>
                  </div>
                  <Arrow size={15} className="shrink-0 text-muted rtl:-scale-x-100" />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (user.role === 'admin') {
    const [stats, queue, reports] = await Promise.all([adminStats(), pendingListings(), openReports()]);
    return (
      <div className="space-y-6">
        <header>
          <p className="eyebrow">{t(locale, 'admin_role')}</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{t(locale, 'overview')}</h1>
          <p className="mt-1 text-sm font-semibold text-muted">{t(locale, 'admin_overview_sub')}</p>
        </header>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label={t(locale, 'pending')} value={stats.pending} icon={Clock} tone="dark" />
          <StatCard label={t(locale, 'total_brokers')} value={stats.brokers} icon={Users} />
          <StatCard label={t(locale, 'total_listings')} value={stats.total} icon={Building2} />
          <StatCard label={t(locale, 'admin_reports')} value={stats.reports} icon={ShieldAlert} />
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/app/admin" className="btn btn-primary btn-sm">
            {t(locale, 'admin_queue')}
            <Arrow size={15} className="rtl:-scale-x-100" />
          </Link>
          <Link href="/app/admin/brokers" className="btn btn-ghost btn-sm">{t(locale, 'admin_brokers')}</Link>
          <Link href="/app/admin/categories" className="btn btn-ghost btn-sm">{t(locale, 'admin_categories')}</Link>
        </div>

        <section>
          <h2 className="mb-3 font-display text-lg font-extrabold">
            {t(locale, 'admin_queue')} · {queue.length}
          </h2>
          {queue.length === 0 ? (
            <p className="card p-5 text-sm font-semibold text-muted">{locale === 'en' ? 'Queue is clear.' : 'الطابور فاضي.'}</p>
          ) : (
            <div className="space-y-3">
              {queue.slice(0, 3).map((listing) => (
                <div key={listing.id} className="card overflow-hidden">
                  <div className="flex gap-3 p-3">
                    <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl">
                      <Image src={listing.cover} alt="" fill sizes="96px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold">{pick(listing, 'title', locale)}</p>
                      <p className="text-[0.7rem] font-semibold text-muted">
                        {listing.broker_name} · {listing.district} · {money(listing.price_monthly, locale)}
                      </p>
                      <p className="mt-0.5 text-[0.72rem] font-semibold text-muted">{dateLabel(listing.created_at, locale)}</p>
                    </div>
                  </div>
                  <div className="border-t hairline p-3">
                    <ApproveReject listingId={listing.id} locale={locale} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {reports.length ? (
          <section>
            <h2 className="mb-2 font-display text-lg font-extrabold">{t(locale, 'reports_title')}</h2>
            <div className="space-y-2">
              {reports.slice(0, 3).map((report) => (
                <div key={report.id} className="card p-3">
                  <p className="text-sm font-extrabold">{pick(report, 'title', locale)}</p>
                  <p className="mt-1 text-xs font-semibold text-muted">{report.reason}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    );
  }

  const [stats, saved, featured] = await Promise.all([
    tenantStats(user.id),
    favouritesFor(user.id),
    featuredListings(3),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">{t(locale, 'overview')}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
          {t(locale, 'dashboard_hi')}, {user.name.split(' ')[0]}
        </h1>
        <p className="mt-1 text-sm font-semibold text-muted">{t(locale, 'tenant_overview_sub')}</p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label={t(locale, 'favourites')} value={stats.favourites} icon={Heart} />
        <StatCard label={t(locale, 'inquiries')} value={stats.inquiries} icon={Inbox} />
      </div>

      <div className="flex gap-2">
        <Link href="/explore" className="btn btn-primary flex-1">
          {t(locale, 'browse_cta')}
          <Arrow size={15} className="rtl:-scale-x-100" />
        </Link>
        <Link href="/app/saved" className="btn btn-ghost flex-1">{t(locale, 'saved_items')}</Link>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold">{t(locale, 'saved_items')}</h2>
          <Link href="/app/saved" className="text-xs font-bold text-muted hover:text-ink">{t(locale, 'view_all')}</Link>
        </div>
        {saved.length === 0 ? (
          <div className="card grid place-items-center gap-2 p-8 text-center">
            <Sparkles size={20} className="text-brass" />
            <p className="text-sm font-bold text-muted">{t(locale, 'no_saved')}</p>
            <Link href="/explore" className="btn btn-brass btn-sm">{t(locale, 'browse_cta')}</Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {saved.slice(0, 2).map((listing) => (
              <ListingCard key={listing.id} listing={listing} locale={locale} saved />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-extrabold">{t(locale, 'featured_units')}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((listing) => (
            <ListingCard key={listing.id} listing={listing} locale={locale} saved={false} />
          ))}
        </div>
      </section>
    </div>
  );
}
