import fs from 'node:fs';

const edit = (path, pairs) => {
  let s = fs.readFileSync(path, 'utf8');
  for (const [oldText, newText] of pairs) {
    if (!s.includes(oldText)) { console.log('MISS', path, oldText.slice(0, 60).replace(/\n/g, ' ')); continue; }
    s = s.replace(oldText, newText);
  }
  fs.writeFileSync(path, s);
  console.log('ok', path);
};

// 15) one receipt per commission per submission, plus a double-submit guard
edit('lib/actions.js', [
  [
    `  if (target.status === 'paid') return { error: 'paid' };

  await run(
    \`INSERT INTO receipts (broker_id, target_type, target_id, amount, media_url, status, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?)\`,
    [target.broker_id, targetType, targetId, amount || target.amount || target.price || 0, mediaUrl, 'submitted', now(), now()]
  );`,
    `  if (target.status === 'paid') return { error: 'paid' };

  const already = await get(
    \`SELECT id FROM receipts WHERE target_type = ? AND target_id = ? AND status = 'submitted'\`,
    [targetType, targetId]
  );
  if (already) return { ok: true, duplicate: true };

  await run(
    \`INSERT INTO receipts (broker_id, target_type, target_id, amount, media_url, status, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?)\`,
    [target.broker_id, targetType, targetId, amount || target.amount || target.price || 0, mediaUrl, 'submitted', now(), now()]
  );`,
  ],
  // 16) admin can undo "تم التأجير": listing back to published, entry voided
  [
    `export async function reviewReceiptAction(id, decision, reason) {`,
    `export async function revertRentalAction(id) {
  await requireRole(['admin']);
  const entry = await get(\`SELECT * FROM commission_entries WHERE id = ?\`, [id]);
  if (!entry) return;
  await run(\`UPDATE commission_entries SET status = 'void', updated_at = ? WHERE id = ?\`, [now(), id]);
  await run(\`UPDATE listings SET status = 'published', updated_at = ? WHERE id = ?\`, [now(), entry.listing_id]);
  await run(
    \`UPDATE receipts SET status = 'rejected', reason = ?, updated_at = ? WHERE target_type = 'commission' AND target_id = ? AND status = 'submitted'\`,
    ['reverted', now(), id]
  );
  refreshAll();
}

export async function reviewReceiptAction(id, decision, reason) {`,
  ],
]);

// status tone + labels for a voided commission
edit('components/StatusBadge.jsx', [
  [
    `  confirmed: 'bg-[#e4efe1] text-[#315b32]',`,
    `  confirmed: 'bg-[#e4efe1] text-[#315b32]',
  void: 'bg-[#ecebe4] text-[#55584a]',`,
  ],
]);
edit('lib/i18n.js', [
  [
    `  confirmed: { ar: 'مؤكدة', en: 'Confirmed' },`,
    `  confirmed: { ar: 'مؤكدة', en: 'Confirmed' },
  void: { ar: 'ملغاة', en: 'Voided' },`,
  ],
]);

// 13) receipt rejection: the reason field is always visible, and the result is reported
edit('components/BillingAdmin.jsx', [
  [
    `  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const router = useRouter();
  const move = (decision, note) =>
    start(async () => {
      await reviewReceiptAction(id, decision, note);
      router.refresh();
    });`,
    `  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [done, setDone] = useState('');
  const router = useRouter();
  const move = (decision, note) =>
    start(async () => {
      await reviewReceiptAction(id, decision, note);
      setDone(decision === 'confirm' ? (ar ? 'اتأكد' : 'Confirmed') : ar ? 'اترفض' : 'Rejected');
      router.refresh();
    });`,
  ],
  [
    `      {rejecting ? (
        <div className="flex gap-2">
          <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder={ar ? 'سبب الرفض' : 'Reason'} className="field text-xs" />
          <button disabled={pending} onClick={() => move('reject', reason)} className="btn btn-sm bg-clay text-white">
            {ar ? 'رفض' : 'Reject'}
          </button>
        </div>
      ) : null}`,
    `      {rejecting ? (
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
      {done ? <p className="text-[0.68rem] font-bold text-[#315b32]">{done}</p> : null}`,
  ],
  [
    `        <button disabled={pending} onClick={() => move('confirm')} className="btn btn-primary btn-sm">`,
    `        <button type="button" disabled={pending} onClick={() => move('confirm')} className="btn btn-primary btn-sm">`,
  ],
  [
    `        <button disabled={pending} onClick={() => setRejecting((prev) => !prev)} className="btn btn-ghost btn-sm text-clay">`,
    `        <button type="button" disabled={pending} onClick={() => setRejecting((prev) => !prev)} className="btn btn-ghost btn-sm text-clay">`,
  ],
]);

// 15b) client guard against a double tap on send
edit('components/BillingAdmin.jsx', [
  [
    `      <button disabled={pending || busy || !mediaUrl || disabled} className="btn btn-primary btn-sm w-full">`,
    `      <button disabled={pending || busy || !mediaUrl || disabled || state?.ok} className="btn btn-primary btn-sm w-full">`,
  ],
]);

// 16b) admin UI for the revert
edit('app/app/admin/billing/page.js', [
  [
    `                  <CommissionStatusControls id={entry.id} status={entry.status} locale={locale} />
                  <AdjustCommission id={entry.id} amount={entry.amount} locale={locale} />`,
    `                  <CommissionStatusControls id={entry.id} status={entry.status} locale={locale} />
                  <div className="flex items-center gap-3">
                    <AdjustCommission id={entry.id} amount={entry.amount} locale={locale} />
                    {entry.status !== 'void' ? <RevertRental id={entry.id} locale={locale} /> : null}
                  </div>`,
  ],
  [
    `import { CommissionStatusControls, AdjustCommission`,
    `import { CommissionStatusControls, AdjustCommission, RevertRental`,
  ],
]);
