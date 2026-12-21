import Link from 'next/link';
import { Heart } from 'lucide-react';
import ListingCard from '@/components/ListingCard';
import { currentUser } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { favouritesFor } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function SavedPage() {
  const user = await currentUser();
  const locale = await getLocale();
  const saved = await favouritesFor(user.id);

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">{t(locale, 'app')}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{t(locale, 'saved_items')}</h1>
        <p className="mt-1 text-sm font-semibold text-muted">{saved.length} {t(locale, 'results')}</p>
      </header>

      {saved.length === 0 ? (
        <div className="card grid place-items-center gap-3 p-10 text-center">
          <Heart size={22} className="text-brass" />
          <p className="text-sm font-bold text-muted">{t(locale, 'no_saved')}</p>
          <Link href="/explore" className="btn btn-brass btn-sm">{t(locale, 'browse_cta')}</Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {saved.map((listing) => (
            <ListingCard key={listing.id} listing={listing} locale={locale} saved />
          ))}
        </div>
      )}
    </div>
  );
}
