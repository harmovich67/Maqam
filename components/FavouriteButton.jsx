'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { toggleFavouriteAction } from '@/lib/actions';

export default function FavouriteButton({ listingId, initial = false, floating = true, label }) {
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <button
      type="button"
      aria-label={label || 'save'}
      aria-pressed={saved}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        start(async () => {
          const result = await toggleFavouriteAction(listingId);
          if (result?.needLogin) {
            router.push('/login');
            return;
          }
          setSaved(Boolean(result?.saved));
          router.refresh();
        });
      }}
      className={
        floating
          ? `tap-target grid h-10 w-10 place-items-center rounded-full border border-white/40 backdrop-blur-md transition ${
              saved ? 'bg-clay text-white' : 'bg-black/25 text-white hover:bg-black/40'
            } ${pending ? 'opacity-70' : ''}`
          : `btn btn-ghost btn-sm ${saved ? 'text-clay' : ''}`
      }
    >
      <Heart size={17} fill={saved ? 'currentColor' : 'none'} strokeWidth={2.2} />
      {!floating && <span>{label}</span>}
    </button>
  );
}
