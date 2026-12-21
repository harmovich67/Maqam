'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { Camera, Loader2, Star, Trash2, AlertCircle } from 'lucide-react';

const MAX_BYTES = 6 * 1024 * 1024;

async function resize(file, maxSize, quality) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  return blob;
}

function postForm(form, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload');
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) onProgress((event.loaded / event.total) * 100);
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.url) resolve(data);
        else reject(new Error(data.error || 'Upload failed'));
      } catch {
        reject(new Error('Upload failed'));
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.send(form);
  });
}

export default function PhotoManager({ photos, setPhotos, locale }) {
  const [queue, setQueue] = useState([]);
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const ar = locale !== 'en';

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;
    setError('');

    for (const original of files) {
      const id = `${original.name}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      if (original.size > MAX_BYTES) {
        setError(ar ? 'الصورة أكبر من ٦ ميجا. جرّب صورة أصغر.' : 'That photo is over 6 MB. Try a smaller one.');
        continue;
      }
      setQueue((prev) => [...prev, { id, name: original.name, progress: 0, status: 'compressing' }]);
      try {
        const full = await resize(original, 1400, 0.75);
        const thumb = await resize(original, 480, 0.68);
        setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, status: 'uploading' } : item)));
        const form = new FormData();
        form.append('file', new File([full], 'photo.jpg', { type: 'image/jpeg' }));
        form.append('thumb', new File([thumb], 'thumb.jpg', { type: 'image/jpeg' }));
        form.append('kind', 'photo');
        const data = await postForm(form, (percentage) => {
          setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, progress: percentage } : item)));
        });
        setPhotos((prev) => [...prev, { url: data.url, thumb: data.thumb || data.url }]);
        setQueue((prev) => prev.filter((item) => item.id !== id));
      } catch (err) {
        setQueue((prev) => prev.filter((item) => item.id !== id));
        setError(err?.message || (ar ? 'الرفع فشل. جرّب تاني.' : 'Upload failed. Try again.'));
      }
    }
  };

  const makeCover = (url) => setPhotos((prev) => [prev.find((p) => p.url === url), ...prev.filter((p) => p.url !== url)]);
  const remove = (url) => setPhotos((prev) => prev.filter((p) => p.url !== url));
  const uploading = queue.length > 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-extrabold">{ar ? 'صور الشقة' : 'Unit photos'}</p>
          <p className="text-[0.72rem] font-semibold text-muted">
            {ar ? 'من كاميرا الموبايل أو الألبوم · أول صورة هي الغلاف' : 'Camera or gallery · first photo is the cover'}
          </p>
        </div>
        <span className="rounded-full bg-sand px-2.5 py-1 text-[0.72rem] font-black text-ink-soft">{photos.length}</span>
      </div>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className={`flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink/15 bg-white px-4 py-4 text-sm font-extrabold text-ink-soft transition active:scale-[0.99] ${
          uploading ? 'opacity-60' : 'hover:border-brass hover:bg-brass-soft/20'
        }`}
      >
        {uploading ? <Loader2 size={18} className="animate-spin" /> : <Camera size={18} className="text-brass" />}
        {uploading ? (ar ? 'بيرفع…' : 'Uploading…') : ar ? 'التقط أو اختَر صور من الهاتف' : 'Take or choose photos'}
      </button>
      <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFiles} />

      {queue.map((item) => (
        <div key={item.id} className="rounded-xl bg-sand/70 px-3 py-2">
          <div className="flex items-center justify-between text-[0.72rem] font-bold text-ink-soft">
            <span className="truncate" dir="ltr">{item.name}</span>
            <span>{item.status === 'compressing' ? (ar ? 'بيجهّز' : 'preparing') : `${Math.round(item.progress)}%`}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white">
            <div
              className="h-full rounded-full bg-brass transition-all"
              style={{ width: `${item.status === 'compressing' ? 8 : Math.max(6, item.progress)}%` }}
            />
          </div>
        </div>
      ))}

      {error ? (
        <p className="flex items-start gap-1.5 rounded-xl bg-[#f6e0da] px-3 py-2 text-[0.7rem] font-bold text-[#8c3a25]">
          <AlertCircle size={13} className="mt-0.5 shrink-0" />
          {error}
        </p>
      ) : null}

      {photos.length ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((photo, index) => (
            <div key={photo.url} className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-sand">
              <Image src={photo.thumb || photo.url} alt="" fill sizes="140px" className="object-cover" unoptimized />
              {index === 0 ? (
                <span className="absolute start-1 top-1 rounded-full bg-brass px-1.5 py-0.5 text-[0.55rem] font-black text-night">
                  {ar ? 'غلاف' : 'cover'}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => makeCover(photo.url)}
                  aria-label={ar ? 'خليها الغلاف' : 'Make cover'}
                  className="absolute start-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/55 text-white backdrop-blur"
                >
                  <Star size={11} />
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(photo.url)}
                aria-label={ar ? 'احذف الصورة' : 'Remove photo'}
                className="absolute end-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/55 text-white backdrop-blur"
              >
                <Trash2 size={11} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-xl bg-sand/50 px-3 py-2 text-[0.7rem] font-semibold text-muted">
          {ar ? 'لسه مفيش صور. صوّر الشقة من الموبايل على طول.' : 'No photos yet. Shoot the unit straight from your phone.'}
        </p>
      )}
    </div>
  );
}
