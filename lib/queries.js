import { all, get } from './db';

const BASE = `
  SELECT l.*, c.slug AS category_slug, c.name_ar AS category_ar, c.name_en AS category_en,
    u.name AS broker_name, u.company AS broker_company, u.verified AS broker_verified, u.phone AS broker_phone,
    (SELECT COUNT(*) FROM listing_photos p WHERE p.listing_id = l.id) AS photo_count
  FROM listings l
  JOIN categories c ON c.id = l.category_id
  JOIN users u ON u.id = l.broker_id
`;

export async function searchListings(params = {}) {
  const where = [];
  const args = [];
  where.push(`l.status = 'published'`);

  if (params.q) {
    where.push(`(l.title_ar LIKE ? OR l.title_en LIKE ? OR l.district LIKE ? OR l.city LIKE ?)`);
    const like = `%${params.q}%`;
    args.push(like, like, like, like);
  }
  if (params.city) {
    where.push(`l.city = ?`);
    args.push(params.city);
  }
  if (params.category) {
    where.push(`c.slug = ?`);
    args.push(params.category);
  }
  if (params.min) {
    where.push(`l.price_monthly >= ?`);
    args.push(Number(params.min));
  }
  if (params.max) {
    where.push(`l.price_monthly <= ?`);
    args.push(Number(params.max));
  }
  if (params.rooms) {
    where.push(`l.rooms >= ?`);
    args.push(Number(params.rooms));
  }
  if (params.furnished === '1') {
    where.push(`l.furnished = 1`);
  }

  const order =
    params.sort === 'cheap'
      ? 'l.price_monthly ASC'
      : params.sort === 'big'
      ? 'l.area_m2 DESC'
      : 'l.featured DESC, l.created_at DESC';

  const pageSize = 6;
  const requested = Math.max(1, Number(params.page) || 1);
  const countRow = await get(
    `SELECT COUNT(*) AS n FROM listings l
       JOIN categories c ON c.id = l.category_id
       JOIN users u ON u.id = l.broker_id
      WHERE ${where.join(' AND ')}`,
    args
  );
  const total = Number(countRow?.n || 0);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requested, pages);
  const items = await all(
    `${BASE} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`,
    [...args, pageSize, (page - 1) * pageSize]
  );
  return { items, total, page, pages };
}

export async function featuredListings(limit = 3) {
  return all(`${BASE} WHERE l.status = 'published' ORDER BY l.featured DESC, l.created_at DESC LIMIT ?`, [limit]);
}

export async function getListing(id) {
  const listing = await get(`${BASE} WHERE l.id = ?`, [id]);
  if (!listing) return null;
  const photos = await all(
    `SELECT id, url, room, thumb, position FROM listing_photos WHERE listing_id = ? ORDER BY position ASC`,
    [id]
  );
  return { ...listing, photos };
}

export async function categories() {
  return all(`SELECT id, slug, name_ar, name_en FROM categories ORDER BY id ASC`);
}

export async function cities() {
  const rows = await all(`SELECT DISTINCT city FROM listings WHERE status = 'published' ORDER BY city`);
  return rows.map((r) => r.city);
}

export async function favouriteIds(userId) {
  if (!userId) return [];
  const rows = await all(`SELECT listing_id FROM favourites WHERE user_id = ?`, [userId]);
  return rows.map((r) => r.listing_id);
}

export async function favouritesFor(userId) {
  return all(
    `${BASE} JOIN favourites f ON f.listing_id = l.id WHERE f.user_id = ? ORDER BY f.created_at DESC`,
    [userId]
  );
}

export async function brokerListings(brokerId) {
  return all(`${BASE} WHERE l.broker_id = ? ORDER BY l.created_at DESC`, [brokerId]);
}

export async function allListings() {
  return all(`${BASE} ORDER BY l.created_at DESC LIMIT 100`);
}

export async function brokerStats(brokerId) {
  const stats = await get(
    `SELECT
      (SELECT COUNT(*) FROM listings WHERE broker_id = ?) AS total,
      (SELECT COUNT(*) FROM listings WHERE broker_id = ? AND status = 'published') AS published,
      (SELECT COUNT(*) FROM listings WHERE broker_id = ? AND status = 'pending') AS pending,
      (SELECT COALESCE(SUM(views), 0) FROM listings WHERE broker_id = ?) AS views,
      (SELECT COUNT(*) FROM inquiries WHERE broker_id = ?) AS inquiries,
      (SELECT COUNT(*) FROM inquiries WHERE broker_id = ? AND status = 'new') AS new_inquiries`,
    [brokerId, brokerId, brokerId, brokerId, brokerId, brokerId]
  );
  return stats;
}

export async function adminStats() {
  return get(
    `SELECT
      (SELECT COUNT(*) FROM listings) AS total,
      (SELECT COUNT(*) FROM listings WHERE status = 'pending') AS pending,
      (SELECT COUNT(*) FROM listings WHERE status = 'published') AS published,
      (SELECT COUNT(*) FROM users WHERE role = 'broker') AS brokers,
      (SELECT COUNT(*) FROM users WHERE role = 'tenant') AS tenants,
      (SELECT COUNT(*) FROM inquiries) AS inquiries,
      (SELECT COUNT(*) FROM reports WHERE status = 'open') AS reports`
  );
}

export async function tenantStats(userId) {
  return get(
    `SELECT
      (SELECT COUNT(*) FROM favourites WHERE user_id = ?) AS favourites,
      (SELECT COUNT(*) FROM inquiries WHERE tenant_id = ?) AS inquiries`,
    [userId, userId]
  );
}

export async function inquiriesForBroker(brokerId) {
  return all(
    `SELECT i.*, l.title_ar, l.title_en, l.cover, u.name AS tenant_name
     FROM inquiries i JOIN listings l ON l.id = i.listing_id LEFT JOIN users u ON u.id = i.tenant_id
     WHERE i.broker_id = ? ORDER BY i.created_at DESC`,
    [brokerId]
  );
}

export async function inquiriesForTenant(tenantId) {
  return all(
    `SELECT i.*, l.title_ar, l.title_en, l.cover, u.name AS broker_name, u.phone AS broker_phone
     FROM inquiries i JOIN listings l ON l.id = i.listing_id LEFT JOIN users u ON u.id = i.broker_id
     WHERE i.tenant_id = ? ORDER BY i.created_at DESC`,
    [tenantId]
  );
}

export async function pendingListings() {
  return all(`${BASE} WHERE l.status = 'pending' ORDER BY l.created_at ASC`);
}

export async function brokersList() {
  return all(
    `SELECT u.*, (SELECT COUNT(*) FROM listings l WHERE l.broker_id = u.id) AS listing_count
     FROM users u WHERE u.role = 'broker' ORDER BY u.created_at ASC`
  );
}

export async function openReports() {
  return all(
    `SELECT r.*, l.title_ar, l.title_en, u.name AS reporter_name
     FROM reports r JOIN listings l ON l.id = r.listing_id LEFT JOIN users u ON u.id = r.reporter_id
     WHERE r.status = 'open' ORDER BY r.created_at DESC`
  );
}

export async function liveToursForBroker(brokerId) {
  return all(
    `SELECT t.*, l.title_ar, l.title_en, l.cover, l.district, u.name AS tenant_name
     FROM live_tours t JOIN listings l ON l.id = t.listing_id LEFT JOIN users u ON u.id = t.tenant_id
     WHERE t.broker_id = ? ORDER BY t.created_at DESC`,
    [brokerId]
  );
}

export async function liveToursForTenant(tenantId) {
  return all(
    `SELECT t.*, l.title_ar, l.title_en, l.cover, l.district, u.name AS broker_name, u.phone AS broker_phone
     FROM live_tours t JOIN listings l ON l.id = t.listing_id LEFT JOIN users u ON u.id = t.broker_id
     WHERE t.tenant_id = ? ORDER BY t.created_at DESC`,
    [tenantId]
  );
}

export async function allLiveTours() {
  return all(
    `SELECT t.*, l.title_ar, l.title_en, l.cover, l.district, u.name AS tenant_name, b.name AS broker_name
     FROM live_tours t JOIN listings l ON l.id = t.listing_id
     LEFT JOIN users u ON u.id = t.tenant_id LEFT JOIN users b ON b.id = t.broker_id
     ORDER BY t.created_at DESC LIMIT 60`
  );
}

export async function commissionLedger(brokerId) {
  return all(
    `SELECT c.*, l.title_ar, l.title_en, l.cover, l.district
     FROM commission_entries c JOIN listings l ON l.id = c.listing_id
     WHERE c.broker_id = ? ORDER BY c.created_at DESC`,
    [brokerId]
  );
}

export async function brokerDues(brokerId) {
  return get(
    `SELECT
      COALESCE(SUM(CASE WHEN status = 'due' THEN amount ELSE 0 END), 0) AS due,
      COALESCE(SUM(CASE WHEN status = 'deducted' THEN amount ELSE 0 END), 0) AS deducted,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) AS paid
     FROM commission_entries WHERE broker_id = ?`,
    [brokerId]
  );
}

export async function allCommissionEntries() {
  return all(
    `SELECT c.*, l.title_ar, l.title_en, l.district, u.name AS broker_name, u.company AS broker_company
     FROM commission_entries c JOIN listings l ON l.id = c.listing_id JOIN users u ON u.id = c.broker_id
     ORDER BY c.created_at DESC LIMIT 100`
  );
}

export async function duesByBroker() {
  return all(
    `SELECT u.id, u.name, u.company,
       COALESCE(SUM(CASE WHEN c.status = 'due' THEN c.amount ELSE 0 END), 0) AS due,
       COALESCE(SUM(CASE WHEN c.status = 'paid' THEN c.amount ELSE 0 END), 0) AS paid,
       SUM(CASE WHEN c.status = 'due' THEN 1 ELSE 0 END) AS entries
     FROM users u LEFT JOIN commission_entries c ON c.broker_id = u.id
     WHERE u.role = 'broker' GROUP BY u.id, u.name, u.company ORDER BY due DESC`
  );
}

export async function packageRequestsFor(brokerId) {
  return all(
    `SELECT * FROM package_requests WHERE broker_id = ? ORDER BY created_at DESC`,
    [brokerId]
  );
}

export async function allPackageRequests() {
  return all(
    `SELECT p.*, u.name AS broker_name, u.company AS broker_company
     FROM package_requests p JOIN users u ON u.id = p.broker_id
     ORDER BY p.created_at DESC LIMIT 60`
  );
}

export async function receiptsFor(brokerId) {
  return all(
    `SELECT r.*, c.listing_id, l.title_ar, l.title_en, p.package_key
     FROM receipts r
     LEFT JOIN commission_entries c ON r.target_type = 'commission' AND c.id = r.target_id
     LEFT JOIN listings l ON l.id = c.listing_id
     LEFT JOIN package_requests p ON r.target_type = 'package' AND p.id = r.target_id
     WHERE r.broker_id = ? ORDER BY r.created_at DESC`,
    [brokerId]
  );
}

export async function allReceipts() {
  return all(
    `SELECT r.*, u.name AS broker_name, u.company AS broker_company,
       l.title_ar, l.title_en, p.package_key
     FROM receipts r JOIN users u ON u.id = r.broker_id
     LEFT JOIN commission_entries c ON r.target_type = 'commission' AND c.id = r.target_id
     LEFT JOIN listings l ON l.id = c.listing_id
     LEFT JOIN package_requests p ON r.target_type = 'package' AND p.id = r.target_id
     ORDER BY r.created_at DESC LIMIT 60`
  );
}
