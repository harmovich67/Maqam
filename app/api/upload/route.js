import { all, get, run } from '@/lib/db';

const MAX_PHOTO = 6 * 1024 * 1024;
const MAX_VIDEO = 4 * 1024 * 1024;

export async function POST(request) {
  try {
    const { currentUser } = await import('@/lib/auth');
    const user = await currentUser();
    if (!user) return Response.json({ error: 'Sign in to upload.' }, { status: 401 });
    if (!['broker', 'admin'].includes(user.role)) {
      return Response.json({ error: 'Only brokers can upload.' }, { status: 403 });
    }

    const form = await request.formData();
    const file = form.get('file');
    const thumb = form.get('thumb');
    const kind = String(form.get('kind') || 'photo');
    if (!file || typeof file === 'string') {
      return Response.json({ error: 'No file received.' }, { status: 400 });
    }

    const isVideo = kind === 'video' || String(file.type || '').startsWith('video/');
    const limit = isVideo ? MAX_VIDEO : MAX_PHOTO;
    if (file.size > limit) {
      return Response.json(
        { error: isVideo ? 'Clip is too heavy. Record it in the app (30s) instead.' : 'Photo is too large.' },
        { status: 413 }
      );
    }

    const stored = await all(
      `INSERT INTO media (kind, mime, byte_size, data, owner_id, created_at)
       VALUES (?,?,?,?,?,?) RETURNING id`,
      [isVideo ? 'video' : 'photo', file.type || 'application/octet-stream', file.size, await toBase64(file), user.id, new Date().toISOString()]
    );

    let thumbUrl = null;
    if (thumb && typeof thumb !== 'string' && thumb.size) {
      const thumbRow = await all(
        `INSERT INTO media (kind, mime, byte_size, data, owner_id, created_at)
         VALUES (?,?,?,?,?,?) RETURNING id`,
        ['thumb', thumb.type || 'image/jpeg', thumb.size, await toBase64(thumb), user.id, new Date().toISOString()]
      );
      thumbUrl = `/api/media/${thumbRow[0].id}`;
    }

    return Response.json({ url: `/api/media/${stored[0].id}`, thumb: thumbUrl });
  } catch (error) {
    return Response.json({ error: error?.message || 'Upload failed' }, { status: 400 });
  }
}

async function toBase64(file) {
  const buffer = Buffer.from(await file.arrayBuffer());
  return buffer.toString('base64');
}

export async function GET() {
  const rows = await get(`SELECT count(*) AS n FROM media`);
  return Response.json({ media: Number(rows?.n || 0) });
}
