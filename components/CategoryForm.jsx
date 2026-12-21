'use client';

import { useActionState } from 'react';
import { Plus } from 'lucide-react';
import { createCategoryAction } from '@/lib/actions';
import { t } from '@/lib/i18n';

export default function CategoryForm({ locale }) {
  const [state, action, pending] = useActionState(createCategoryAction, {});

  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="c-ar">{locale === 'en' ? 'Name (Arabic)' : 'الاسم بالعربي'}</label>
          <input id="c-ar" name="name_ar" required className="field" />
        </div>
        <div>
          <label className="label" htmlFor="c-en">{locale === 'en' ? 'Name (English)' : 'الاسم بالإنجليزي'}</label>
          <input id="c-en" name="name_en" required dir="ltr" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="c-slug">slug</label>
          <input id="c-slug" name="slug" required dir="ltr" className="field" placeholder="townhouse" />
        </div>
      </div>
      {state?.error ? (
        <p className="text-xs font-bold text-clay">
          {state.error === 'taken' ? (locale === 'en' ? 'That slug is taken.' : 'السلاج مستخدم.') : t(locale, 'required')}
        </p>
      ) : null}
      {state?.ok ? (
        <p className="text-xs font-bold text-[#315b32]">{locale === 'en' ? 'Category added.' : 'النوع اتضاف.'}</p>
      ) : null}
      <button disabled={pending} className="btn btn-primary btn-sm">
        <Plus size={15} />
        {pending ? '…' : locale === 'en' ? 'Add category' : 'أضف نوع'}
      </button>
    </form>
  );
}
