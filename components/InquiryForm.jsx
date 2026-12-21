'use client';

import { useActionState } from 'react';
import { Check, Send } from 'lucide-react';
import { createInquiryAction } from '@/lib/actions';
import { t } from '@/lib/i18n';

export default function InquiryForm({ listingId, locale, defaults = {} }) {
  const [state, action, pending] = useActionState(createInquiryAction, {});

  if (state?.ok) {
    return (
      <div className="flex items-start gap-2.5 rounded-2xl bg-[#e8f0e4] p-4 text-sm font-bold text-[#2f4a2f]">
        <Check size={18} className="mt-0.5 shrink-0" />
        {t(locale, 'sent')}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="listing_id" value={listingId} />
      <div>
        <label className="label" htmlFor="inq-name">{t(locale, 'your_name')}</label>
        <input id="inq-name" name="name" defaultValue={defaults.name || ''} required className="field" />
      </div>
      <div>
        <label className="label" htmlFor="inq-phone">{t(locale, 'your_phone')}</label>
        <input id="inq-phone" name="phone" type="tel" inputMode="tel" defaultValue={defaults.phone || ''} required className="field" dir="ltr" />
      </div>
      <div>
        <label className="label" htmlFor="inq-msg">{t(locale, 'message')}</label>
        <textarea id="inq-msg" name="message" rows={3} className="field resize-none" placeholder={locale === 'en' ? 'I would like to see it on Saturday morning' : 'عايز أشوفها السبت الصبح'} />
      </div>
      {state?.error ? (
        <p className="text-xs font-bold text-clay">{locale === 'en' ? 'Fill your name and phone.' : 'اكتب اسمك ورقمك.'}</p>
      ) : null}
      <button disabled={pending} className="btn btn-primary w-full">
        <Send size={15} className="rtl:-scale-x-100" />
        {pending ? '…' : t(locale, 'request_viewing')}
      </button>
    </form>
  );
}
