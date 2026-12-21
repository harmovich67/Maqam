import Link from 'next/link';
import { ShieldCheck, Phone } from 'lucide-react';
import { VerifyBroker } from '@/components/AdminControls';
import { SuspendBroker } from '@/components/BillingAdmin';
import { currentUser } from '@/lib/auth';
import { t, dateLabel } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { brokersList, duesByBroker, allPackageRequests } from '@/lib/queries';
import { money } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function AdminBrokersPage() {
  const user = await currentUser();
  const locale = await getLocale();
  if (user.role !== 'admin') {
    return <p className="card p-6 text-sm font-bold text-muted">{locale === 'en' ? 'Admins only.' : 'للأدمن بس.'}</p>;
  }
  const [brokers, dues, packages] = await Promise.all([brokersList(), duesByBroker(), allPackageRequests()]);
  const dueFor = (id) => dues.find((row) => row.id === id)?.due || 0;
  const packFor = (id) => packages.find((row) => row.broker_id === id && row.status === 'confirmed') || null;

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">{t(locale, 'admin_role')}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{t(locale, 'admin_brokers')}</h1>
        <p className="mt-1 text-sm font-semibold text-muted">{brokers.length} {t(locale, 'total_brokers')}</p>
      </header>

      <div className="space-y-3">
        {brokers.map((broker) => (
          <div key={broker.id} className="card p-4">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sand text-sm font-black">
                {broker.name?.slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-sm font-extrabold">
                  {broker.name}
                  {broker.verified ? <ShieldCheck size={14} className="text-brass" /> : null}
                </p>
                <p className="text-[0.7rem] font-semibold text-muted">{broker.company || '—'}</p>
                <p className="mt-1 flex items-center gap-1 text-[0.7rem] font-semibold text-muted" dir="ltr">
                  <Phone size={11} />
                  {broker.phone || '—'}
                </p>
                <p className="mt-0.5 text-[0.72rem] font-semibold text-muted">
                  {broker.listing_count} {t(locale, 'total_listings')} · {dateLabel(broker.created_at, locale)}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <VerifyBroker id={broker.id} verified={Boolean(broker.verified)} locale={locale} />
                <SuspendBroker id={broker.id} suspended={Boolean(broker.suspended)} locale={locale} />
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[0.72rem] font-bold">
              <span className={`rounded-full px-2 py-1 ${Number(dueFor(broker.id)) > 0 ? 'bg-[#f6e0da] text-[#8c3a25]' : 'bg-[#e4efe1] text-[#315b32]'}`}>
                {locale === 'en' ? 'due ' : 'مستحق '}{money(dueFor(broker.id), locale)}
              </span>
              <span className="rounded-full bg-sand px-2 py-1 text-ink-soft">
                {packFor(broker.id)
                  ? (locale === 'en' ? 'package: ' : 'باقة: ') + packFor(broker.id).package_key
                  : locale === 'en' ? 'no package' : 'بدون باقة'}
              </span>
              {broker.suspended ? (
                <span className="rounded-full bg-[#f6e0da] px-2 py-1 text-[#8c3a25]">{locale === 'en' ? 'suspended' : 'موقوف'}</span>
              ) : null}
            </div>
            {broker.bio ? <p className="mt-2 rounded-xl bg-sand/60 px-3 py-2 text-[0.72rem] font-semibold text-ink-soft">{broker.bio}</p> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
