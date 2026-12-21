'use client';

import { useActionState, useState } from 'react';
import { CalendarClock, Check, Radio, Video } from 'lucide-react';
import { requestLiveTourAction } from '@/lib/actions';

export default function LiveTourRequest({ listingId, locale, defaults = {} }) {
  const ar = locale !== 'en';
  const [state, action, pending] = useActionState(requestLiveTourAction, {});
  const [mode, setMode] = useState('now');
  const [fieldError, setFieldError] = useState('');

  if (state?.ok) {
    return (
      <div className="rounded-2xl bg-[#e8f0e4] p-4 text-sm font-bold text-[#2f4a2f]">
        <p className="flex items-center gap-2">
          <Check size={16} />
          {state.mode === 'now'
            ? ar ? 'طلبك وصل للسمسار. أول ما يقبل، هتلاقي لينك الجلسة هنا وفي الرسائل.' : 'Request sent. The join link appears here and in your inbox once the broker accepts.'
            : ar ? 'الطلب اتبعت للسمسار بالموعد اللي اخترته.' : 'Sent with your chosen time.'}
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="listing_id" value={listingId} />
      <input type="hidden" name="mode" value={mode} />

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMode('now')}
          className={`rounded-2xl border px-3 py-3 text-start text-xs font-extrabold transition ${
            mode === 'now' ? 'border-ink bg-ink text-cream' : 'border-ink/10 bg-white text-ink-soft'
          }`}
        >
          <Radio size={15} className={mode === 'now' ? 'text-brass' : 'text-muted'} />
          <span className="mt-1 block">{ar ? 'دلوقتي، لو متاح' : 'Now, if available'}</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('scheduled')}
          className={`rounded-2xl border px-3 py-3 text-start text-xs font-extrabold transition ${
            mode === 'scheduled' ? 'border-ink bg-ink text-cream' : 'border-ink/10 bg-white text-ink-soft'
          }`}
        >
          <CalendarClock size={15} className={mode === 'scheduled' ? 'text-brass' : 'text-muted'} />
          <span className="mt-1 block">{ar ? 'حدد ميعاد' : 'Pick a time'}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="lt-name">{ar ? 'اسمك' : 'Your name'}</label>
          <input id="lt-name" name="name" defaultValue={defaults.name || ''} required className="field" onInvalid={(event) => { event.preventDefault(); setFieldError(ar ? 'اكتب اسمك.' : 'Your name is needed.'); }} onInput={() => setFieldError('')} />
        </div>
        <div>
          <label className="label" htmlFor="lt-phone">{ar ? 'موبايلك' : 'Your phone'}</label>
          <input id="lt-phone" name="phone" type="tel" dir="ltr" defaultValue={defaults.phone || ''} required className="field" onInvalid={(event) => { event.preventDefault(); setFieldError(ar ? 'اكتب رقم موبايلك.' : 'Your phone number is needed.'); }} onInput={() => setFieldError('')} />
        </div>
      </div>

      {mode === 'scheduled' ? (
        <div>
          <label className="label" htmlFor="lt-time">{ar ? 'الميعاد' : 'When'}</label>
          <input id="lt-time" name="scheduled_at" type="datetime-local" required className="field" />
        </div>
      ) : null}

      {fieldError ? <p className="text-xs font-bold text-clay">{fieldError}</p> : null}

      {state?.error ? (
        <p className="text-xs font-bold text-clay">
          {state.error === 'time' ? (ar ? 'اختَر ميعاد.' : 'Pick a time.') : ar ? 'اكتب اسمك ورقمك.' : 'Name and phone needed.'}
        </p>
      ) : null}

      <button disabled={pending} className="btn btn-brass w-full">
        <Video size={15} />
        {pending ? '…' : ar ? 'اطلب جولة لايف' : 'Request live tour'}
      </button>
      <p className="text-center text-[0.72rem] font-semibold text-muted">
        {ar ? 'جلسة فيديو جوه رواق نفسها، من غير تحميل ولا حساب.' : 'Video call inside Riwaq. No install, no account.'}
      </p>
    </form>
  );
}
