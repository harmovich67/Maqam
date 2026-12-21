import Link from 'next/link';
import Image from 'next/image';
import { Plus, Eye, Pencil } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { DeleteListing, ApproveReject } from '@/components/AdminControls';
import { MarkRentedButton } from '@/components/BillingControls';
import { commissionFor } from '@/lib/billing';
import { currentUser } from '@/lib/auth';
import { t, pick, money, dateLabel } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { brokerListings, allListings } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function ListingsPage() {
  const user = await currentUser();
  const locale = await getLocale();
  const isAdmin = user.role === 'admin';
  const listings = isAdmin ? await allListings() : await brokerListings(user.id);

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-3">
        <div>
          <p className="eyebrow">{t(locale, 'app')}</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
            {isAdmin ? t(locale, 'total_listings') : t(locale, 'my_listings')}
          </h1>
          <p className="mt-1 text-sm font-semibold text-muted">{listings.length} {t(locale, 'total_listings')}</p>
        </div>
        <Link href="/app/listings/new" className="btn btn-primary btn-sm shrink-0">
          <Plus size={15} />
          {t(locale, 'add_listing')}
        </Link>
      </header>

      {listings.length === 0 ? (
        <div className="card grid place-items-center gap-3 p-10 text-center">
          <p className="text-sm font-bold text-muted">{t(locale, 'no_listings')}</p>
          <Link href="/app/listings/new" className="btn btn-brass btn-sm">{t(locale, 'empty_dashboard')}</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {listings.map((listing) => (
            <div key={listing.id} className="card overflow-hidden">
              <div className="flex gap-3 p-3">
                <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl">
                  <Image src={listing.cover} alt="" fill sizes="112px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-extrabold leading-snug">{pick(listing, 'title', locale)}</p>
                    <StatusBadge status={listing.status} locale={locale} />
                  </div>
                  <p className="mt-1 text-[0.72rem] font-semibold text-muted">
                    {listing.district} · {listing.city} · {money(listing.price_monthly, locale)}
                  </p>
                  <p className="mt-0.5 text-[0.72rem] font-semibold text-muted">
                    {isAdmin ? `${listing.broker_name} · ` : ''}{dateLabel(listing.created_at, locale)}
                  </p>
                  <div className="mt-2 flex items-center gap-3 text-[0.7rem] font-bold">
                    <span className="flex items-center gap-1 text-muted"><Eye size={12} />{listing.views}</span>
                    <Link href={`/app/listings/${listing.id}`} className="flex items-center gap-1 text-ink-soft hover:text-ink">
                      <Pencil size={12} />
                      {t(locale, 'edit')}
                    </Link>
                    <DeleteListing id={listing.id} locale={locale} />
                    {listing.status !== 'rented' && listing.status !== 'pending' ? (
                      <MarkRentedButton listingId={listing.id} locale={locale} />
                    ) : listing.status === 'rented' ? (
                      <MarkRentedButton listingId={listing.id} locale={locale} done />
                    ) : null}
                  </div>
                  {!isAdmin ? (
                    <p className="mt-1.5 text-[0.72rem] font-bold text-muted">
                      {locale === 'en' ? 'Riwaq commission at close: ' : 'عمولة رواق عند الإغلاق: '}
                      <span className="text-ink">{money(commissionFor(listing.price_monthly), locale)}</span>
                    </p>
                  ) : null}
                </div>
              </div>
              {isAdmin && listing.status === 'pending' ? (
                <div className="border-t hairline p-3">
                  <ApproveReject listingId={listing.id} locale={locale} />
                </div>
              ) : null}
              {listing.status === 'rejected' && listing.reject_reason ? (
                <p className="border-t hairline px-3 py-2 text-[0.7rem] font-semibold text-clay">
                  {t(locale, 'rejected_reason')}: {listing.reject_reason}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
