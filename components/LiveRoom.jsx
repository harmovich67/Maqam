'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Link2, Mic, MicOff, PhoneOff, SwitchCamera, Video as VideoIcon, VideoOff, Wifi } from 'lucide-react';

function iceConfig() {
  const turnUrls = (process.env.NEXT_PUBLIC_TURN_URLS || '')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);
  const servers = [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    { urls: ['stun:global.stun.twilio.com:3478'] },
  ];
  if (turnUrls.length) {
    servers.push({
      urls: turnUrls,
      username: process.env.NEXT_PUBLIC_TURN_USERNAME || '',
      credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL || '',
    });
  }
  return { iceServers: servers };
}

const ICE = iceConfig();

export default function LiveRoom({ tourId, role, title, locale, peerName }) {
  const ar = locale !== 'en';
  const router = useRouter();
  const [status, setStatus] = useState('starting');
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [facing, setFacing] = useState('user');
  const [canFlip, setCanFlip] = useState(false);
  const [flipping, setFlipping] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [route, setRoute] = useState('');
  const [remoteLive, setRemoteLive] = useState(false);

  const localVideo = useRef(null);
  const remoteVideo = useRef(null);
  const pcRef = useRef(null);
  const streamRef = useRef(null);
  const sourceRef = useRef(null);
  const cursorRef = useRef(0);
  const pollRef = useRef(null);
  const initiator = role === 'broker' || role === 'admin';

  const post = useCallback(
    async (kind, payload) => {
      try {
        await fetch(`/api/live/${tourId}/signals`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ kind, payload }),
        });
      } catch {
        /* signal send failures are retried by the peer's next negotiation */
      }
    },
    [tourId]
  );

  // keep the self-view attached: the local <video> element moves between the main
  // view and the picture-in-picture box, and a re-render must not lose the stream
  useEffect(() => {
    if (localVideo.current && streamRef.current && localVideo.current.srcObject !== streamRef.current) {
      localVideo.current.srcObject = streamRef.current;
    }
  }, [remoteLive, status, camOn]);

  useEffect(() => {
    let cancelled = false;
    const detectCameras = async () => {
      try {
        if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) return;
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cams = devices.filter((device) => device.kind === 'videoinput');
        const phone = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
        if (!cancelled) setCanFlip(phone && cams.length > 1);
      } catch {
        /* no device list: keep the control hidden */
      }
    };
    detectCameras();

    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        if (cancelled) return;
        streamRef.current = stream;
        if (localVideo.current) localVideo.current.srcObject = stream;

        const pc = new RTCPeerConnection(ICE);
        pcRef.current = pc;
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        pc.ontrack = (event) => {
          if (remoteVideo.current && event.streams[0]) {
            remoteVideo.current.srcObject = event.streams[0];
            if (event.track.kind === 'video') setRemoteLive(true);
          }
        };
        pc.onicecandidate = (event) => {
          if (event.candidate) post('ice', event.candidate.toJSON());
        };
        pc.onconnectionstatechange = () => {
          const state = pc.connectionState;
          if (state === 'connected') {
            setStatus('connected');
            pc.getStats?.().then((stats) => {
              const locals = new Map();
              let pair = null;
              stats.forEach((report) => {
                if (report.type === 'local-candidate') locals.set(report.id, report.candidateType);
                if (report.type === 'candidate-pair' && (report.nominated || report.state === 'succeeded')) pair = report;
              });
              if (pair && locals.get(pair.localCandidateId)) {
                setRoute(locals.get(pair.localCandidateId) === 'relay' ? 'relay' : 'direct');
              }
            }).catch(() => {});
          } else if (state === 'failed' || state === 'disconnected') {
            setStatus('reconnecting');
          } else if (state === 'connecting') {
            setStatus('connecting');
          }
        };


        setStatus('waiting');

        if (initiator) {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await post('offer', { sdp: pc.localDescription });
        }
      } catch (err) {
        setError(
          ar
            ? 'مش قادرين نفتح الكاميرا والميكروفون. اسمح للمتصفح بالوصول وجرّب تاني.'
            : 'Could not open camera and mic. Allow access in the browser and try again.'
        );
        setStatus('blocked');
      }
    };

    start();

    const handleSignal = async (kind, data) => {
      const pc = pcRef.current;
      if (!pc) return;
      try {
        if (kind === 'offer' && !initiator) {
          await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await post('answer', { sdp: pc.localDescription });
          setStatus('connecting');
        } else if (kind === 'answer' && initiator) {
          if (pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
            setStatus('connecting');
          }
        } else if (kind === 'ice') {
          await pc.addIceCandidate(new RTCIceCandidate(data)).catch(() => {});
        } else if (kind === 'bye') {
          setStatus('ended');
          streamRef.current?.getTracks().forEach((track) => track.stop());
          pcRef.current?.close();
        }
      } catch {
        setStatus('reconnecting');
      }
    };

    const pollLoop = async () => {
      try {
        const res = await fetch(`/api/live/${tourId}/signals/poll?since=${cursorRef.current}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const data = await res.json();
          for (const item of data.signals || []) {
            cursorRef.current = item.id;
            await handleSignal(item.kind, JSON.parse(item.payload));
          }
        }
      } catch {
        /* keep polling */
      }
      pollRef.current = setTimeout(pollLoop, 800);
    };

    let source;
    try {
      source = new EventSource(`/api/live/${tourId}/signals?since=0`);
      sourceRef.current = source;
      ['offer', 'answer', 'ice', 'bye'].forEach((kind) => {
        source.addEventListener(kind, (event) => {
          try {
            handleSignal(kind, JSON.parse(event.data));
          } catch {
            /* ignore malformed */
          }
        });
      });
      source.onerror = () => {
        source.close();
        if (!pollRef.current) pollLoop();
      };
    } catch {
      pollLoop();
    }

    return () => {
      cancelled = true;
      sourceRef.current?.close();
      if (pollRef.current) clearTimeout(pollRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      pcRef.current?.close();
    };
  }, [ar, initiator, post, tourId]);

  const toggleMic = () => {
    const tracks = streamRef.current?.getAudioTracks() || [];
    tracks.forEach((track) => { track.enabled = !micOn; });
    setMicOn((prev) => !prev);
  };

  const flipCamera = async () => {
    if (flipping) return;
    const sender = pcRef.current?.getSenders().find((item) => item.track && item.track.kind === 'video');
    if (!sender) return;
    setFlipping(true);
    const next = facing === 'user' ? 'environment' : 'user';
    let replacement = null;
    try {
      replacement = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: next }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      const nextTrack = replacement.getVideoTracks()[0];
      if (!nextTrack) throw new Error('no track');
      await sender.replaceTrack(nextTrack);
      const oldStream = streamRef.current;
      const audio = oldStream ? oldStream.getAudioTracks() : [];
      const rebuilt = new MediaStream([nextTrack, ...audio]);
      streamRef.current?.getVideoTracks().forEach((track) => {
        if (track !== nextTrack) track.stop();
      });
      streamRef.current = rebuilt;
      if (localVideo.current) localVideo.current.srcObject = rebuilt;
      setFacing(next);
      if (!camOn) nextTrack.enabled = false;
    } catch {
      setError(ar ? 'مش قادرين نبدّل الكاميرا على الجهاز ده.' : 'Could not switch camera on this device.');
      replacement?.getTracks().forEach((track) => track.stop());
    } finally {
      setFlipping(false);
    }
  };

  const toggleCam = () => {
    const tracks = streamRef.current?.getVideoTracks() || [];
    tracks.forEach((track) => { track.enabled = !camOn; });
    setCamOn((prev) => !prev);
  };

  const hangUp = async () => {
    try {
      await post('bye', { at: Date.now() });
    } catch {
      /* closing anyway */
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    pcRef.current?.close();
    sourceRef.current?.close();
    try {
      await fetch(`/api/live/${tourId}/end`, { method: 'POST' });
    } catch {
      /* the room still closes locally */
    }
    router.push('/app/inbox');
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/live/${tourId}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };

  const label =
    status === 'connected'
      ? ar ? 'متصل' : 'Connected'
      : status === 'connecting' || status === 'reconnecting'
      ? ar ? 'بيتصل…' : 'Connecting…'
      : status === 'waiting'
      ? ar ? 'مستني الطرف التاني' : 'Waiting for the other side'
      : status === 'ended'
      ? ar ? 'الجلسة خلصت' : 'Call ended'
      : status === 'blocked'
      ? ar ? 'محتاج إذن الكاميرا' : 'Camera blocked'
      : ar ? 'بيبدأ…' : 'Starting…';

  const tone =
    status === 'connected'
      ? 'bg-[#e4efe1] text-[#315b32]'
      : status === 'blocked'
      ? 'bg-[#f6e0da] text-[#8c3a25]'
      : 'bg-[#f7ecd2] text-[#7a5a15]';

  return (
    <div className="fixed inset-0 flex flex-col bg-night text-cream">
      <header className="flex items-center gap-2 px-4 pt-4">
        <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.72rem] font-black ${tone}`}>
          <Wifi size={12} />
          {label}
        </span>
        {route ? (
          <span className="rounded-full bg-white/10 px-2 py-1 text-[0.72rem] font-bold text-cream/70">
            {route === 'relay' ? (ar ? 'عبر ريلاي' : 'relayed') : ar ? 'اتصال مباشر' : 'direct'}
          </span>
        ) : null}
        <div className="ms-auto min-w-0 text-end">
          <p className="truncate text-[0.7rem] font-bold text-cream/60">{title}</p>
          <p className="text-[0.72rem] font-semibold text-brass">{peerName}</p>
        </div>
      </header>

      <div className="relative mx-3 mt-3 flex-1 overflow-hidden rounded-[1.6rem] bg-black">
        <video
          ref={remoteVideo}
          autoPlay
          playsInline
          className={`h-full w-full object-cover ${remoteLive ? '' : 'hidden'}`}
        />
        {!remoteLive && !error ? (
          <video
            ref={localVideo}
            autoPlay
            playsInline
            muted
            className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`}
          />
        ) : null}
        {status === 'ended' ? (
          <div className="absolute inset-0 grid place-items-center bg-night/90 text-center">
            <div className="space-y-3 px-6">
              <p className="font-display text-lg font-extrabold">{ar ? 'الجلسة خلصت' : 'Call ended'}</p>
              <p className="text-[0.72rem] font-semibold text-cream/60">
                {ar ? 'السمسار قفل المكالمة. تقدر تطلب جولة تانية من صفحة الشقة.' : 'The broker closed the call. You can request another tour from the listing.'}
              </p>
              <button onClick={() => router.push('/app/inbox')} className="btn btn-brass btn-sm mx-auto">
                {ar ? 'رجوع للرسائل' : 'Back to inbox'}
              </button>
            </div>
          </div>
        ) : null}

        {!remoteLive && !error && status !== 'ended' ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 bg-gradient-to-t from-black/85 to-transparent px-4 pb-4 pt-10 text-center">
            <span className="flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-[0.7rem] font-bold text-cream backdrop-blur">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brass" />
              {ar ? 'الكاميرا شغالة — مستنيين الطرف التاني' : 'Camera live — waiting for the other side'}
            </span>
            <button onClick={copyLink} className="btn btn-ghost btn-sm pointer-events-auto text-cream">
              <Link2 size={13} />
              {copied ? (ar ? 'اتنسخ' : 'Copied') : ar ? 'انسخ لينك الجلسة' : 'Copy room link'}
            </button>
          </div>
        ) : null}

        {remoteLive ? (
          <div className="absolute bottom-3 end-3 h-28 w-20 overflow-hidden rounded-xl border border-white/20 bg-black shadow-lg sm:h-36 sm:w-28">
            <video ref={localVideo} autoPlay playsInline muted className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`} />
            {!camOn ? (
              <span className="absolute inset-0 grid place-items-center bg-night/80 text-[0.72rem] font-bold">
                {ar ? 'الكاميرا مقفولة' : 'camera off'}
              </span>
            ) : null}
          </div>
        ) : null}
        {!camOn && !remoteLive && !error ? (
          <span className="absolute inset-0 grid place-items-center bg-night/85 text-xs font-bold">
            {ar ? 'الكاميرا مقفولة' : 'camera off'}
          </span>
        ) : null}
      </div>

      {error ? (
        <div className="mx-3 mt-2 rounded-xl bg-[#f6e0da] px-3 py-2 text-[0.72rem] font-bold text-[#8c3a25]">
          <p>{error}</p>
          <button onClick={() => window.location.reload()} className="mt-1.5 underline underline-offset-4">
            {ar ? 'جرّب تاني' : 'Try again'}
          </button>
        </div>
      ) : null}

      <div className="flex items-center justify-center gap-3 px-4 py-5 bottom-safe">
        <button
          onClick={toggleMic}
          aria-label="mic"
          className={`tap-target grid h-12 w-12 place-items-center rounded-full ${micOn ? 'bg-white/12 text-cream' : 'bg-clay text-white'}`}
        >
          {micOn ? <Mic size={18} /> : <MicOff size={18} />}
        </button>
        {canFlip ? (
          <button
            onClick={flipCamera}
            disabled={flipping}
            aria-label={ar ? 'تبديل الكاميرا' : 'Switch camera'}
            className="tap-target grid h-12 w-12 place-items-center rounded-full bg-white/12 text-cream disabled:opacity-60"
          >
            <SwitchCamera size={18} />
          </button>
        ) : null}
        <button
          onClick={toggleCam}
          aria-label="camera"
          className={`tap-target grid h-12 w-12 place-items-center rounded-full ${camOn ? 'bg-white/12 text-cream' : 'bg-clay text-white'}`}
        >
          {camOn ? <VideoIcon size={18} /> : <VideoOff size={18} />}
        </button>
        <button
          onClick={hangUp}
          aria-label="hang up"
          className="tap-target grid h-14 w-14 place-items-center rounded-full bg-[#c0392b] text-white"
        >
          <PhoneOff size={20} />
        </button>
        <button onClick={copyLink} className="tap-target grid h-12 w-12 place-items-center rounded-full bg-white/12 text-cream">
          <Link2 size={18} />
        </button>
      </div>
    </div>
  );
}
