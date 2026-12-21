import Link from 'next/link';
import { Wallet, Package, Users } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { CommissionStatusControls, PackageStatusControls } from '@/components/BillingControls';
import { ReceiptReview, AdjustCommission, RevertRental } from '@/components/BillingAdmin';
import ReceiptThumb from '@/components/ReceiptThumb';
import { currentUser } from '@/lib/auth';
import { getLocale } from '@/lib/locale';
import { t, money, dateLabel, pick } from '@/lib/i18n';
import { allCommissionEntries, allPackageRequests, duesByBroker, allReceipts } from '@/lib/queries';
import { getBilling } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export default async function AdminBillingPage() {
  const user = await currentUser();
  const locale = await getLocale();
  const ar = locale !== 'en';
  if (user.role !== 'admin') {
    return <p className="card p-6 text-sm font-bold text-muted">{ar ? 'للأدمن بس.' : 'Admins only.'}</p>;
  }

  const [entries, requests, brokers, receipts, billing] = await Promise.all([
    allCommissionEntries(),
    allPackageRequests(),
    duesByBroker(),
    allReceipts(),
    getBilling(),
  ]);
  const PACKAGES = billing.packages;
  const PAYMENT = { handle: billing.instapay };
  const totalDue = entries.filter((entry) => entry.status === 'due').reduce((sum, entry) => sum + entry.amount, 0);

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">{t(locale, 'admin_role')}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{ar ? 'العمولات والباقات' : 'Commission & packages'}</h1>
        <p className="mt-1 text-sm font-semibold text-muted">
          {ar ? 'التحصيل على إنستاباي: ' : 'Collection via InstaPay: '}
          <span dir="ltr">{PAYMENT.handle}</span>
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-ink/8 bg-shell p-4">
          <p className="text-[0.72rem] font-bold text-muted">{ar ? 'مستحق على السماسرة' : 'Due from brokers'}</p>
          <p className="mt-1 font-display text-xl font-extrabold text-clay">{money(totalDue, locale)}</p>
        </div>
        <div className="rounded-2xl border border-ink/8 bg-shell p-4">
          <p className="text-[0.72rem] font-bold text-muted">{ar ? 'طلبات باقات' : 'Package requests'}</p>
          <p className="mt-1 font-display text-xl font-extrabold">
            {requests.filter((request) => request.status === 'requested').length}
          </p>
        </div>
      </div>

      <section>
        <h2 className="mb-2 flex items-center gap-1.5 font-display text-base font-extrabold">
          <Users size={15} className="text-brass" />
          {ar ? 'حساب كل سمسار' : 'Per broker'}
        </h2>
        <div className="space-y-2">
          {brokers.map((broker) => (
            <div key={broker.id} className="card flex items-center justify-between gap-2 p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold">{broker.name}</p>
                <p className="text-[0.72rem] font-semibold text-muted">{broker.company || '—'} · {broker.entries || 0} {ar ? 'مستحقة' : 'due'}</p>
              </div>
              <div className="text-end">
                <p className={`font-display text-base font-extrabold ${Number(broker.due) > 0 ? 'text-clay' : 'text-[#315b32]'}`}>
                  {money(broker.due, locale)}
                </p>
                <p className="text-[0.72rem] font-bold text-muted">{ar ? 'مستحق' : 'due'}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 flex items-center gap-1.5 font-display text-base font-extrabold">
          <Wallet size={15} className="text-brass" />
          {ar ? 'الإيصالات المرفوعة' : 'Receipts'}
        </h2>
        {receipts.length === 0 ? (
          <p className="card p-5 text-sm font-semibold text-muted">{ar ? 'مفيش إيصالات.' : 'No receipts yet.'}</p>
        ) : (
          <div className="space-y-2">
            {receipts.map((receipt) => (
              <div key={receipt.id} className="card space-y-2 p-3">
                <div className="flex items-start gap-3">
                  <ReceiptThumb
                    src={receipt.media_url}
                    locale={locale}
                    label={ar ? 'إيصال التحويل' : 'transfer receipt'}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold">{receipt.broker_name}</p>
                    <p className="line-clamp-2 text-[0.72rem] font-semibold text-muted">
                      {receipt.target_type === 'commission'
                        ? (ar ? 'عمولة · ' : 'commission · ') + (receipt.title_ar || '')
                        : (ar ? 'باقة · ' : 'package · ') + (receipt.package_key || '')}
                    </p>
                    <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-[0.75rem] font-bold">
                      <span>{money(receipt.amount, locale)}</span>
                      <span className="text-muted">·</span>
                      <span className="whitespace-nowrap">{dateLabel(receipt.created_at, locale)}</span>
                    </div>
                  </div>
                  <StatusBadge status={receipt.status === 'submitted' ? 'requested' : receipt.status === 'confirmed' ? 'paid' : 'rejected'} locale={locale} />
                </div>
                {receipt.reason ? <p className="rounded-lg bg-[#f6e0da] px-2 py-1 text-[0.72rem] font-bold text-[#8c3a25]">{receipt.reason}</p> : null}
                {receipt.status === 'submitted' ? <ReceiptReview id={receipt.id} locale={locale} /> : null}
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 flex items-center gap-1.5 font-display text-base font-extrabold">
          <Wallet size={15} className="text-brass" />
          {ar ? 'العمولات' : 'Commissions'}
        </h2>
        {entries.length === 0 ? (
          <p className="card p-5 text-sm font-semibold text-muted">{ar ? 'مفيش عمولات مسجلة.' : 'No commissions recorded.'}</p>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => (
              <div key={entry.id} className="card space-y-2 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold">{pick(entry, 'title', locale)}</p>
                    <p className="text-[0.72rem] font-semibold text-muted">
                      {entry.broker_name} · {ar ? 'إيجار ' : 'rent '}{money(entry.rent, locale)}
                    </p>
                    <p className="text-[0.72rem] font-bold text-muted">
                      <span className="whitespace-nowrap">{dateLabel(entry.created_at, locale)}</span>
                    </p>
                  </div>
                  <div className="shrink-0 whitespace-nowrap text-end">
                    <p className="font-display text-base font-extrabold">{money(entry.amount, locale)}</p>
                    <StatusBadge status={entry.status} locale={locale} />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CommissionStatusControls id={entry.id} status={entry.status} locale={locale} />
                  <div className="flex items-center gap-3">
                    <AdjustCommission id={entry.id} amount={entry.amount} locale={locale} />
                    {entry.status !== 'void' ? <RevertRental id={entry.id} locale={locale} /> : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 flex items-center gap-1.5 font-display text-base font-extrabold">
          <Package size={15} className="text-brass" />
          {ar ? 'طلبات الباقات' : 'Package requests'}
        </h2>
        {requests.length === 0 ? (
          <p className="card p-5 text-sm font-semibold text-muted">{ar ? 'مفيش طلبات باقات.' : 'No package requests.'}</p>
        ) : (
          <div className="space-y-2">
            {requests.map((request) => {
              const pack = PACKAGES.find((item) => item.key === request.package_key);
              return (
                <div key={request.id} className="card space-y-2 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold">
                        {ar ? pack?.name_ar : pack?.name_en} · {request.broker_name}
                      </p>
                      <p className="text-[0.72rem] font-semibold text-muted">
                        {money(request.price, locale)} · {dateLabel(request.created_at, locale)}
                      </p>
                    </div>
                    <StatusBadge status={request.status} locale={locale} />
                  </div>
                  <PackageStatusControls id={request.id} status={request.status} locale={locale} />
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-2">
        <Link href="/app/admin/settings" className="btn btn-primary btn-sm">{ar ? 'إعدادات الفلوس' : 'Money settings'}</Link>
        <Link href="/app/admin" className="btn btn-ghost btn-sm">{ar ? 'رجوع للمراجعة' : 'Back to approvals'}</Link>
      </div>
    </div>
  );
}
