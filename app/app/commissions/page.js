import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Wallet, Info } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { currentUser } from '@/lib/auth';
import { t, pick, money, dateLabel } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { commissionLedger, brokerDues } from '@/lib/queries';
import { getBilling } from '@/lib/billing';
import { ReceiptForm } from '@/components/BillingAdmin';

export const dynamic = 'force-dynamic';

export default async function CommissionsPage() {
  const user = await currentUser();
  const locale = await getLocale();
  const ar = locale !== 'en';
  const [entries, totals, billing] = await Promise.all([
    commissionLedger(user.id),
    brokerDues(user.id),
    getBilling(),
  ]);
  const COMMISSION = billing.commission;
  const PAYMENT = { handle: billing.instapay, name: billing.instapayName, note_ar: 'حوّل على رقم إنستاباي ده وبعدها ارفع صورة الإيصال هنا، والإدارة هتأكد الدفع.', note_en: 'Transfer to this InstaPay number, then upload the receipt here. Admin confirms it.' };
  const Arrow = ar ? ArrowLeft : ArrowRight;
  const due = Number(totals?.due || 0);
  const ruleLabel =
    COMMISSION.mode === 'flat'
      ? ar ? `${COMMISSION.flat} ج.م لكل صفقة` : `${COMMISSION.flat} EGP per deal`
      : ar
      ? `${COMMISSION.percent}% من إيجار شهر (بحد أدنى ${COMMISSION.min} وأقصى ${COMMISSION.max})`
      : `${COMMISSION.percent}% of one month's rent (min ${COMMISSION.min}, max ${COMMISSION.max})`;

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">{t(locale, 'app')}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{ar ? 'عمولاتي' : 'My commissions'}</h1>
        <p className="mt-1 text-sm font-semibold text-muted">{ruleLabel}</p>
      </header>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-ink/8 bg-shell p-3 text-center">
          <p className="text-[0.62rem] font-bold text-muted">{ar ? 'مستحقة' : 'Due'}</p>
          <p className="mt-1 font-display text-lg font-extrabold text-clay">{money(due, locale)}</p>
        </div>
        <div className="rounded-2xl border border-ink/8 bg-shell p-3 text-center">
          <p className="text-[0.62rem] font-bold text-muted">{ar ? 'متخصومة' : 'Deducted'}</p>
          <p className="mt-1 font-display text-lg font-extrabold">{money(totals?.deducted || 0, locale)}</p>
        </div>
        <div className="rounded-2xl border border-ink/8 bg-shell p-3 text-center">
          <p className="text-[0.62rem] font-bold text-muted">{ar ? 'مدفوعة' : 'Paid'}</p>
          <p className="mt-1 font-display text-lg font-extrabold text-[#315b32]">{money(totals?.paid || 0, locale)}</p>
        </div>
      </div>

      {due > 0 ? (
        <section className="card space-y-2 border-brass/40 p-4">
          <h2 className="flex items-center gap-1.5 font-display text-base font-extrabold">
            <Wallet size={16} className="text-brass" />
            {ar ? 'السداد على إنستاباي' : 'Pay by InstaPay'}
          </h2>
          <p className="text-sm font-bold text-ink" dir="ltr">{PAYMENT.handle}</p>
          <p className="text-[0.72rem] font-semibold text-muted">{ar ? PAYMENT.note_ar : PAYMENT.note_en}</p>
          <p className="rounded-xl bg-sand/60 px-3 py-2 text-[0.7rem] font-bold text-ink-soft">
            {ar ? 'المطلوب حاليًا: ' : 'Outstanding now: '}
            {money(due, locale)}
          </p>
        </section>
      ) : null}

      <section>
        <h2 className="mb-2 font-display text-base font-extrabold">{ar ? 'كشف الحساب' : 'Ledger'}</h2>
        {entries.length === 0 ? (
          <div className="card grid place-items-center gap-2 p-8 text-center">
            <Info size={18} className="text-brass" />
            <p className="text-sm font-bold text-muted">
              {ar ? 'مفيش عمولات لسه. أول ما تأجّر وحدة من هنا، السطر بيظهر لوحده.' : 'No commissions yet. Closing a deal from here creates the line.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => (
              <div key={entry.id} className="card flex items-center gap-3 p-3">
                <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl">
                  <Image src={entry.cover} alt="" fill sizes="64px" className="object-cover" unoptimized />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{pick(entry, 'title', locale)}</p>
                  <p className="text-[0.7rem] font-semibold text-muted">
                    {ar ? 'إيجار ' : 'rent '}
                    {money(entry.rent, locale)} · {dateLabel(entry.created_at, locale)}
                  </p>
                </div>
                <div className="text-end">
                  <p className="font-display text-base font-extrabold">{money(entry.amount, locale)}</p>
                  <StatusBadge status={entry.status} locale={locale} />
                </div>
              </div>
            ))}
            {entries.filter((entry) => entry.status === 'due').map((entry) => (
              <div key={`pay-${entry.id}`} className="card space-y-2 p-3">
                <p className="text-[0.7rem] font-bold text-ink-soft">
                  {ar ? 'تحويل ' : 'Transfer '}{money(entry.amount, locale)}
                  <span className="text-muted"> · {pick(entry, 'title', locale)}</span>
                </p>
                <p className="text-[0.72rem] font-semibold text-muted" dir="ltr">{PAYMENT.handle}</p>
                <ReceiptForm targetType="commission" targetId={entry.id} amount={entry.amount} locale={locale} />
              </div>
            ))}
          </div>
        )}
      </section>

      <Link href="/app/packages" className="btn btn-ghost w-full">
        {ar ? 'رواق يسوّقلك شقتك — شوف الباقات' : 'Riwaq markets your listings — see packages'}
        <Arrow size={15} className="rtl:-scale-x-100" />
      </Link>
    </div>
  );
}
