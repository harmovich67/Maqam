'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, X, ShieldCheck } from 'lucide-react';
import {
  setListingStatusAction,
  resolveReportAction,
  verifyBrokerAction,
  setInquiryStatusAction,
  deleteListingAction,
} from '@/lib/actions';
import { t } from '@/lib/i18n';

export function ApproveReject({ listingId, locale }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();

  const act = (status, note) =>
    start(async () => {
      await setListingStatusAction(listingId, status, note);
      router.refresh();
    });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button disabled={pending} onClick={() => act('published')} className="btn btn-primary btn-sm">
          <Check size={14} />
          {t(locale, 'approve')}
        </button>
        <button disabled={pending} onClick={() => setRejecting((v) => !v)} className="btn btn-ghost btn-sm">
          <X size={14} />
          {t(locale, 'reject')}
        </button>
      </div>
      {rejecting ? (
        <div className="flex gap-2">
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t(locale, 'rejected_reason')} className="field text-xs" />
          <button disabled={pending} onClick={() => act('rejected', reason)} className="btn btn-sm bg-clay text-white">
            {t(locale, 'reject')}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function ResolveReport({ id, locale }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      disabled={pending}
      onClick={() => start(async () => { await resolveReportAction(id); router.refresh(); })}
      className="btn btn-ghost btn-sm"
    >
      {t(locale, 'resolve')}
    </button>
  );
}

export function VerifyBroker({ id, verified, locale }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      disabled={pending}
      onClick={() => start(async () => { await verifyBrokerAction(id, !verified); router.refresh(); })}
      className={`btn btn-sm ${verified ? 'btn-ghost' : 'btn-brass'}`}
    >
      <ShieldCheck size={14} />
      {verified ? t(locale, 'verified') : t(locale, 'mark_verified')}
    </button>
  );
}

export function InquiryStatus({ id, status, locale }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const next = status === 'new' ? 'read' : 'closed';
  return (
    <button
      disabled={pending || status === 'closed'}
      onClick={() => start(async () => { await setInquiryStatusAction(id, next); router.refresh(); })}
      className="btn btn-ghost btn-sm"
    >
      {status === 'closed' ? t(locale, 'closed') : status === 'new' ? (locale === 'en' ? 'Mark read' : 'اتقرأ') : t(locale, 'close')}
    </button>
  );
}

export function DeleteListing({ id, locale }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const router = useRouter();
  if (!confirm) {
    return (
      <button onClick={() => setConfirm(true)} className="text-xs font-bold text-clay">
        {t(locale, 'delete')}
      </button>
    );
  }
  return (
    <span className="flex items-center gap-2 text-xs font-bold">
      <button
        disabled={pending}
        onClick={() => start(async () => { await deleteListingAction(id); router.refresh(); })}
        className="text-clay"
      >
        {t(locale, 'delete_confirm')}
      </button>
      <button onClick={() => setConfirm(false)} className="text-muted">✕</button>
    </span>
  );
}
