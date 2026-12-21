'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { SlidersHorizontal, X, Search } from 'lucide-react';
import { t } from '@/lib/i18n';

function Fields({ locale, cities, categories, values, idPrefix }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="label" htmlFor={`${idPrefix}-q`}>{t(locale, 'search_placeholder')}</label>
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
          <input id={`${idPrefix}-q`} name="q" defaultValue={values.q || ''} className="field ps-9" placeholder={t(locale, 'search_placeholder')} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor={`${idPrefix}-city`}>{t(locale, 'city')}</label>
        <select id={`${idPrefix}-city`} name="city" defaultValue={values.city || ''} className="field">
          <option value="">{t(locale, 'all_cities')}</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={`${idPrefix}-cat`}>{t(locale, 'type')}</label>
        <select id={`${idPrefix}-cat`} name="category" defaultValue={values.category || ''} className="field">
          <option value="">{t(locale, 'all_types')}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{locale === 'en' ? c.name_en : c.name_ar}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={`${idPrefix}-min`}>{t(locale, 'budget')} (min)</label>
        <input id={`${idPrefix}-min`} name="min" type="number" inputMode="numeric" min="0" step="500" defaultValue={values.min || ''} className="field" placeholder="0" />
      </div>
      <div>
        <label className="label" htmlFor={`${idPrefix}-max`}>{t(locale, 'budget')} (max)</label>
        <input id={`${idPrefix}-max`} name="max" type="number" inputMode="numeric" min="0" step="500" defaultValue={values.max || ''} className="field" placeholder="50000" />
      </div>
      <div>
        <label className="label" htmlFor={`${idPrefix}-rooms`}>{t(locale, 'rooms')}</label>
        <select id={`${idPrefix}-rooms`} name="rooms" defaultValue={values.rooms || ''} className="field">
          <option value="">{t(locale, 'any')}</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>{n}+</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={`${idPrefix}-sort`}>{t(locale, 'sort')}</label>
        <select id={`${idPrefix}-sort`} name="sort" defaultValue={values.sort || 'new'} className="field">
          <option value="new">{t(locale, 'sort_new')}</option>
          <option value="cheap">{t(locale, 'sort_cheap')}</option>
          <option value="big">{t(locale, 'sort_big')}</option>
        </select>
      </div>
      <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-ink/10 bg-white px-3.5 py-3 text-sm font-bold sm:col-span-2">
        <input type="checkbox" name="furnished" value="1" defaultChecked={values.furnished === '1'} className="h-4 w-4 accent-[var(--color-brass)]" />
        {t(locale, 'furnished')}
      </label>
    </div>
  );
}

export default function ExploreFilters({ locale, cities, categories, values = {} }) {
  const [open, setOpen] = useState(false);
  const activeCount = ['city', 'category', 'min', 'max', 'rooms', 'furnished'].filter((k) => values[k]).length;

  return (
    <>
      <div className="hidden lg:block">
        <form action="/explore" className="card sticky top-24 space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-extrabold">{t(locale, 'filter_title')}</h2>
            <Link href="/explore" className="text-xs font-bold text-muted underline-offset-4 hover:underline">
              {t(locale, 'clear')}
            </Link>
          </div>
          <Fields locale={locale} cities={cities} categories={categories} values={values} idPrefix="d" />
          <button className="btn btn-primary w-full">{t(locale, 'apply')}</button>
        </form>
      </div>

      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn btn-ghost btn-sm w-full justify-between"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal size={15} />
            {t(locale, 'filters')}
          </span>
          {activeCount ? (
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 text-[0.7rem] font-black text-cream">
              {activeCount}
            </span>
          ) : null}
        </button>

        <AnimatePresence>
          {open ? (
            <motion.div
              className="fixed inset-0 z-50 flex items-end bg-night/45 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            >
              <motion.div
                className="max-h-[88dvh] w-full overflow-y-auto rounded-t-[2rem] bg-cream p-5 pb-8"
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 320 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-lg font-extrabold">{t(locale, 'filter_title')}</h2>
                  <button type="button" onClick={() => setOpen(false)} className="tap-target grid place-items-center rounded-full bg-sand" aria-label={t(locale, 'close')}>
                    <X size={18} />
                  </button>
                </div>
                <form action="/explore" className="space-y-4" onSubmit={() => setOpen(false)}>
                  <Fields locale={locale} cities={cities} categories={categories} values={values} idPrefix="m" />
                  <div className="flex gap-2 pt-1">
                    <Link href="/explore" className="btn btn-ghost flex-1" onClick={() => setOpen(false)}>
                      {t(locale, 'clear')}
                    </Link>
                    <button className="btn btn-primary flex-[1.4]">{t(locale, 'apply')}</button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </>
  );
}
