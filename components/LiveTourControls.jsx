'use client';

import { useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ExternalLink, X, CheckCheck, Ban } from 'lucide-react';
import { setLiveTourStatusAction } from '@/lib/actions';

export function BrokerLiveTourControls({ id, status, joinUrl, locale }) {
  const ar = locale !== 'en';
  const [pending, start] = useTransition();
  const router = useRouter();
  const move = (next) => start(async () => { await setLiveTourStatusAction(id, next); router.refresh(); });

  if (status === 'pending') {
    return (
      <div className="flex flex-wrap gap-2">
        <button disabled={pending} onClick={() => move('accepted')} className="btn btn-primary btn-sm">
          <Check size={13} />
          {ar ? 'اقبل وافتح الجلسة' : 'Accept & open room'}
        </button>
        <button disabled={pending} onClick={() => move('declined')} className="btn btn-ghost btn-sm">
          <X size={13} />
          {ar ? 'اعتذر' : 'Decline'}
        </button>
      </div>
    );
  }

  if (status === 'accepted') {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Link href={joinUrl || '#'} className="btn btn-brass btn-sm">
          <ExternalLink size={13} />
          {ar ? 'ادخل الجلسة' : 'Join the room'}
        </Link>
        <button disabled={pending} onClick={() => move('completed')} className="btn btn-ghost btn-sm">
          <CheckCheck size={13} />
          {ar ? 'خلصت' : 'Mark done'}
        </button>
        <button disabled={pending} onClick={() => move('declined')} className="btn btn-ghost btn-sm text-clay">
          <Ban size={13} />
          {ar ? 'ألغي' : 'Cancel'}
        </button>
      </div>
    );
  }

  return null;
}

export function TenantLiveTourControls({ id, status, joinUrl, locale }) {
  const ar = locale !== 'en';
  const [pending, start] = useTransition();
  const router = useRouter();
  const cancel = () => start(async () => { await setLiveTourStatusAction(id, 'cancelled'); router.refresh(); });

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === 'accepted' && joinUrl ? (
        <Link href={joinUrl || '#'} className="btn btn-brass btn-sm">
          <ExternalLink size={13} />
          {ar ? 'ادخل الجلسة' : 'Join the room'}
        </Link>
      ) : null}
      {status === 'pending' || status === 'accepted' ? (
        <button disabled={pending} onClick={cancel} className="btn btn-ghost btn-sm text-clay">
          {ar ? 'ألغي الطلب' : 'Cancel request'}
        </button>
      ) : null}
    </div>
  );
}
