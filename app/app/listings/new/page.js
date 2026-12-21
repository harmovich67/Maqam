import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import ListingForm from '@/components/ListingForm';
import { t } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { categories } from '@/lib/queries';
import { GALLERY } from '@/lib/gallery';

export const dynamic = 'force-dynamic';

export default async function NewListingPage() {
  const locale = await getLocale();
  const cats = await categories();
  const Arrow = locale === 'en' ? ArrowRight : ArrowLeft;

  return (
    <div className="space-y-4">
      <Link href="/app/listings" className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink">
        <Arrow size={14} className="rtl:-scale-x-100" />
        {t(locale, 'my_listings')}
      </Link>
      <header>
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{t(locale, 'new_listing')}</h1>
        <p className="mt-1 text-sm font-semibold text-muted">{t(locale, 'publish_note')}</p>
      </header>
      <ListingForm locale={locale} categories={cats} gallery={GALLERY} />
    </div>
  );
}
