import { t } from '@/lib/i18n';

const TONE = {
  published: 'bg-[#e4efe1] text-[#315b32]',
  pending: 'bg-[#f7ecd2] text-[#7a5a15]',
  rejected: 'bg-[#f6e0da] text-[#8c3a25]',
  rented: 'bg-[#e2e7f0] text-[#2f3f60]',
  new: 'bg-[#f7ecd2] text-[#7a5a15]',
  read: 'bg-[#e4efe1] text-[#315b32]',
  closed: 'bg-[#ecebe4] text-[#55584a]',
  open: 'bg-[#f6e0da] text-[#8c3a25]',
  resolved: 'bg-[#e4efe1] text-[#315b32]',
  accepted: 'bg-[#e4efe1] text-[#315b32]',
  declined: 'bg-[#f6e0da] text-[#8c3a25]',
  completed: 'bg-[#e2e7f0] text-[#2f3f60]',
  cancelled: 'bg-[#ecebe4] text-[#55584a]',
  due: 'bg-[#f6e0da] text-[#8c3a25]',
  deducted: 'bg-[#f7ecd2] text-[#7a5a15]',
  paid: 'bg-[#e4efe1] text-[#315b32]',
  requested: 'bg-[#f7ecd2] text-[#7a5a15]',
  confirmed: 'bg-[#e4efe1] text-[#315b32]',
  void: 'bg-[#ecebe4] text-[#55584a]',
};

export default function StatusBadge({ status, locale }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[0.72rem] font-black ${TONE[status] || 'bg-sand text-ink-soft'}`}>
      {t(locale, status)}
    </span>
  );
}
