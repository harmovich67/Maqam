'use client';

import { useActionState, useState } from 'react';
import { Flag } from 'lucide-react';
import { reportListingAction } from '@/lib/actions';

export default function ReportForm({ listingId, locale }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(reportListingAction, {});

  if (state?.ok) {
    return <p className="text-xs font-bold text-muted">{locale === 'en' ? 'Report received, thank you.' : 'وصلنا البلاغ، شكراً.'}</p>;
  }

  return (
    <div>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink">
          <Flag size={13} />
          {locale === 'en' ? 'Report listing' : 'بلّغ عن الإعلان'}
        </button>
      ) : (
        <form action={action} className="space-y-2 rounded-2xl border border-ink/10 bg-white p-3">
          <input type="hidden" name="listing_id" value={listingId} />
          <textarea name="reason" rows={2} required className="field resize-none text-xs" placeholder={locale === 'en' ? 'What is wrong with this listing?' : 'إيه المشكلة في الإعلان؟'} />
          <button disabled={pending} className="btn btn-ghost btn-sm w-full">
            {pending ? '…' : locale === 'en' ? 'Send report' : 'ابعت البلاغ'}
          </button>
        </form>
      )}
    </div>
  );
}
