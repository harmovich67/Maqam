'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Compass, Heart, Inbox, UserRound, Home, Building2, Plus, ShieldCheck, MoreHorizontal, X } from 'lucide-react';

const ICONS = { home: Home, explore: Compass, listings: Building2, add: Plus, saved: Heart, inbox: Inbox, account: UserRound, admin: ShieldCheck };

function NavLink({ item, pathname, onNavigate }) {
  const Icon = ICONS[item.icon] || Home;
  const active = item.href === '/app' ? pathname === '/app' : pathname.startsWith(item.href);
  const primary = item.icon === 'add';
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`flex min-w-0 flex-col items-center gap-1 rounded-2xl px-0.5 py-1.5 text-[0.72rem] font-bold leading-[1.15] transition ${
        active ? 'text-ink' : 'text-muted'
      }`}
    >
      <span
        className={
          primary
            ? 'grid h-11 w-11 -translate-y-2.5 place-items-center rounded-2xl bg-ink text-cream shadow-[0_10px_24px_-12px_rgba(20,21,15,0.9)]'
            : `grid h-8 w-10 place-items-center rounded-full ${active ? 'bg-sand text-ink' : ''}`
        }
      >
        <Icon size={primary ? 20 : 18} strokeWidth={2.2} />
      </span>
      <span className={`max-w-full whitespace-nowrap ${primary ? '-mt-2' : ''}`}>{item.label}</span>
    </Link>
  );
}

export default function BottomNav({ items, moreLabel = 'المزيد' }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // keep the bar to five slots on a 390px phone: two leading tabs, the add
  // button, one trailing tab, and a "more" sheet for the rest
  let visible = items;
  let overflow = [];
  if (items.length > 5) {
    const addIndex = items.findIndex((item) => item.icon === 'add');
    if (addIndex > -1) {
      const head = items.slice(0, 2);
      const tail = items.slice(2).filter((item) => item.icon !== 'add');
      visible = [...head, items[addIndex], tail[0]].filter(Boolean);
      overflow = tail.slice(1);
    } else {
      visible = items.slice(0, 4);
      overflow = items.slice(4);
    }
  }

  return (
    <>
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm lg:hidden"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 30 }}
              className="absolute inset-x-3 bottom-24 rounded-[1.6rem] bg-cream p-2 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between px-2 pb-1 pt-1">
                <span className="text-[0.72rem] font-black uppercase tracking-wider text-muted">{moreLabel}</span>
                <button type="button" onClick={() => setOpen(false)} className="tap-target grid h-8 w-8 place-items-center rounded-full bg-sand text-ink">
                  <X size={15} />
                </button>
              </div>
              <ul className="grid gap-1">
                {overflow.map((item) => {
                  const Icon = ICONS[item.icon] || Home;
                  const active = pathname.startsWith(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-bold ${active ? 'bg-sand text-ink' : 'text-ink-soft'}`}
                      >
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-white ring-1 ring-ink/10">
                          <Icon size={17} strokeWidth={2.2} />
                        </span>
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t hairline bg-cream/97 backdrop-blur-xl backdrop-saturate-150 bottom-safe lg:hidden">
        <ul className="mx-auto flex max-w-md items-stretch justify-between gap-0.5 px-1.5 pt-1.5">
          {visible.map((item) => (
            <li key={item.href} className="min-w-0 flex-1">
              <NavLink item={item} pathname={pathname} />
            </li>
          ))}
          {overflow.length ? (
            <li className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="flex w-full min-w-0 flex-col items-center gap-1 rounded-2xl px-0.5 py-1.5 text-[0.72rem] font-bold leading-[1.15] text-muted"
                aria-label={moreLabel}
              >
                <span className="grid h-8 w-10 place-items-center rounded-full">
                  <MoreHorizontal size={18} strokeWidth={2.2} />
                </span>
                <span className="max-w-full whitespace-nowrap">{moreLabel}</span>
              </button>
            </li>
          ) : null}
        </ul>
      </nav>
    </>
  );
}
