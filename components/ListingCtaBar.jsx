'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

// the mobile CTA bar steps out of the way while the viewing form is on screen,
// so the form's own submit button is never under it
export default function ListingCtaBar({ locale, title, price, perMonth, label }) {
  const [hidden, setHidden] = useState(false);
  const Arrow = locale === 'en' ? ArrowRight : ArrowLeft;

  useEffect(() => {
    const target = document.querySelector('#contact');
    if (!target || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => setHidden(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: '0px 0px -20% 0px', threshold: 0.05 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 border-t hairline glass p-3 bottom-safe transition-transform duration-300 lg:hidden ${
        hidden ? 'pointer-events-none translate-y-full' : ''
      }`}
      aria-hidden={hidden}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.7rem] font-bold text-muted">{title}</p>
          <p className="font-display text-lg font-extrabold">
            {price}
            <span className="ms-1 text-[0.72rem] font-bold text-muted">{perMonth}</span>
          </p>
        </div>
        <a href="#contact" className="btn btn-primary shrink-0">
          {label}
          <Arrow size={15} className="rtl:-scale-x-100" />
        </a>
      </div>
    </div>
  );
}
