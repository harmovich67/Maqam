'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Globe } from 'lucide-react';
import { setLocaleAction } from '@/lib/actions';

export default function LocaleSwitch({ locale, tone = 'light' }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const next = locale === 'ar' ? 'en' : 'ar';
  const dark = tone === 'dark';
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
      className={`hdr-btn ${dark ? 'hdr-line-dark' : 'hdr-line-light'} ${pending ? 'opacity-50' : ''}`}
    >
      <Globe size={15} aria-hidden="true" />
      <span className="sm:hidden">{locale === 'ar' ? 'EN' : 'ع'}</span>
      <span className="hidden sm:inline">{locale === 'ar' ? 'English' : 'العربية'}</span>
    </button>
  );
}
