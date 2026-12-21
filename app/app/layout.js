import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Compass, Heart, Inbox, UserRound, Home, Building2, Plus, ShieldCheck, LogOut } from 'lucide-react';
import BottomNav from '@/components/BottomNav';
import LocaleSwitch from '@/components/LocaleSwitch';
import { currentUser } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { logoutAction } from '@/lib/actions';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: { absolute: 'رواق · Riwaq' },
  robots: { index: false, follow: false },
};

const ICONS = { home: Home, explore: Compass, listings: Building2, add: Plus, saved: Heart, inbox: Inbox, account: UserRound, admin: ShieldCheck };

export default async function AppLayout({ children }) {
  const user = await currentUser();
  if (!user) redirect('/login');
  const locale = await getLocale();

  const nav =
    user.role === 'broker'
      ? [
          ['/app', 'overview', 'home'],
          ['/app/listings', 'my_listings', 'listings'],
          ['/app/listings/new', 'add_listing', 'add'],
          ['/app/commissions', 'commissions', 'saved'],
          ['/app/packages', 'packages', 'admin'],
          ['/app/inbox', 'inbox', 'inbox'],
          ['/app/account', 'account', 'account'],
        ]
      : user.role === 'admin'
      ? [
          ['/app', 'overview', 'home'],
          ['/app/listings', 'my_listings', 'listings'],
          ['/app/admin', 'admin_queue', 'admin'],
          ['/app/inbox', 'inbox', 'inbox'],
          ['/app/account', 'account', 'account'],
        ]
      : [
          ['/app', 'overview', 'home'],
          ['/explore', 'explore', 'explore'],
          ['/app/saved', 'saved_items', 'saved'],
          ['/app/inbox', 'inbox', 'inbox'],
          ['/app/account', 'account', 'account'],
        ];

  const sideNav =
    user.role === 'admin'
      ? [
          ['/app', 'overview', 'home'],
          ['/app/admin', 'admin_queue', 'admin'],
          ['/app/admin/brokers', 'admin_brokers', 'listings'],
          ['/app/admin/categories', 'admin_categories', 'add'],
          ['/app/admin/billing', 'billing', 'saved'],
          ['/app/admin/settings', 'settings', 'add'],
          ['/app/listings', 'my_listings', 'listings'],
          ['/app/inbox', 'inbox', 'inbox'],
          ['/app/account', 'account', 'account'],
        ]
      : nav;

  return (
    <div className="min-h-dvh bg-cream lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e hairline bg-shell p-4 lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-2 py-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-base font-black text-cream">ر</span>
          <span className="font-display text-lg font-extrabold">
            {t(locale, 'brand')}
            {locale === 'en' ? null : (
              <span className="ms-1.5 text-[0.72rem] font-bold tracking-[0.2em] text-muted">RIWAQ</span>
            )}
          </span>
        </Link>

        <nav className="mt-4 flex flex-1 flex-col gap-1">
          {sideNav.map(([href, label, icon]) => {
            const Icon = ICONS[icon] || Home;
            return (
              <Link
                key={href + label}
                href={href}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-ink-soft transition hover:bg-sand"
              >
                <Icon size={17} className="text-muted" />
                {t(locale, label)}
              </Link>
            );
          })}
        </nav>

        <div className="mt-3 rounded-2xl bg-sand/70 p-3">
          <p className="text-[0.72rem] font-bold text-muted">{t(locale, 'signed_in_as')}</p>
          <p className="mt-0.5 truncate text-sm font-extrabold">{user.name}</p>
          <p className="text-[0.72rem] font-bold text-brass">{t(locale, user.role === 'admin' ? 'admin_role' : user.role === 'broker' ? 'broker_role' : 'tenant')}</p>
          <div className="mt-2 flex items-center gap-1.5">
            <LocaleSwitch locale={locale} />
            <form action={logoutAction}>
              <button className="tap-target grid place-items-center rounded-full border border-ink/10 bg-white px-2.5 text-ink-soft" aria-label={t(locale, 'logout')}>
                <LogOut size={15} className="rtl:-scale-x-100" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b hairline bg-cream px-4 lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-sm font-black text-cream">ر</span>
            <span className="font-display text-base font-extrabold">{t(locale, 'brand')}</span>
          </Link>
          <div className="ms-auto flex items-center gap-2">
            <LocaleSwitch locale={locale} />
            <span className="grid h-9 w-9 place-items-center rounded-full bg-sand text-ink-soft" title={user.name}>
              <UserRound size={16} />
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-10">{children}</main>
      </div>

      <BottomNav
        items={nav.map(([href, label, icon]) => ({ href, label: t(locale, label), icon }))}
        moreLabel={locale === 'en' ? 'More' : 'المزيد'}
      />
    </div>
  );
}
