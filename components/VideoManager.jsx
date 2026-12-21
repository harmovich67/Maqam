'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Circle, Loader2, Square, Trash2, Upload, Video } from 'lucide-react';

const MAX_SECONDS = 30;
const MAX_BYTES = 4 * 1024 * 1024;

function postFile(file, kind, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', file);
    form.append('kind', kind);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload');
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) onProgress((event.loaded / event.total) * 100);
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.url) resolve(data.url);
        else reject(new Error(data.error || 'Upload failed'));
      } catch {
        reject(new Error('Upload failed'));
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.send(form);
  });
}


function readDuration(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement('video');
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      const duration = el.duration;
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(duration) ? duration : 0);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    el.src = url;
  });
}

export default function VideoManager({ value, onChange, locale }) {
  const ar = locale !== 'en';
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [canRecord, setCanRecord] = useState(false);

  const fileRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    setCanRecord(
      typeof window !== 'undefined' &&
        typeof window.MediaRecorder !== 'undefined' &&
        Boolean(navigator.mediaDevices?.getUserMedia)
    );
  }, []);

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const send = async (file) => {
    setError('');
    setBusy(true);
    setProgress(0);
    try {
      const url = await postFile(file, 'video', (percentage) => setProgress(percentage));
      onChange(url);
    } catch (err) {
      setError(err?.message || (ar ? 'الرفع فشل. جرّب تاني.' : 'Upload failed. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const startRecording = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      streamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : MediaRecorder.isTypeSupported('video/mp4')
        ? 'video/mp4'
        : '';
      const recorder = new MediaRecorder(stream, {
        ...(mime ? { mimeType: mime } : {}),
        videoBitsPerSecond: 620_000,
        audioBitsPerSecond: 96_000,
      });
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        stopStream();
        setRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);
        const type = recorder.mimeType || 'video/webm';
        const blob = new Blob(chunksRef.current, { type });
        const ext = type.includes('mp4') ? 'mp4' : 'webm';
        const file = new File([blob], `unit-${Date.now()}.${ext}`, { type });
        await send(file);
      };
      recorder.start(1000);
      recorderRef.current = recorder;
      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => {
        setSeconds((prev) => {
          if (prev + 1 >= MAX_SECONDS) {
            recorderRef.current?.stop();
            return MAX_SECONDS;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      stopStream();
      setError(ar ? 'مفيش إذن للكاميرا أو الميكروفون. تقدر تختار فيديو من الجهاز بدل التسجيل.' : 'No camera or mic permission. You can pick a video from the device instead.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    if (file.size > MAX_BYTES) {
      setError(ar ? 'الفيديو كبير أوي. سجّل ٣٠ ثانية من التطبيق على طول، أو اختَر مقطع أصغر.' : 'That video is too heavy. Record 30 seconds in the app, or pick a smaller clip.');
      return;
    }
    const duration = await readDuration(file);
    if (duration > MAX_SECONDS + 1.5) {
      setError(ar ? 'الفيديو أطول من ٣٠ ثانية. الأمانة محتاجة مقطع قصير للوحدة زي ما هي.' : 'That clip is longer than 30 seconds. Keep it to a short, honest clip.');
      return;
    }
    await send(file);
  };

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-extrabold">{ar ? 'فيديو الوحدة' : 'Unit video'}</p>
        <p className="text-[0.72rem] font-semibold text-muted">
          {ar ? '٣٠ ثانية بالكتير · تسجيل لايف من الموبايل أو من الجهاز' : '30 seconds max · record live on the phone or pick a clip'}
        </p>
      </div>

      {value ? (
        <div className="space-y-2">
          <div className="overflow-hidden rounded-2xl bg-night">
            <video src={value} controls playsInline className="aspect-video w-full" />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="btn btn-ghost btn-sm flex-1">
              <Upload size={13} />
              {ar ? 'استبدل الفيديو' : 'Replace video'}
            </button>
            <button type="button" onClick={() => onChange('')} disabled={busy} className="btn btn-ghost btn-sm text-clay">
              <Trash2 size={13} />
              {ar ? 'احذف' : 'Delete'}
            </button>
          </div>
        </div>
      ) : recording ? (
        <div className="rounded-2xl border border-clay/30 bg-[#f6e0da]/50 p-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-extrabold text-[#8c3a25]">
              <Circle size={10} className="animate-pulse fill-current" />
              {ar ? 'بنسجل' : 'Recording'}
            </span>
            <span className="font-display text-lg font-extrabold text-[#8c3a25]" dir="ltr">
              {String(Math.floor(seconds / 60)).padStart(1, '0')}:{String(seconds % 60).padStart(2, '0')} / 0:30
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-clay transition-all" style={{ width: `${(seconds / MAX_SECONDS) * 100}%` }} />
          </div>
          <button type="button" onClick={stopRecording} className="btn btn-sm mt-3 w-full bg-clay text-white">
            <Square size={12} />
            {ar ? 'اقفل التسجيل' : 'Stop'}
          </button>
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {canRecord ? (
            <button
              type="button"
              onClick={startRecording}
              disabled={busy}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink/15 bg-white px-4 py-4 text-sm font-extrabold text-ink-soft transition hover:border-brass hover:bg-brass-soft/20 active:scale-[0.99]"
            >
              <Video size={17} className="text-brass" />
              {ar ? 'سجّل ٣٠ ثانية لايف' : 'Record 30s live'}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink/15 bg-white px-4 py-4 text-sm font-extrabold text-ink-soft transition hover:border-brass hover:bg-brass-soft/20 active:scale-[0.99]"
          >
            <Upload size={17} className="text-brass" />
            {ar ? 'اختَر فيديو من الجهاز' : 'Pick a video'}
          </button>
        </div>
      )}

      <input ref={fileRef} type="file" accept="video/*" className="hidden" onChange={handleFile} />

      {busy ? (
        <div className="rounded-xl bg-sand/70 px-3 py-2">
          <div className="flex items-center justify-between text-[0.72rem] font-bold text-ink-soft">
            <span className="flex items-center gap-1.5">
              <Loader2 size={12} className="animate-spin" />
              {ar ? 'بيرفع الفيديو' : 'Uploading video'}
            </span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-brass transition-all" style={{ width: `${Math.max(6, progress)}%` }} />
          </div>
        </div>
      ) : null}

      {error ? (
        <p className="flex items-start gap-1.5 rounded-xl bg-[#f6e0da] px-3 py-2 text-[0.7rem] font-bold text-[#8c3a25]">
          <AlertCircle size={13} className="mt-0.5 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
