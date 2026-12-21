'use client';

import { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'motion/react';
import { Box, Move3d } from 'lucide-react';

const Apartment3D = dynamic(() => import('./Apartment3D'), {
  ssr: false,
  loading: () => null,
});

const PRESETS = {
  overview: { position: [7.6, 6.4, 8.6], target: [0, 1, 0] },
  living: { position: [2.9, 1.7, 2.5], target: [-2.8, 1.15, -0.4] },
  kitchen: { position: [0.1, 1.75, 0.4], target: [3.1, 1.0, 2.2] },
  bedroom: { position: [0.5, 1.7, 0.85], target: [3.2, 1.0, -1.7] },
  balcony: { position: [-2.0, 2.6, -1.8], target: [-2.0, 0.9, 3.6] },
};

export default function Tour3D({ locale, labels }) {
  const [preset, setPreset] = useState('overview');
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const holder = useRef(null);

  useEffect(() => {
    const node = holder.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const presets = useMemo(() => PRESETS, []);

  const tabs = [
    ['overview', locale === 'en' ? 'Whole unit' : 'الوحدة'],
    ['living', labels.living],
    ['kitchen', labels.kitchen],
    ['bedroom', labels.bedroom],
    ['balcony', labels.balcony],
  ];

  return (
    <div ref={holder} className="overflow-hidden rounded-[1.8rem] bg-night ring-1 ring-ink/10">
      <div className="relative h-[320px] sm:h-[420px] lg:h-[460px]">
        {visible ? (
          <Apartment3D preset={preset} presets={presets} onReady={onReady} labels={labels} />
        ) : null}

        {!ready ? (
          <div className="absolute inset-0 grid place-items-center bg-night">
            <div className="flex flex-col items-center gap-3 text-cream/70">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2.6, ease: 'linear' }}
                className="grid h-12 w-12 place-items-center rounded-2xl border border-white/15"
              >
                <Box size={20} />
              </motion.div>
              <p className="text-xs font-bold">
                {locale === 'en' ? 'Building the walkthrough…' : 'بنبني الجولة…'}
              </p>
            </div>
          </div>
        ) : null}

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <span className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-night/70 px-2.5 py-1 text-[0.72rem] font-bold text-cream backdrop-blur">
            <Move3d size={12} />
            {locale === 'en' ? 'Drag to look around' : 'اسحب للف والدوران'}
          </span>
          <span className="pointer-events-auto rounded-full bg-night/70 px-2.5 py-1 text-[0.72rem] font-bold text-cream backdrop-blur">
            {locale === 'en' ? 'Real unit model' : 'موديل الوحدة'}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 p-3">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={preset === key}
            aria-label={label}
            onClick={() => setPreset(key)}
            className={`tap-target shrink-0 rounded-full px-3.5 text-xs font-bold transition ${
              preset === key ? 'bg-brass text-night' : 'bg-white/10 text-cream/75 hover:bg-white/20'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <AnimatePresence />
    </div>
  );
}
