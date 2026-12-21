import Link from 'next/link';
import { t } from '@/lib/i18n';

export default function PublicFooter({ locale }) {
  const links = [
    ['/explore', t(locale, 'explore')],
    ['/login', t(locale, 'login')],
    ['/signup', t(locale, 'signup')],
  ];

  return (
    <footer className="mt-16 px-4 pb-28 sm:px-6 lg:pb-10">
      <div className="mx-auto max-w-6xl">
        <div className="h-px w-full bg-ink/[0.07]" />
        <div className="mt-4 flex flex-col items-center gap-2 text-center text-[0.72rem] font-medium leading-relaxed text-muted/70 sm:flex-row-reverse sm:items-center sm:justify-between sm:text-start">
          <nav className="flex items-center gap-2.5">
            {links.map(([href, label], i) => (
              <span key={href} className="flex items-center gap-2.5">
                {i > 0 ? <span aria-hidden className="text-ink/15">·</span> : null}
                <Link href={href} className="transition hover:text-ink">
                  {label}
                </Link>
              </span>
            ))}
          </nav>
          <p className="text-muted/60">
            © 2026 {t(locale, 'brand')} · {locale === 'en' ? 'Cairo, Egypt' : 'القاهرة، مصر'}
          </p>
        </div>
      </div>
    </footer>
  );
}
