import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { PackageRequestButton } from '@/components/BillingControls';
import StatusBadge from '@/components/StatusBadge';
import { currentUser } from '@/lib/auth';
import { getLocale } from '@/lib/locale';
import { t, money, dateLabel } from '@/lib/i18n';
import { brokerDues, packageRequestsFor } from '@/lib/queries';
import { getBilling } from '@/lib/billing';
import { ReceiptForm } from '@/components/BillingAdmin';

export const dynamic = 'force-dynamic';

export default async function PackagesPage() {
  const user = await currentUser();
  const locale = await getLocale();
  const ar = locale !== 'en';
  const [dues, requests, billing] = await Promise.all([
    brokerDues(user.id),
    packageRequestsFor(user.id),
    getBilling(),
  ]);
  const PACKAGES = billing.packages;
  const PAYMENT = { handle: billing.instapay };
  const due = Number(dues?.due || 0);
  const pending = requests.some((request) => request.status === 'requested');
  const Arrow = ar ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">{t(locale, 'app')}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
          {ar ? 'رواق يسوّقلك شقتك' : 'Riwaq markets your listings'}
        </h1>
        <p className="mt-1 text-sm font-semibold text-muted">
          {ar ? 'باقة شهرية، وبتشتغل على وحداتك كلها.' : 'A monthly package that works across your units.'}
        </p>
      </header>

      {due > 0 ? (
        <div className="rounded-2xl bg-[#f6e0da] px-3.5 py-3 text-[0.72rem] font-bold text-[#8c3a25]">
          {ar
            ? `عليك مستحقات عمولة ${money(due, locale)}. سددها على إنستاباي (${PAYMENT.handle}) والأدمن يأكدها، وبعدها تقدر تطلب باقة.`
            : `You have ${money(due, locale)} in outstanding commission. Settle it on InstaPay (${PAYMENT.handle}), admin confirms, then you can request a package.`}
        </div>
      ) : null}

      <div className="space-y-3">
        {PACKAGES.map((pack) => {
          const features = ar ? pack.features_ar : pack.features_en;
          const highlight = pack.key === 'plus';
          return (
            <div
              key={pack.key}
              className={`card space-y-3 p-4 ${highlight ? 'ring-2 ring-brass/50' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1.5 font-display text-lg font-extrabold">
                    {ar ? pack.name_ar : pack.name_en}
                    {highlight ? <Sparkles size={14} className="text-brass" /> : null}
                  </p>
                  <p className="text-[0.7rem] font-semibold text-muted">
                    {ar ? 'لكل شهر · لكل وحداتك' : 'per month · all your units'}
                  </p>
                </div>
                <p className="font-display text-xl font-extrabold">
                  {money(pack.price, locale)}
                  <span className="ms-1 text-[0.62rem] font-bold text-muted">{t(locale, 'per_month')}</span>
                </p>
              </div>
              <ul className="space-y-1.5">
                {features.map((feature) => (
                  <li key={feature} className="flex items-start gap-1.5 text-[0.75rem] font-semibold text-ink-soft">
                    <Check size={13} className="mt-0.5 shrink-0 text-brass" />
                    {feature}
                  </li>
                ))}
              </ul>
              <PackageRequestButton packageKey={pack.key} locale={locale} blocked={due > 0 || pending} />
            </div>
          );
        })}
      </div>

      {requests.length ? (
        <section>
          <h2 className="mb-2 font-display text-base font-extrabold">{ar ? 'طلباتي' : 'My requests'}</h2>
          <div className="space-y-2">
            {requests.map((request) => (
              <div key={request.id} className="card flex items-center justify-between gap-2 p-3">
                <div>
                  <p className="text-sm font-extrabold">
                    {ar
                      ? PACKAGES.find((p) => p.key === request.package_key)?.name_ar || request.package_key
                      : PACKAGES.find((p) => p.key === request.package_key)?.name_en || request.package_key}
                  </p>
                  <p className="text-[0.72rem] font-semibold text-muted">
                    {money(request.price, locale)} · {dateLabel(request.created_at, locale)}
                  </p>
                </div>
                <StatusBadge status={request.status} locale={locale} />
              </div>
            ))}
            {requests.filter((request) => request.status === 'requested').map((request) => (
              <div key={`pay-${request.id}`} className="card space-y-2 p-3">
                <p className="text-[0.7rem] font-bold text-ink-soft">
                  {ar ? 'تحويل ' : 'Transfer '}{money(request.price, locale)}
                  <span className="text-muted"> · {PAYMENT.handle}</span>
                </p>
                <ReceiptForm targetType="package" targetId={request.id} amount={request.price} locale={locale} />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <Link href="/app/commissions" className="btn btn-ghost w-full">
        {ar ? 'راجع عمولاتي' : 'Review my commissions'}
        <Arrow size={15} className="rtl:-scale-x-100" />
      </Link>
    </div>
  );
}
