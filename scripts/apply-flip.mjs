import fs from 'node:fs';

const path = 'components/LiveRoom.jsx';
let s = fs.readFileSync(path, 'utf8');
const apply = (oldText, newText) => {
  if (!s.includes(oldText)) { console.log('MISS', oldText.slice(0, 60).replace(/\n/g, ' ')); return; }
  s = s.replace(oldText, newText);
  console.log('ok', oldText.slice(0, 40).replace(/\n/g, ' '));
};

// icon + state
apply(
  `import { Link2, Mic, MicOff, PhoneOff, Video as VideoIcon, VideoOff, Wifi } from 'lucide-react';`,
  `import { Link2, Mic, MicOff, PhoneOff, SwitchCamera, Video as VideoIcon, VideoOff, Wifi } from 'lucide-react';`
);
apply(
  `  const [camOn, setCamOn] = useState(true);`,
  `  const [camOn, setCamOn] = useState(true);
  const [facing, setFacing] = useState('user');
  const [canFlip, setCanFlip] = useState(false);
  const [flipping, setFlipping] = useState(false);`
);

// detect a second camera on a phone
apply(
  `  useEffect(() => {
    let cancelled = false;

    const start = async () => {`,
  `  useEffect(() => {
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

    const start = async () => {`
);

// flip: re-acquire the other camera and swap the outgoing track in place
apply(
  `  const toggleCam = () => {`,
  `  const flipCamera = async () => {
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

  const toggleCam = () => {`
);

// mirror only the front camera
apply(
  `            className="h-full w-full -scale-x-100 object-cover"
          />
        ) : null}`,
  `            className={\`h-full w-full object-cover \${facing === 'user' ? '-scale-x-100' : ''}\`}
          />
        ) : null}`
);
apply(
  `            <video ref={localVideo} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />`,
  `            <video ref={localVideo} autoPlay playsInline muted className={\`h-full w-full object-cover \${facing === 'user' ? '-scale-x-100' : ''}\`} />`
);

// control in the call bar, only when a second camera exists
apply(
  `        <button
          onClick={toggleCam}
          aria-label="camera"`,
  `        {canFlip ? (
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
          aria-label="camera"`
);

fs.writeFileSync(path, s);
