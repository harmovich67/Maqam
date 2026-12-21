import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import ListingForm from '@/components/ListingForm';
import StatusBadge from '@/components/StatusBadge';
import { currentUser } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { getListing, categories } from '@/lib/queries';
import { GALLERY } from '@/lib/gallery';

export const dynamic = 'force-dynamic';

export default async function EditListingPage({ params }) {
  const { id } = await params;
  const user = await currentUser();
  const locale = await getLocale();
  const listing = await getListing(Number(id));
  if (!listing) notFound();
  if (user.role !== 'admin' && listing.broker_id !== user.id) redirect('/app/listings');
  const cats = await categories();
  const Arrow = locale === 'en' ? ArrowRight : ArrowLeft;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link href="/app/listings" className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink">
          <Arrow size={14} className="rtl:-scale-x-100" />
          {t(locale, 'my_listings')}
        </Link>
        <Link href={`/listing/${listing.id}`} className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-soft">
          {locale === 'en' ? 'View public page' : 'شوف الصفحة'}
          <ExternalLink size={13} />
        </Link>
      </div>
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-display text-xl font-extrabold sm:text-2xl">{t(locale, 'edit')}</h1>
        <StatusBadge status={listing.status} locale={locale} />
      </header>
      <ListingForm
        locale={locale}
        categories={cats}
        gallery={GALLERY}
        listing={listing}
        selected={listing.photos.map((p) => ({ url: p.url, thumb: p.thumb || p.url }))}
      />
    </div>
  );
}
