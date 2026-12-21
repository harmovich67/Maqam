'use client';

import { useActionState } from 'react';
import { Check } from 'lucide-react';
import { updateProfileAction } from '@/lib/actions';
import { t } from '@/lib/i18n';

export default function ProfileForm({ locale, user }) {
  const [state, action, pending] = useActionState(updateProfileAction, {});

  return (
    <form action={action} className="space-y-3">
      <div>
        <label className="label" htmlFor="p-name">{locale === 'en' ? 'Name' : 'الاسم'}</label>
        <input id="p-name" name="name" defaultValue={user.name} required className="field" />
      </div>
      <div>
        <label className="label" htmlFor="p-phone">{t(locale, 'phone')}</label>
        <input id="p-phone" name="phone" type="tel" dir="ltr" defaultValue={user.phone || ''} className="field" />
      </div>
      {user.role === 'broker' ? (
        <>
          <div>
            <label className="label" htmlFor="p-company">{t(locale, 'company')}</label>
            <input id="p-company" name="company" defaultValue={user.company || ''} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="p-bio">{locale === 'en' ? 'Short bio' : 'نبذة قصيرة'}</label>
            <textarea id="p-bio" name="bio" rows={3} defaultValue={user.bio || ''} className="field resize-none" />
          </div>
        </>
      ) : null}
      {state?.ok ? (
        <p className="flex items-center gap-1.5 rounded-xl bg-[#e4efe1] px-3 py-2 text-xs font-bold text-[#315b32]">
          <Check size={14} />
          {locale === 'en' ? 'Saved.' : 'اتحفظ.'}
        </p>
      ) : null}
      <button disabled={pending} className="btn btn-primary w-full">
        {pending ? '…' : t(locale, 'save_changes')}
      </button>
    </form>
  );
}
