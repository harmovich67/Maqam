import { get, run } from '@/lib/db';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request, { params }) {
  const { id } = await params;
  const tourId = Number(id);
  const user = await currentUser();
  if (!user) return Response.json({ error: 'Not allowed' }, { status: 403 });
  const tour = await get(`SELECT * FROM live_tours WHERE id = ?`, [tourId]);
  if (!tour) return Response.json({ error: 'Not found' }, { status: 404 });

  const isBroker = user.id === tour.broker_id || user.role === 'admin';
  const isTenant = user.id === tour.tenant_id;
  if (!isBroker && !isTenant) return Response.json({ error: 'Not allowed' }, { status: 403 });

  const status = isBroker ? 'completed' : 'cancelled';
  await run(`UPDATE live_tours SET status = ?, updated_at = ? WHERE id = ?`, [
    status,
    new Date().toISOString(),
    tourId,
  ]);
  return Response.json({ ok: true, status });
}
