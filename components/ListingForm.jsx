'use client';

import { useActionState, useState } from 'react';
import Image from 'next/image';
import { Check, Plus, X } from 'lucide-react';
import PhotoManager from './PhotoManager';
import VideoManager from './VideoManager';
import { createListingAction, updateListingAction } from '@/lib/actions';
import { t } from '@/lib/i18n';

const AMENITIES = ['wifi', 'parking', 'gym', 'pool', 'elevator', 'security', 'balcony', 'ac', 'washer', 'kitchen', 'garden', 'doorman', 'pets'];
const CITIES = ['القاهرة', 'الجيزة', 'الإسكندرية', 'السويس', 'البحر الأحمر'];

export default function ListingForm({ locale, categories, gallery, listing = null, selected = [] }) {
  const action = listing ? updateListingAction : createListingAction;
  const [state, formAction, pending] = useActionState(action, {});
  const [photos, setPhotos] = useState(
    (selected || []).map((item) => (typeof item === 'string' ? { url: item, thumb: item } : item))
  );
  const [custom, setCustom] = useState('');
  const [videoUrl, setVideoUrl] = useState(listing?.video_url || '');
  const [fieldError, setFieldError] = useState('');

  const toggle = (url) => {
    setPhotos((prev) =>
      prev.some((p) => p.url === url) ? prev.filter((p) => p.url !== url) : [...prev, { url, thumb: url }]
    );
  };

  const addCustom = () => {
    const value = custom.trim();
    if (!value) return;
    setPhotos((prev) => [...prev, value]);
    setCustom('');
  };

  return (
    <form action={formAction} className="space-y-6">
      {listing ? <input type="hidden" name="id" value={listing.id} /> : null}
      {photos.map((photo) => (
        <input key={photo.url} type="hidden" name="photos" value={photo.url} />
      ))}
      <input type="hidden" name="photo_thumbs" value={JSON.stringify(photos.map((photo) => photo.thumb || photo.url))} />
      <input type="hidden" name="video_url" value={videoUrl} />

      <section className="card space-y-4 p-5">
        <h2 className="font-display text-base font-extrabold">{locale === 'en' ? 'The basics' : 'الأساسيات'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="title_ar">{t(locale, 'title_ar')}</label>
            <input id="title_ar" name="title_ar" required defaultValue={listing?.title_ar || ''} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="title_en">{t(locale, 'title_en')}</label>
            <input id="title_en" name="title_en" required dir="ltr" defaultValue={listing?.title_en || ''} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="category_id">{t(locale, 'type')}</label>
            <select id="category_id" name="category_id" defaultValue={listing?.category_id || categories[0]?.id} className="field">
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{locale === 'en' ? c.name_en : c.name_ar}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="price_monthly">{t(locale, 'price')}</label>
            <input id="price_monthly" name="price_monthly" type="number" inputMode="numeric" min="1" step="1" required defaultValue={listing?.price_monthly || ''} className="field" dir="ltr" onInvalid={(event) => { event.preventDefault(); setFieldError(locale === 'en' ? 'Rent must be a whole number, 1 EGP or more.' : 'الإيجار لازم يكون رقم صحيح، جنيه واحد أو أكتر.'); }} onInput={() => setFieldError('')} />
          </div>
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="font-display text-base font-extrabold">{t(locale, 'location')}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="city">{t(locale, 'city')}</label>
            <select id="city" name="city" defaultValue={listing?.city || CITIES[0]} className="field">
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="district">{t(locale, 'district')}</label>
            <input id="district" name="district" required defaultValue={listing?.district || ''} className="field" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="address">{t(locale, 'address')}</label>
            <input id="address" name="address" defaultValue={listing?.address || ''} className="field" />
          </div>
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="font-display text-base font-extrabold">{locale === 'en' ? 'Size and rooms' : 'المساحة والغرف'}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="label" htmlFor="area_m2">{t(locale, 'area')} (m²)</label>
            <input id="area_m2" name="area_m2" type="number" inputMode="numeric" min="1" step="1" defaultValue={listing?.area_m2 || ''} className="field" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="rooms">{t(locale, 'rooms')}</label>
            <input id="rooms" name="rooms" type="number" inputMode="numeric" min="0" defaultValue={listing?.rooms || 2} className="field" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="bathrooms">{t(locale, 'baths')}</label>
            <input id="bathrooms" name="bathrooms" type="number" inputMode="numeric" min="0" defaultValue={listing?.bathrooms || 1} className="field" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="floor">{t(locale, 'floor')}</label>
            <input id="floor" name="floor" type="number" inputMode="numeric" min="0" defaultValue={listing?.floor ?? 0} className="field" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="total_floors">{locale === 'en' ? 'Building floors' : 'عدد أدوار العمارة'}</label>
            <input id="total_floors" name="total_floors" type="number" inputMode="numeric" min="0" defaultValue={listing?.total_floors || 1} className="field" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="available_from">{t(locale, 'available_from')}</label>
            <input id="available_from" name="available_from" type="date" defaultValue={(listing?.available_from || '').slice(0, 10)} className="field" />
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-ink/10 bg-white px-3.5 py-3 text-sm font-bold sm:col-span-2">
            <input type="checkbox" name="furnished" defaultChecked={Boolean(listing?.furnished)} className="h-4 w-4 accent-[var(--color-brass)]" />
            {t(locale, 'furnished')}
          </label>
        </div>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="font-display text-base font-extrabold">{t(locale, 'amenities')}</h2>
        <div className="flex flex-wrap gap-2">
          {AMENITIES.map((amenity) => {
            const active = listing ? JSON.parse(listing.amenities || '[]').includes(amenity) : false;
            return (
              <label
                key={amenity}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-2 text-xs font-bold has-checked:border-ink has-checked:bg-ink has-checked:text-cream"
              >
                <input type="checkbox" name="amenities" value={amenity} defaultChecked={active} className="sr-only" />
                {t(locale, `amen_${amenity}`)}
              </label>
            );
          })}
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <PhotoManager photos={photos} setPhotos={setPhotos} locale={locale} />
      </section>

      <section className="card space-y-4 p-5">
        <VideoManager value={videoUrl} onChange={setVideoUrl} locale={locale} />
      </section>

      <section className="card space-y-3 p-5">
        <div>
          <h2 className="font-display text-base font-extrabold">
            {locale === 'en' ? 'Or pick from the stock gallery' : 'أو اختَر من معرض الصور الجاهز'}
          </h2>
          <p className="mt-0.5 text-[0.72rem] font-semibold text-muted">
            {locale === 'en' ? 'A quick stand-in when you do not have photos of the unit yet.' : 'حل سريع لو لسه مفيش صور للوحدة.'}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {gallery.map((url) => {
            const index = photos.findIndex((p) => p.url === url);
            const active = index >= 0;
            return (
              <button
                key={url}
                type="button"
                onClick={() => toggle(url)}
                className={`relative aspect-[4/3] overflow-hidden rounded-xl ring-2 transition ${
                  active ? 'ring-brass' : 'ring-transparent hover:ring-ink/20'
                }`}
              >
                <Image src={url} alt="" fill sizes="120px" className="object-cover" />
                {active ? (
                  <span className="absolute end-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-brass text-[0.72rem] font-black text-night">
                    {index + 1}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder={locale === 'en' ? 'Or paste an image link' : 'أو الصق لينك صورة'}
            className="field"
            dir="ltr"
          />
          <button type="button" onClick={addCustom} className="btn btn-ghost btn-sm shrink-0">
            <Plus size={15} />
          </button>
        </div>
        {photos.filter((p) => !gallery.includes(p.url)).length ? (
          <div className="flex flex-wrap gap-2">
            {photos.filter((p) => !gallery.includes(p.url)).map(({ url }) => (
              <span key={url} className="flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-[0.72rem] font-bold" dir="ltr">
                {url.slice(-22)}
                <button type="button" onClick={() => toggle(url)} aria-label="remove">
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="font-display text-base font-extrabold">{t(locale, 'description')}</h2>
        <div>
          <label className="label" htmlFor="description_ar">{t(locale, 'description')} (AR)</label>
          <textarea id="description_ar" name="description_ar" rows={4} defaultValue={listing?.description_ar || ''} className="field resize-none" />
        </div>
        <div>
          <label className="label" htmlFor="description_en">{t(locale, 'description')} (EN)</label>
          <textarea id="description_en" name="description_en" rows={4} dir="ltr" defaultValue={listing?.description_en || ''} className="field resize-none" />
        </div>
      </section>

      {fieldError || state?.error ? (
        <p className="rounded-xl bg-[#f6e0da] px-3 py-2 text-xs font-bold text-[#8c3a25]">
          {fieldError || (locale === 'en' ? 'Check the required fields and try again.' : 'راجع الحقول المطلوبة وحاول تاني.')}
        </p>
      ) : null}

      <div className="sticky bottom-20 z-10 lg:bottom-6">
        <div className="glass flex items-center justify-between gap-3 rounded-2xl border hairline p-3">
          <p className="text-[0.7rem] font-semibold text-muted">
            {listing ? t(locale, 'save_changes') : t(locale, 'publish_note')}
          </p>
          <button disabled={pending} className="btn btn-primary shrink-0">
            <Check size={16} />
            {pending ? '…' : listing ? t(locale, 'save_changes') : t(locale, 'add_listing')}
          </button>
        </div>
      </div>
    </form>
  );
}
