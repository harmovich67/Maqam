'use client';

import { useState } from 'react';
import { FileWarning } from 'lucide-react';

// receipt photo in the admin list: big enough to recognise, with a readable
// fallback when the stored image is gone
export default function ReceiptThumb({ src, locale, label }) {
  const ar = locale !== 'en';
  const [broken, setBroken] = useState(false);

  if (broken || !src) {
    return (
      <div className="grid h-24 w-24 shrink-0 place-items-center gap-1 rounded-xl bg-sand text-center text-[0.55rem] font-bold text-muted">
        <FileWarning size={16} />
        {ar ? 'الصورة مش موجودة' : 'image missing'}
      </div>
    );
  }

  return (
    <a
      href={src}
      target="_blank"
      rel="noreferrer"
      className="group relative block h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-sand ring-1 ring-ink/10"
      aria-label={label}
    >
      <img src={src} alt={label} onError={() => setBroken(true)} className="h-full w-full object-cover" />
      <span className="absolute inset-x-0 bottom-0 bg-night/60 py-0.5 text-center text-[0.55rem] font-bold text-cream">
        {ar ? 'افتح' : 'open'}
      </span>
    </a>
  );
}
