'use client';

import { useActionState, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Camera, Check, Upload, X } from 'lucide-react';
import {
  submitReceiptAction,
  reviewReceiptAction,
  revertRentalAction,
  saveBillingSettingsAction,
  adjustCommissionAction,
  suspendBrokerAction,
} from '@/lib/actions';

function postReceipt(file, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', file);
    form.append('kind', 'photo');
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload');
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) onProgress((event.loaded / event.total) * 100);
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.url) resolve(data.url);
        else reject(new Error(data.error || 'Upload failed'));
      } catch {
        reject(new Error('Upload failed'));
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.send(form);
  });
}

export function ReceiptForm({ targetType, targetId, amount, locale, disabled }) {
  const ar = locale !== 'en';
  const [state, action, pending] = useActionState(submitReceiptAction, {});
  const [mediaUrl, setMediaUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const url = await postReceipt(file, setProgress);
      setMediaUrl(url);
    } catch (err) {
      setError(err?.message || 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  if (state?.ok) {
    return (
      <p className="flex items-center gap-1.5 rounded-xl bg-[#e4efe1] px-3 py-2 text-[0.7rem] font-bold text-[#315b32]">
        <Check size={13} />
        {ar ? 'الإيصال وصل. مستني تأكيد الإدارة.' : 'Receipt sent. Waiting for admin confirmation.'}
      </p>
    );
  }

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="target_type" value={targetType} />
      <input type="hidden" name="target_id" value={targetId} />
      <input type="hidden" name="amount" value={amount} />
      <input type="hidden" name="media_url" value={mediaUrl} />
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={pick} />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy || disabled}
        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink/15 bg-white px-3 py-2.5 text-[0.72rem] font-extrabold text-ink-soft disabled:opacity-50"
      >
        {busy ? (
          <>
            <Upload size={13} />
            {Math.round(progress)}%
          </>
        ) : mediaUrl ? (
          <>
            <Check size={13} className="text-[#315b32]" />
            {ar ? 'الإيصال اتجهز — ابعته' : 'Receipt ready — send it'}
          </>
        ) : (
          <>
            <Camera size={13} className="text-brass" />
            {ar ? 'ارفع صورة إيصال التحويل' : 'Upload the transfer receipt'}
          </>
        )}
      </button>

      {error ? <p className="text-[0.72rem] font-bold text-clay">{error}</p> : null}
      {state?.error ? <p className="text-[0.72rem] font-bold text-clay">{ar ? 'حصلت مشكلة، جرّب تاني.' : 'Something failed, try again.'}</p> : null}

      <button disabled={pending || busy || !mediaUrl || disabled || state?.ok} className="btn btn-primary btn-sm w-full">
        {pending ? '…' : ar ? 'ابعت الإيصال للإدارة' : 'Send receipt to admin'}
      </button>
    </form>
  );
}

export function ReceiptReview({ id, locale }) {
  const ar = locale !== 'en';
  const [pending, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [done, setDone] = useState('');
  const router = useRouter();
  const move = (decision, note) =>
    start(async () => {
      await reviewReceiptAction(id, decision, note);
      setDone(decision === 'confirm' ? (ar ? 'اتأكد' : 'Confirmed') : ar ? 'اترفض' : 'Rejected');
      router.refresh();
    });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={() => move('confirm')} className="btn btn-primary btn-sm">
          <Check size={13} />
          {ar ? 'تأكيد الدفع' : 'Confirm payment'}
        </button>
        <button type="button" disabled={pending} onClick={() => setRejecting((prev) => !prev)} className="btn btn-ghost btn-sm text-clay">
          <X size={13} />
          {ar ? 'رفض' : 'Reject'}
        </button>
      </div>
      {rejecting ? (
        <div className="space-y-1.5">
          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={ar ? 'سبب الرفض (اختياري)' : 'Rejection reason (optional)'}
            className="field text-xs"
            aria-label={ar ? 'سبب الرفض' : 'Rejection reason'}
          />
          <button
            type="button"
            disabled={pending}
            onClick={() => move('reject', reason)}
            className="btn btn-sm w-full bg-clay text-white"
          >
            {ar ? 'تأكيد الرفض' : 'Confirm rejection'}
          </button>
        </div>
      ) : null}
      {done ? <p className="text-[0.72rem] font-bold text-[#315b32]">{done}</p> : null}
    </div>
  );
}

export function RevertRental({ id, locale }) {
  const ar = locale !== 'en';
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const revert = () =>
    start(async () => {
      await revertRentalAction(id);
      setOpen(false);
      router.refresh();
    });

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-[0.72rem] font-bold text-clay underline underline-offset-4">
        {ar ? 'تراجع عن التأجير' : 'Undo rental'}
      </button>
    );
  }

  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="text-[0.66rem] font-semibold text-muted">
        {ar ? 'هترجع الوحدة منشورة وتلغي العمولة؟' : 'Return the unit to published and void the commission?'}
      </span>
      <button type="button" disabled={pending} onClick={revert} className="btn btn-sm bg-clay text-white">
        {ar ? 'أيوه، رجّعها' : 'Yes, undo'}
      </button>
      <button type="button" disabled={pending} onClick={() => setOpen(false)} className="text-[0.66rem] font-bold text-muted underline underline-offset-4">
        {ar ? 'إلغاء' : 'Cancel'}
      </button>
    </span>
  );
}

export function AdjustCommission({ id, amount, locale }) {
  const ar = locale !== 'en';
  const [state, action, pending] = useActionState(adjustCommissionAction, {});
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-[0.72rem] font-bold text-muted underline underline-offset-4">
        {ar ? 'تعديل / إعفاء' : 'Adjust / waive'}
      </button>
    );
  }

  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <div>
        <label className="label" htmlFor={`amt-${id}`}>{ar ? 'المبلغ' : 'Amount'}</label>
        <input id={`amt-${id}`} name="amount" type="number" min="0" defaultValue={amount} className="field w-28 text-xs" dir="ltr" />
      </div>
      <button name="action" value="set" disabled={pending} className="btn btn-ghost btn-sm">
        {ar ? 'حفظ' : 'Save'}
      </button>
      <button name="action" value="waive" disabled={pending} className="btn btn-ghost btn-sm text-clay">
        {ar ? 'إعفاء' : 'Waive'}
      </button>
    </form>
  );
}

export function SuspendBroker({ id, suspended, locale }) {
  const ar = locale !== 'en';
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      disabled={pending}
      onClick={() => start(async () => { await suspendBrokerAction(id, !suspended); router.refresh(); })}
      className={`btn btn-sm ${suspended ? 'btn-brass' : 'btn-ghost text-clay'}`}
    >
      {suspended ? (ar ? 'إرجاع الحساب' : 'Reactivate') : ar ? 'إيقاف مؤقت' : 'Suspend'}
    </button>
  );
}

export function BillingSettingsForm({ settings, locale }) {
  const ar = locale !== 'en';
  const [state, action, pending] = useActionState(saveBillingSettingsAction, {});
  const price = (key) => settings.packages.find((pack) => pack.key === key)?.price ?? '';

  return (
    <form action={action} className="space-y-4">
      <div className="card space-y-3 p-4">
        <h2 className="font-display text-base font-extrabold">{ar ? 'التحصيل — إنستاباي' : 'Collection — InstaPay'}</h2>
        <div>
          <label className="label" htmlFor="instapay">{ar ? 'رقم إنستاباي اللي السماسرة بيحولوا عليه' : 'InstaPay number brokers pay to'}</label>
          <input id="instapay" name="instapay" defaultValue={settings.instapay} dir="ltr" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="instapayName">{ar ? 'اسم الحساب' : 'Account name'}</label>
          <input id="instapayName" name="instapayName" defaultValue={settings.instapayName} className="field" />
        </div>
      </div>

      <div className="card space-y-3 p-4">
        <h2 className="font-display text-base font-extrabold">{ar ? 'قاعدة العمولة' : 'Commission rule'}</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="mode">{ar ? 'النوع' : 'Mode'}</label>
            <select id="mode" name="mode" defaultValue={settings.commission.mode} className="field">
              <option value="percent">{ar ? 'نسبة من إيجار شهر' : 'Percent of a month'}</option>
              <option value="flat">{ar ? 'مبلغ ثابت' : 'Flat amount'}</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="flat">{ar ? 'المبلغ الثابت' : 'Flat amount'}</label>
            <input id="flat" name="flat" type="number" min="0" defaultValue={settings.commission.flat} className="field" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="percent">{ar ? 'النسبة %' : 'Percent %'}</label>
            <input id="percent" name="percent" type="number" min="0" max="100" defaultValue={settings.commission.percent} className="field" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="min">{ar ? 'حد أدنى' : 'Minimum'}</label>
            <input id="min" name="min" type="number" min="0" defaultValue={settings.commission.min} className="field" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="max">{ar ? 'حد أقصى' : 'Maximum'}</label>
            <input id="max" name="max" type="number" min="0" defaultValue={settings.commission.max} className="field" dir="ltr" />
          </div>
        </div>
      </div>

      <div className="card space-y-3 p-4">
        <h2 className="font-display text-base font-extrabold">{ar ? 'أسعار الباقات' : 'Package prices'}</h2>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="label" htmlFor="price_basic">{ar ? 'أساسي' : 'Basic'}</label>
            <input id="price_basic" name="price_basic" type="number" min="0" defaultValue={price('basic')} className="field" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="price_plus">{ar ? 'مميز' : 'Plus'}</label>
            <input id="price_plus" name="price_plus" type="number" min="0" defaultValue={price('plus')} className="field" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="price_premium">{ar ? 'بريميوم' : 'Premium'}</label>
            <input id="price_premium" name="price_premium" type="number" min="0" defaultValue={price('premium')} className="field" dir="ltr" />
          </div>
        </div>
      </div>

      {state?.ok ? (
        <p className="rounded-xl bg-[#e4efe1] px-3 py-2 text-[0.72rem] font-bold text-[#315b32]">
          {ar ? 'اتحفظ. الأرقام الجديدة بقت شغالة على طول.' : 'Saved. New numbers apply immediately.'}
        </p>
      ) : null}
      <button disabled={pending} className="btn btn-primary w-full">{pending ? '…' : ar ? 'حفظ الإعدادات' : 'Save settings'}</button>
    </form>
  );
}
