import Link from 'next/link';
import LocaleSwitch from './LocaleSwitch';
import { currentUser } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { logoutAction } from '@/lib/actions';

export default async function SiteHeader({ tone = 'light' }) {
  const locale = await getLocale();
  const user = await currentUser();
  const dark = tone === 'dark';

  return (
    <header
      className={`sticky top-0 z-40 ${dark ? 'glass-dark border-b border-white/10' : 'glass border-b hairline'}`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span
            className={`grid h-9 w-9 place-items-center rounded-xl text-base font-black ${
              dark ? 'bg-brass text-night' : 'bg-ink text-cream'
            }`}
          >
            ر
          </span>
          <span className={`font-display text-lg font-extrabold ${dark ? 'text-cream' : 'text-ink'}`}>
            {t(locale, 'brand')}
            {locale === 'en' ? null : (
              <span className={`ms-1.5 text-[0.72rem] font-bold tracking-[0.2em] ${dark ? 'text-brass-soft' : 'text-muted'}`}>
                RIWAQ
              </span>
            )}
          </span>
        </Link>

        <nav className={`ms-4 hidden items-center gap-1 text-sm font-semibold md:flex ${dark ? 'text-cream/70' : 'text-ink-soft'}`}>
          <Link className={`rounded-full px-3 py-2 ${dark ? 'hover:bg-white/10' : 'hover:bg-sand'}`} href="/explore">
            {t(locale, 'explore')}
          </Link>
          <Link className={`rounded-full px-3 py-2 ${dark ? 'hover:bg-white/10' : 'hover:bg-sand'}`} href="/#how">
            {t(locale, 'how_it_works')}
          </Link>
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <LocaleSwitch locale={locale} tone={dark ? 'dark' : 'light'} />
          {user ? (
            <>
              <Link href="/app" className="btn btn-sm btn-brass">
                {t(locale, 'open_app')}
              </Link>
              <form action={logoutAction} className="hidden sm:block">
                <button className={`tap-target rounded-full px-3 text-xs font-bold ${dark ? 'text-cream/70' : 'text-muted'}`}>
                  {t(locale, 'logout')}
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={`hidden text-sm font-bold sm:block ${dark ? 'text-cream/80' : 'text-ink-soft'}`}>
                {t(locale, 'login')}
              </Link>
              <Link href="/signup" className="btn btn-sm btn-primary">
                {t(locale, 'signup')}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
