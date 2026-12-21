import fs from 'node:fs';

const edit = (path, pairs) => {
  let s = fs.readFileSync(path, 'utf8');
  for (const [oldText, newText] of pairs) {
    if (!s.includes(oldText)) {
      console.log('MISS', path, oldText.slice(0, 60));
      continue;
    }
    s = s.replace(oldText, newText);
  }
  fs.writeFileSync(path, s);
  console.log('ok', path);
};

// 1) login: no demo credentials in production
edit('components/AuthForm.jsx', [
  [
    `const DEMOS = [`,
    `const SHOW_DEMO = process.env.NEXT_PUBLIC_DEMO === '1';

const DEMOS = [`,
  ],
  [
    `  const [email, setEmail] = useState(mode === 'login' ? 'broker@riwaq.app' : '');
  const [password, setPassword] = useState(mode === 'login' ? 'Riwaq@2026' : '');`,
    `  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');`,
  ],
  [
    `      {mode === 'login' ? (
        <div className="space-y-2 rounded-2xl border border-dashed border-ink/15 bg-white/60 p-3.5">`,
    `      {mode === 'login' && SHOW_DEMO ? (
        <div className="space-y-2 rounded-2xl border border-dashed border-ink/15 bg-white/60 p-3.5">`,
  ],
]);

// 2) packages: never disable the request button; the action explains why
edit('app/app/packages/page.js', [
  [
    `<PackageRequestButton packageKey={pack.key} locale={locale} disabled={due > 0 || pending} />`,
    `<PackageRequestButton packageKey={pack.key} locale={locale} blocked={due > 0 || pending} />`,
  ],
]);
edit('components/BillingControls.jsx', [
  [
    `export function PackageRequestButton({ packageKey, locale, disabled }) {`,
    `export function PackageRequestButton({ packageKey, locale, blocked }) {`,
  ],
  [
    `      <button disabled={pending || disabled} className="btn btn-primary btn-sm w-full">
        {pending ? '…' : ar ? 'اطلب الباقة' : 'Request package'}
      </button>`,
    `      {blocked ? (
        <p className="mb-2 text-[0.66rem] font-semibold text-muted">
          {ar ? 'الطلب هيتسجل، والإدارة بتراجعه قبل التفعيل.' : 'Your request is recorded and reviewed by admin before activation.'}
        </p>
      ) : null}
      <button disabled={pending} className="btn btn-primary btn-sm w-full">
        {pending ? '…' : ar ? 'اطلب الباقة' : 'Request package'}
      </button>`,
  ],
]);

// 4) listing form: accept any sensible integer and say why a value is refused
edit('components/ListingForm.jsx', [
  [
    `<input id="price_monthly" name="price_monthly" type="number" inputMode="numeric" min="0" step="500" required defaultValue={listing?.price_monthly || ''} className="field" dir="ltr" />`,
    `<input id="price_monthly" name="price_monthly" type="number" inputMode="numeric" min="1" step="1" required defaultValue={listing?.price_monthly || ''} className="field" dir="ltr" />`,
  ],
  [
    `<input id="area_m2" name="area_m2" type="number" inputMode="numeric" min="0" defaultValue={listing?.area_m2 || ''} className="field" dir="ltr" />`,
    `<input id="area_m2" name="area_m2" type="number" inputMode="numeric" min="1" step="1" defaultValue={listing?.area_m2 || ''} className="field" dir="ltr" />`,
  ],
  [
    `  const [videoUrl, setVideoUrl] = useState(listing?.video_url || '');`,
    `  const [videoUrl, setVideoUrl] = useState(listing?.video_url || '');
  const [fieldError, setFieldError] = useState('');`,
  ],
  [
    `      {state?.error ? (
        <p className="rounded-xl bg-[#f6e0da] px-3 py-2 text-xs font-bold text-[#8c3a25]">
          {locale === 'en' ? 'Check the required fields and try again.' : 'راجع الحقول المطلوبة وحاول تاني.'}
        </p>
      ) : null}`,
    `      {fieldError || state?.error ? (
        <p className="rounded-xl bg-[#f6e0da] px-3 py-2 text-xs font-bold text-[#8c3a25]">
          {fieldError || (locale === 'en' ? 'Check the required fields and try again.' : 'راجع الحقول المطلوبة وحاول تاني.')}
        </p>
      ) : null}`,
  ],
  [
    `<input id="price_monthly" name="price_monthly" type="number" inputMode="numeric" min="1" step="1" required defaultValue={listing?.price_monthly || ''} className="field" dir="ltr" />`,
    `<input id="price_monthly" name="price_monthly" type="number" inputMode="numeric" min="1" step="1" required defaultValue={listing?.price_monthly || ''} className="field" dir="ltr" onInvalid={(event) => { event.preventDefault(); setFieldError(locale === 'en' ? 'Rent must be a whole number, 1 EGP or more.' : 'الإيجار لازم يكون رقم صحيح، جنيه واحد أو أكتر.'); }} onInput={() => setFieldError('')} />`,
  ],
]);

// 5) live room: one state at a time
edit('components/LiveRoom.jsx', [
  [
    `        {!remoteLive ? (
          <video
            ref={localVideo}`,
    `        {!remoteLive && !error ? (
          <video
            ref={localVideo}`,
  ],
  [
    `        {!remoteLive && status !== 'ended' ? (`,
    `        {!remoteLive && !error && status !== 'ended' ? (`,
  ],
  [
    `        {!camOn && !remoteLive ? (`,
    `        {!camOn && !remoteLive && !error ? (`,
  ],
  [
    `      {error ? (
        <p className="mx-4 mt-2 rounded-xl bg-[#f6e0da] px-3 py-2 text-[0.7rem] font-bold text-[#8c3a25]">{error}</p>
      ) : null}`,
    `      {error ? (
        <div className="mx-3 mt-2 rounded-xl bg-[#f6e0da] px-3 py-2 text-[0.72rem] font-bold text-[#8c3a25]">
          <p>{error}</p>
          <button onClick={() => window.location.reload()} className="mt-1.5 underline underline-offset-4">
            {ar ? 'جرّب تاني' : 'Try again'}
          </button>
        </div>
      ) : null}`,
  ],
]);

// 6) 3D: chip selection state + english hotspot labels
edit('components/Tour3D.jsx', [
  [
    `<Apartment3D preset={preset} presets={presets} onReady={onReady} />`,
    `<Apartment3D preset={preset} presets={presets} onReady={onReady} labels={labels} />`,
  ],
  [
    `          <button
            key={key}
            type="button"
            onClick={() => setPreset(key)}`,
    `          <button
            key={key}
            type="button"
            aria-pressed={preset === key}
            aria-label={label}
            onClick={() => setPreset(key)}`,
  ],
]);
edit('components/Apartment3D.jsx', [
  [
    `function Scene({ preset, presets, onReady }) {`,
    `function Scene({ preset, presets, onReady, labels }) {`,
  ],
  [
    `        { key: 'living', label: 'الصالة', at: [-2.3, 1.75, 0.4] },
        { key: 'kitchen', label: 'المطبخ', at: [2.4, 1.9, 1.2] },
        { key: 'bedroom', label: 'غرفة النوم', at: [2.5, 1.8, -1.6] },
        { key: 'balcony', label: 'البلكونة', at: [-2.0, 1.6, 3.9] },`,
    `        { key: 'living', label: labels?.living || 'الصالة', at: [-2.3, 1.75, 0.4] },
        { key: 'kitchen', label: labels?.kitchen || 'المطبخ', at: [2.4, 1.9, 1.2] },
        { key: 'bedroom', label: labels?.bedroom || 'غرفة النوم', at: [2.5, 1.8, -1.6] },
        { key: 'balcony', label: labels?.balcony || 'البلكونة', at: [-2.0, 1.6, 3.9] },`,
  ],
  [
    `export default function Apartment3D({ preset = 'overview', presets, onReady }) {`,
    `export default function Apartment3D({ preset = 'overview', presets, onReady, labels }) {`,
  ],
  [
    `        <Scene preset={preset} presets={presets} onReady={onReady} />`,
    `        <Scene preset={preset} presets={presets} onReady={onReady} labels={labels} />`,
  ],
]);

// 8 + 10) inbox: clear the fixed bar and let the whatsapp button wrap
edit('app/app/inbox/page.js', [
  [
    `                    {item.broker_phone ? (
                      <div className="mt-2 flex gap-2">
                        <a href={\`tel:\${item.broker_phone}\`} className="btn btn-ghost btn-sm" dir="ltr">`,
    `                    {item.broker_phone ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <a href={\`tel:\${item.broker_phone}\`} className="btn btn-ghost btn-sm" dir="ltr">`,
  ],
  [
    `                          href={\`https://wa.me/\${item.broker_phone.replace(/\\D/g, '')}\`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-ghost btn-sm"`,
    `                          href={\`https://wa.me/\${item.broker_phone.replace(/\\D/g, '')}\`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-ghost btn-sm shrink-0"`,
  ],
  [
    `                  <a href={\`https://wa.me/\${String(item.phone).replace(/\\D/g, '')}\`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">`,
    `                  <a href={\`https://wa.me/\${String(item.phone).replace(/\\D/g, '')}\`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm shrink-0">`,
  ],
]);

// 11) billing: count dues, not history
edit('lib/queries.js', [
  [
    `       COUNT(c.id) AS entries`,
    `       SUM(CASE WHEN c.status = 'due' THEN 1 ELSE 0 END) AS entries`,
  ],
]);
edit('app/app/admin/billing/page.js', [
  [
    `{broker.company || '—'} · {broker.entries} {ar ? 'حركة' : 'entries'}`,
    `{broker.company || '—'} · {broker.entries || 0} {ar ? 'مستحقة' : 'due'}`,
  ],
]);

// 12) live tour request: visible message instead of a silent native block
edit('components/LiveTourRequest.jsx', [
  [
    `  const [mode, setMode] = useState('now');`,
    `  const [mode, setMode] = useState('now');
  const [fieldError, setFieldError] = useState('');`,
  ],
  [
    `      {state?.error ? (`,
    `      {fieldError ? <p className="text-xs font-bold text-clay">{fieldError}</p> : null}

      {state?.error ? (`,
  ],
  [
    `          <input id="lt-name" name="name" defaultValue={defaults.name || ''} required className="field" />`,
    `          <input id="lt-name" name="name" defaultValue={defaults.name || ''} required className="field" onInvalid={(event) => { event.preventDefault(); setFieldError(ar ? 'اكتب اسمك.' : 'Your name is needed.'); }} onInput={() => setFieldError('')} />`,
  ],
  [
    `          <input id="lt-phone" name="phone" type="tel" dir="ltr" defaultValue={defaults.phone || ''} required className="field" />`,
    `          <input id="lt-phone" name="phone" type="tel" dir="ltr" defaultValue={defaults.phone || ''} required className="field" onInvalid={(event) => { event.preventDefault(); setFieldError(ar ? 'اكتب رقم موبايلك.' : 'Your phone number is needed.'); }} onInput={() => setFieldError('')} />`,
  ],
]);
