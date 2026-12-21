import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import LiveRoom from '@/components/LiveRoom';
import { currentUser } from '@/lib/auth';
import { t, pick } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { get } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata = { robots: { index: false, follow: false } };

export default async function LiveTourPage({ params }) {
  const { id } = await params;
  const locale = await getLocale();
  const user = await currentUser();
  if (!user) redirect('/login');

  const tour = await get(`SELECT * FROM live_tours WHERE id = ?`, [Number(id)]);
  if (!tour) notFound();

  const listing = await get(`SELECT id, title_ar, title_en FROM listings WHERE id = ?`, [tour.listing_id]);
  const broker = await get(`SELECT name FROM users WHERE id = ?`, [tour.broker_id]);
  const tenant = tour.tenant_id ? await get(`SELECT name FROM users WHERE id = ?`, [tour.tenant_id]) : null;

  const isBroker = user.id === tour.broker_id || user.role === 'admin';
  const isTenant = user.id === tour.tenant_id;
  const openRoom = tour.tenant_id === null;
  if (!isBroker && !isTenant && !openRoom) {
    return (
      <div className="grid min-h-dvh place-items-center bg-cream px-6 text-center">
        <div className="space-y-3">
          <p className="text-sm font-bold text-ink">
            {locale === 'en' ? 'This room belongs to another tenant.' : 'الجلسة دي لمستأجر تاني.'}
          </p>
          <Link href="/app" className="btn btn-primary btn-sm">{t(locale, 'open_app')}</Link>
        </div>
      </div>
    );
  }

  if (tour.status === 'declined' || tour.status === 'cancelled') {
    return (
      <div className="grid min-h-dvh place-items-center bg-cream px-6 text-center">
        <div className="space-y-3">
          <p className="text-sm font-bold text-ink">
            {tour.status === 'declined'
              ? locale === 'en' ? 'The broker declined this tour.' : 'السمسار اعتذر عن الجولة دي.'
              : locale === 'en' ? 'This request was cancelled.' : 'الطلب ده اتلغى.'}
          </p>
          <Link href="/app/inbox" className="btn btn-ghost btn-sm">{t(locale, 'inbox')}</Link>
        </div>
      </div>
    );
  }

  return (
    <LiveRoom
      tourId={tour.id}
      role={isBroker ? 'broker' : 'tenant'}
      locale={locale}
      title={pick(listing || {}, 'title', locale) || t(locale, 'live_tour')}
      peerName={isBroker ? tenant?.name || tour.name : broker?.name || t(locale, 'broker')}
    />
  );
}
