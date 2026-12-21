'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Wallet } from 'lucide-react';
import { markRentedAction, requestPackageAction, setCommissionStatusAction, setPackageStatusAction } from '@/lib/actions';
import { useActionState } from 'react';

export function MarkRentedButton({ listingId, locale, done = false }) {
  const ar = locale !== 'en';
  const [pending, start] = useTransition();
  const router = useRouter();

  if (done) {
    return (
      <span className="inline-flex items-center gap-1 text-[0.72rem] font-black text-[#2f3f60]">
        <CheckCircle2 size={12} />
        {ar ? 'تم التأجير' : 'Rented'}
      </span>
    );
  }

  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          await markRentedAction(listingId);
          router.refresh();
        })
      }
      className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[0.72rem] font-black text-cream"
    >
      <Wallet size={11} />
      {pending ? '…' : ar ? 'تم التأجير' : 'Mark rented'}
    </button>
  );
}

export function PackageRequestButton({ packageKey, locale, blocked }) {
  const ar = locale !== 'en';
  const [state, action, pending] = useActionState(requestPackageAction, {});

  if (state?.ok) {
    return (
      <p className="rounded-xl bg-[#e4efe1] px-3 py-2 text-[0.7rem] font-bold text-[#315b32]">
        {ar ? 'الطلب وصل. هنتواصل معاك لتأكيد الباقة والدفع.' : 'Request sent. We will confirm and send payment details.'}
      </p>
    );
  }

  return (
    <form action={action}>
      <input type="hidden" name="package_key" value={packageKey} />
      {state?.error === 'dues' ? (
        <p className="mb-2 rounded-xl bg-[#f6e0da] px-3 py-2 text-[0.72rem] font-bold text-[#8c3a25]">
          {ar ? 'عليك مستحقات عمولة. سددها الأول وبعدها تقدر تطلب باقة.' : 'You have outstanding commission. Settle it first.'}
        </p>
      ) : null}
      {state?.error === 'pending' ? (
        <p className="mb-2 rounded-xl bg-[#f7ecd2] px-3 py-2 text-[0.72rem] font-bold text-[#7a5a15]">
          {ar ? 'عندك طلب باقة مستني التأكيد.' : 'You already have a package request waiting.'}
        </p>
      ) : null}
      {blocked ? (
        <p className="mb-2 text-[0.66rem] font-semibold text-muted">
          {ar ? 'الطلب هيتسجل، والإدارة بتراجعه قبل التفعيل.' : 'Your request is recorded and reviewed by admin before activation.'}
        </p>
      ) : null}
      <button disabled={pending} className="btn btn-primary btn-sm w-full">
        {pending ? '…' : ar ? 'اطلب الباقة' : 'Request package'}
      </button>
    </form>
  );
}

export function CommissionStatusControls({ id, status, locale }) {
  const ar = locale !== 'en';
  const [pending, start] = useTransition();
  const router = useRouter();
  const move = (next) => start(async () => { await setCommissionStatusAction(id, next); router.refresh(); });

  return (
    <div className="flex flex-wrap gap-1.5">
      {status === 'due' ? (
        <button disabled={pending} onClick={() => move('deducted')} className="btn btn-ghost btn-sm">
          {ar ? 'متخصومة' : 'Deducted'}
        </button>
      ) : null}
      {status !== 'paid' ? (
        <button disabled={pending} onClick={() => move('paid')} className="btn btn-primary btn-sm">
          {ar ? 'تسجيلها كمدفوعة' : 'Mark as paid'}
        </button>
      ) : (
        <span className="text-[0.72rem] font-bold text-[#315b32]">{ar ? 'مدفوعة' : 'Paid'}</span>
      )}
    </div>
  );
}

export function PackageStatusControls({ id, status, locale }) {
  const ar = locale !== 'en';
  const [pending, start] = useTransition();
  const router = useRouter();
  const move = (next) => start(async () => { await setPackageStatusAction(id, next); router.refresh(); });

  return (
    <div className="flex flex-wrap gap-1.5">
      {status === 'requested' ? (
        <>
          <button disabled={pending} onClick={() => move('confirmed')} className="btn btn-primary btn-sm">
            {ar ? 'تأكيد الباقة' : 'Confirm package'}
          </button>
          <button disabled={pending} onClick={() => move('rejected')} className="btn btn-ghost btn-sm text-clay">
            {ar ? 'رفض' : 'Reject'}
          </button>
        </>
      ) : (
        <span className={`text-[0.72rem] font-bold ${status === 'confirmed' ? 'text-[#315b32]' : 'text-clay'}`}>
          {status === 'confirmed' ? (ar ? 'مؤكدة' : 'Confirmed') : ar ? 'مرفوضة' : 'Rejected'}
        </span>
      )}
    </div>
  );
}
