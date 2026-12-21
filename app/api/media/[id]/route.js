import { get } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { id } = await params;
  const row = await get(`SELECT mime, data, byte_size FROM media WHERE id = ?`, [Number(id)]);
  if (!row) return new Response('Not found', { status: 404 });

  const buffer = Buffer.from(row.data, 'base64');
  const total = buffer.length;
  const range = request.headers.get('range');
  const isVideo = String(row.mime || '').startsWith('video/');

  const headers = {
    'Content-Type': row.mime || 'application/octet-stream',
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Accept-Ranges': 'bytes',
  };

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
      if (start <= end && start < total) {
        const slice = buffer.subarray(start, end + 1);
        return new Response(slice, {
          status: 206,
          headers: {
            ...headers,
            'Content-Range': `bytes ${start}-${end}/${total}`,
            'Content-Length': String(slice.length),
          },
        });
      }
    }
  }

  return new Response(buffer, {
    status: 200,
    headers: {
      ...headers,
      'Content-Length': String(total),
      ...(isVideo ? {} : { 'Content-Disposition': 'inline' }),
    },
  });
}
