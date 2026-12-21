import Link from 'next/link';
import Image from 'next/image';
import { BedDouble, Bath, Maximize, MapPin } from 'lucide-react';
import FavouriteButton from './FavouriteButton';
import { money, pick, t } from '@/lib/i18n';

export default function ListingCard({ listing, locale, saved = false, priority = false }) {
  return (
    <Link
      href={`/listing/${listing.id}`}
      className="group relative block overflow-hidden rounded-[1.6rem] bg-shell ring-1 ring-ink/5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_-30px_rgba(20,21,15,0.45)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image
          src={listing.cover_thumb || listing.cover || '/photos/living-1.jpg'}
          alt={pick(listing, 'title', locale)}
          fill
          priority={priority}
          sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 30vw"
          className="object-cover transition duration-500 group-hover:scale-[1.04]"
          unoptimized={String(listing.cover_thumb || '').startsWith('/api/media')}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
        <div className="absolute start-3 top-3 flex gap-2">
          {listing.featured ? (
            <span className="rounded-full bg-brass px-2.5 py-1 text-[0.72rem] font-black text-night">
              {t(locale, 'featured')}
            </span>
          ) : null}
          {listing.status === 'pending' ? (
            <span className="rounded-full bg-night/80 px-2.5 py-1 text-[0.72rem] font-black text-cream">
              {t(locale, 'pending')}
            </span>
          ) : null}
        </div>
        <div className="absolute end-3 top-3">
          <FavouriteButton listingId={listing.id} initial={saved} label={t(locale, 'save')} />
        </div>
        <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
          <span className="rounded-full bg-white/95 px-3 py-1.5 text-sm font-extrabold text-ink shadow-sm">
            {money(listing.price_monthly, locale)}
            <span className="ms-0.5 text-[0.72rem] font-bold text-muted">{t(locale, 'per_month')}</span>
          </span>
          <span className="rounded-full bg-black/35 px-2.5 py-1 text-[0.72rem] font-bold text-white backdrop-blur">
            {listing.photo_count || 0} {t(locale, 'photos_count')}
          </span>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <h3 className="font-display text-[1.02rem] font-extrabold leading-snug text-ink">
          {pick(listing, 'title', locale)}
        </h3>
        <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
          <MapPin size={13} className="text-brass" />
          {listing.district} · {listing.city}
        </p>
        <div className="flex items-center gap-3 border-t hairline pt-3 text-xs font-bold text-ink-soft">
          <span className="flex items-center gap-1">
            <BedDouble size={14} className="text-muted" />
            {listing.rooms} {t(locale, 'rooms_count')}
          </span>
          <span className="flex items-center gap-1">
            <Bath size={14} className="text-muted" />
            {listing.bathrooms} {t(locale, 'baths')}
          </span>
          <span className="flex items-center gap-1">
            <Maximize size={14} className="text-muted" />
            {listing.area_m2} {t(locale, 'm2')}
          </span>
        </div>
      </div>
    </Link>
  );
}
