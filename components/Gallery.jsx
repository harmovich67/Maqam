'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, X, Images } from 'lucide-react';

export default function Gallery({ photos, title }) {
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const trackRef = useRef(null);

  const go = (next) => {
    const clamped = Math.max(0, Math.min(photos.length - 1, next));
    setIndex(clamped);
    const track = trackRef.current;
    if (track) {
      const card = track.children[clamped];
      if (card) card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  return (
    <div className="relative">
      <div
        ref={trackRef}
        className="no-scrollbar snap-x-mandatory flex gap-3 overflow-x-auto rounded-[1.8rem]"
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.round(Math.abs(el.scrollLeft) / (el.clientWidth * 0.86 + 12));
          setIndex(Math.max(0, Math.min(photos.length - 1, i)));
        }}
      >
        {photos.map((photo, i) => (
          <button
            key={photo.id || i}
            type="button"
            onClick={() => {
              setIndex(i);
              setFull(true);
            }}
            className="snap-start-item relative aspect-[4/3] w-[86%] shrink-0 overflow-hidden rounded-[1.8rem] bg-sand sm:aspect-[16/10] sm:w-[70%]"
            aria-label={`${title} ${i + 1}`}
          >
            <Image
              src={photo.url}
              alt={`${title} ${i + 1}`}
              fill
              priority={i === 0}
              sizes="(max-width: 640px) 86vw, 60vw"
              className="object-cover"
              unoptimized
            />
          </button>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-1/2 hidden -translate-y-1/2 justify-between px-2 sm:flex">
        <button
          type="button"
          onClick={() => go(index - 1)}
          className="pointer-events-auto tap-target grid place-items-center rounded-full bg-white/85 text-ink shadow-sm backdrop-blur disabled:opacity-30"
          disabled={index === 0}
          aria-label="previous"
        >
          <ChevronLeft size={18} className="rtl:rotate-180" />
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          className="pointer-events-auto tap-target grid place-items-center rounded-full bg-white/85 text-ink shadow-sm backdrop-blur disabled:opacity-30"
          disabled={index === photos.length - 1}
          aria-label="next"
        >
          <ChevronRight size={18} className="rtl:rotate-180" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between px-1">
        <div className="flex gap-1.5">
          {photos.map((p, i) => (
            <span
              key={p.id || i}
              className={`h-1.5 rounded-full transition-all ${i === index ? 'w-6 bg-ink' : 'w-1.5 bg-ink/20'}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setFull(true)}
          className="flex items-center gap-1.5 text-xs font-bold text-muted"
        >
          <Images size={14} />
          {index + 1}/{photos.length}
        </button>
      </div>

      <AnimatePresence>
        {full ? (
          <motion.div
            className="fixed inset-0 z-50 bg-night/95 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFull(false)}
          >
            <button
              type="button"
              className="tap-target absolute end-4 top-4 z-10 grid place-items-center rounded-full bg-white/15 text-cream"
              aria-label="close"
            >
              <X size={20} />
            </button>
            <motion.div
              key={index}
              className="relative mx-auto mt-10 aspect-[4/3] w-full max-w-3xl overflow-hidden rounded-2xl"
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
            >
              <Image src={photos[index].url} alt={title} fill sizes="100vw" className="object-contain" unoptimized />
            </motion.div>
            <div className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-3" onClick={(e) => e.stopPropagation()}>
              <button type="button" onClick={() => go(index - 1)} className="btn btn-ghost btn-sm">‹</button>
              <span className="text-sm font-bold text-cream">{index + 1} / {photos.length}</span>
              <button type="button" onClick={() => go(index + 1)} className="btn btn-ghost btn-sm">›</button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
