'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { setLocaleAction } from '@/lib/actions';

export default function LocaleSwitch({ locale, tone = 'light' }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const next = locale === 'ar' ? 'en' : 'ar';
  return (
    <button
      type="button"
      aria-label={locale === 'ar' ? 'Switch to English' : 'التبديل للعربية'}
      onClick={() =>
        start(async () => {
          await setLocaleAction(next);
          router.refresh();
        })
      }
      className={`tap-target inline-flex items-center gap-1.5 rounded-full px-3 text-xs font-bold transition ${
        tone === 'dark'
          ? 'bg-white/10 text-cream hover:bg-white/20'
          : 'border border-ink/10 bg-white/70 text-ink-soft hover:bg-white'
      } ${pending ? 'opacity-50' : ''}`}
    >
      <span className="text-[0.95rem] leading-none">{locale === 'ar' ? 'EN' : 'ع'}</span>
      <span className="hidden sm:inline">{locale === 'ar' ? 'English' : 'العربية'}</span>
    </button>
  );
}
