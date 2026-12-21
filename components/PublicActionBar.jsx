'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { LogIn, Compass, UserPlus, LayoutDashboard, UserRound } from 'lucide-react';
import { t } from '@/lib/i18n';

// mobile-only tab bar for the public pages: three actions, native app feel
export default function PublicActionBar({ locale, signedIn }) {
  const pathname = usePathname();
  const actions = signedIn
    ? [
        { href: '/app', label: t(locale, 'open_app'), icon: LayoutDashboard },
        { href: '/explore', label: t(locale, 'explore'), icon: Compass },
        { href: '/app/account', label: t(locale, 'account'), icon: UserRound },
      ]
    : [
        { href: '/login', label: t(locale, 'login'), icon: LogIn },
        { href: '/explore', label: t(locale, 'explore'), icon: Compass },
        { href: '/signup', label: t(locale, 'signup'), icon: UserPlus },
      ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/[0.08] bg-cream/85 backdrop-blur-xl backdrop-saturate-150 bottom-safe lg:hidden"
      aria-label={locale === 'en' ? 'Quick actions' : 'روابط سريعة'}
    >
      <ul className="mx-auto flex max-w-md items-stretch px-2 pb-1 pt-1.5">
        {actions.map((action) => {
          const Icon = action.icon;
          const active = action.href === '/app' ? pathname === '/app' : pathname.startsWith(action.href);
          return (
            <li key={action.href} className="min-w-0 flex-1">
              <Link
                href={action.href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1 text-[0.63rem] font-bold leading-none transition-colors duration-200 ${
                  active ? 'text-brass' : 'text-muted hover:text-ink-soft'
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="public-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-x-2 inset-y-1 rounded-2xl bg-brass/12"
                  />
                ) : null}
                <span className="relative">
                  <Icon size={22} strokeWidth={active ? 2.4 : 1.9} />
                </span>
                <span className="relative max-w-full truncate">{action.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
