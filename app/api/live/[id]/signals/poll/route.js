import { all, get } from '@/lib/db';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { id } = await params;
  const tourId = Number(id);
  const user = await currentUser();
  if (!user) return Response.json({ error: 'Not allowed' }, { status: 403 });
  const tour = await get(`SELECT * FROM live_tours WHERE id = ?`, [tourId]);
  if (!tour) return Response.json({ error: 'Not found' }, { status: 404 });
  const allowed =
    user.id === tour.broker_id || user.id === tour.tenant_id || user.role === 'admin' || tour.tenant_id === null;
  if (!allowed) return Response.json({ error: 'Not allowed' }, { status: 403 });

  const since = Number(new URL(request.url).searchParams.get('since') || 0);
  const rows = await all(
    `SELECT id, role, kind, payload FROM signals WHERE tour_id = ? AND id > ? ORDER BY id ASC LIMIT 40`,
    [tourId, since]
  );
  return Response.json({
    signals: rows.filter((row) => row.role !== (user.id === tour.broker_id ? 'broker' : user.id === tour.tenant_id ? 'tenant' : 'admin')),
  });
}
