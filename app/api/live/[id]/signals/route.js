import { all, get, run } from '@/lib/db';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function membership(tourId) {
  const user = await currentUser();
  if (!user) return null;
  const tour = await get(`SELECT * FROM live_tours WHERE id = ?`, [tourId]);
  if (!tour) return null;
  const isBroker = user.id === tour.broker_id;
  const isTenant = user.id === tour.tenant_id;
  const isAdmin = user.role === 'admin';
  const openTenant = tour.tenant_id === null;
  if (!isBroker && !isTenant && !isAdmin && !openTenant) return null;
  return { user, tour, role: isBroker ? 'broker' : isTenant ? 'tenant' : isAdmin ? 'admin' : 'guest' };
}

export async function POST(request, { params }) {
  const { id } = await params;
  const tourId = Number(id);
  const access = await membership(tourId);
  if (!access) return Response.json({ error: 'Not allowed' }, { status: 403 });

  const body = await request.json().catch(() => ({}));
  const kind = String(body.kind || '');
  if (!['offer', 'answer', 'ice', 'bye'].includes(kind)) {
    return Response.json({ error: 'Bad signal' }, { status: 400 });
  }
  const payload = JSON.stringify(body.payload || {});
  await run(
    `INSERT INTO signals (tour_id, role, kind, payload, created_at) VALUES (?,?,?,?,?)`,
    [tourId, access.role, kind, payload, new Date().toISOString()]
  );
  return Response.json({ ok: true });
}

export async function GET(request, { params }) {
  const { id } = await params;
  const tourId = Number(id);
  const access = await membership(tourId);
  if (!access) return new Response('Not allowed', { status: 403 });

  const since = Number(new URL(request.url).searchParams.get('since') || 0);
  const encoder = new TextEncoder();
  let cursor = since;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event, data) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      send('hello', { role: access.role, tour: tourId });

      const started = Date.now();
      let closed = false;
      request.signal?.addEventListener?.('abort', () => {
        closed = true;
      });

      while (!closed && Date.now() - started < 55000) {
        try {
          const rows = await all(
            `SELECT id, role, kind, payload FROM signals WHERE tour_id = ? AND id > ? ORDER BY id ASC LIMIT 40`,
            [tourId, cursor]
          );
          for (const row of rows) {
            cursor = row.id;
            if (row.role === access.role) continue;
            send(row.kind, { ...JSON.parse(row.payload), from: row.role });
          }
          if (rows.length) continue;
        } catch (error) {
          send('error', { message: 'signal read failed' });
        }
        await new Promise((resolve) => setTimeout(resolve, 350));
      }

      send('bye', { cursor });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
