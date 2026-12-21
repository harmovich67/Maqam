'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { all, get, insert, run } from './db';
import { createSession, destroySession, currentUser } from './auth';
import { hashPassword, verifyPassword } from './passwords';
import { COMMISSION, commissionFor, packageByKey, getBilling, saveBilling } from './billing';

const now = () => new Date().toISOString();

function refreshAll() {
  revalidatePath('/', 'layout');
}

export async function setLocaleAction(locale) {
  const store = await cookies();
  store.set('riwaq_locale', locale === 'en' ? 'en' : 'ar', {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
  refreshAll();
}

export async function loginAction(prevState, formData) {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');
  if (!email || !password) return { error: 'empty' };
  const user = await get(`SELECT * FROM users WHERE lower(email) = ?`, [email]);
  if (!user || !verifyPassword(password, user.password_hash)) return { error: 'bad' };
  if (user.suspended) return { error: 'suspended' };
  await createSession(user);
  refreshAll();
  redirect('/app');
}

export async function signupAction(prevState, formData) {
  const name = String(formData.get('name') || '').trim();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');
  const role = String(formData.get('role') || 'tenant');
  const phone = String(formData.get('phone') || '').trim();
  const company = String(formData.get('company') || '').trim();
  if (!name || !email || password.length < 6) return { error: 'fields' };
  if (!['tenant', 'broker'].includes(role)) return { error: 'role' };
  const existing = await get(`SELECT id FROM users WHERE lower(email) = ?`, [email]);
  if (existing) return { error: 'taken' };
  const user = await insert(
    `INSERT INTO users (name, email, password_hash, role, phone, company, verified, created_at)
     VALUES (?,?,?,?,?,?,?,?) RETURNING id, name, email, role`,
    [name, email, hashPassword(password), role, phone || null, company || null, 0, now()]
  );
  await createSession(user);
  refreshAll();
  redirect('/app');
}

export async function logoutAction() {
  await destroySession();
  refreshAll();
  redirect('/');
}

async function requireRole(roles) {
  const user = await currentUser();
  if (!user) redirect('/login');
  if (roles && !roles.includes(user.role)) redirect('/app');
  return user;
}

export async function toggleFavouriteAction(listingId) {
  const user = await currentUser();
  if (!user) return { needLogin: true };
  const existing = await get(`SELECT id FROM favourites WHERE user_id = ? AND listing_id = ?`, [
    user.id, listingId,
  ]);
  if (existing) {
    await run(`DELETE FROM favourites WHERE id = ?`, [existing.id]);
  } else {
    await run(`INSERT INTO favourites (user_id, listing_id, created_at) VALUES (?,?,?)`, [
      user.id, listingId, now(),
    ]);
  }
  refreshAll();
  return { saved: !existing };
}

export async function createInquiryAction(prevState, formData) {
  const listingId = Number(formData.get('listing_id'));
  const name = String(formData.get('name') || '').trim();
  const phone = String(formData.get('phone') || '').trim();
  const message = String(formData.get('message') || '').trim();
  if (!listingId || !name || !phone) return { error: 'fields' };
  const listing = await get(`SELECT id, broker_id FROM listings WHERE id = ?`, [listingId]);
  if (!listing) return { error: 'missing' };
  const user = await currentUser();
  await run(
    `INSERT INTO inquiries (listing_id, broker_id, tenant_id, name, phone, message, status, created_at)
     VALUES (?,?,?,?,?,?,?,?)`,
    [listingId, listing.broker_id, user ? user.id : null, name, phone, message, 'new', now()]
  );
  refreshAll();
  return { ok: true };
}

export async function reportListingAction(prevState, formData) {
  const listingId = Number(formData.get('listing_id'));
  const reason = String(formData.get('reason') || '').trim();
  if (!listingId || !reason) return { error: 'fields' };
  const user = await currentUser();
  await run(`INSERT INTO reports (listing_id, reporter_id, reason, status, created_at) VALUES (?,?,?,?,?)`, [
    listingId, user ? user.id : null, reason, 'open', now(),
  ]);
  refreshAll();
  return { ok: true };
}

function listingPayload(formData) {
  const amenities = formData.getAll('amenities').map(String);
  const photos = formData.getAll('photos').map(String).filter(Boolean);
  let thumbs = [];
  try {
    thumbs = JSON.parse(String(formData.get('photo_thumbs') || '[]'));
  } catch {
    thumbs = [];
  }
  const num = (key, fallback = null) => {
    const raw = formData.get(key);
    if (raw === null || raw === '') return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? n : fallback;
  };
  return {
    category_id: num('category_id', 1),
    title_ar: String(formData.get('title_ar') || '').trim(),
    title_en: String(formData.get('title_en') || '').trim(),
    description_ar: String(formData.get('description_ar') || '').trim(),
    description_en: String(formData.get('description_en') || '').trim(),
    city: String(formData.get('city') || '').trim(),
    district: String(formData.get('district') || '').trim(),
    address: String(formData.get('address') || '').trim(),
    price_monthly: num('price_monthly', 0),
    area_m2: num('area_m2', 0),
    rooms: num('rooms', 1),
    bathrooms: num('bathrooms', 1),
    floor: num('floor', 0),
    total_floors: num('total_floors', 1),
    furnished: formData.get('furnished') ? 1 : 0,
    available_from: String(formData.get('available_from') || '').trim() || null,
    amenities: JSON.stringify(amenities),
    video_url: String(formData.get('video_url') || '').trim() || null,
    photos,
    thumbs,
  };
}

async function savePhotos(listingId, photos, thumbs = []) {
  await run(`DELETE FROM listing_photos WHERE listing_id = ?`, [listingId]);
  const rooms = ['living', 'bedroom', 'kitchen', 'bath', 'balcony', 'dining', 'exterior'];
  for (let i = 0; i < photos.length; i += 1) {
    const url = photos[i];
    const name = url.split('/').pop() || '';
    const room = rooms.find((r) => name.startsWith(r)) || null;
    await run(`INSERT INTO listing_photos (listing_id, url, room, thumb, position) VALUES (?,?,?,?,?)`, [
      listingId, url, room, thumbs[i] || null, i,
    ]);
  }
}

export async function createListingAction(prevState, formData) {
  const user = await requireRole(['broker', 'admin']);
  const data = listingPayload(formData);
  if (!data.title_ar || !data.title_en || !data.price_monthly || !data.city) {
    return { error: 'fields' };
  }
  const status = user.role === 'admin' ? 'published' : 'pending';
  const row = await insert(
    `INSERT INTO listings (broker_id, category_id, title_ar, title_en, description_ar, description_en,
      city, district, address, price_monthly, area_m2, rooms, bathrooms, floor, total_floors,
      furnished, amenities, cover, cover_thumb, video_url, status, featured, available_from, views, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id`,
    [
      user.id, data.category_id, data.title_ar, data.title_en, data.description_ar, data.description_en,
      data.city, data.district, data.address, data.price_monthly, data.area_m2, data.rooms,
      data.bathrooms, data.floor, data.total_floors, data.furnished, data.amenities,
      data.photos[0] || '/photos/living-1.jpg', data.thumbs[0] || null, data.video_url, status, 0, data.available_from, 0, now(), now(),
    ]
  );
  await savePhotos(row.id, data.photos, data.thumbs);
  refreshAll();
  redirect('/app/listings');
}

export async function updateListingAction(prevState, formData) {
  const user = await requireRole(['broker', 'admin']);
  const id = Number(formData.get('id'));
  const listing = await get(`SELECT * FROM listings WHERE id = ?`, [id]);
  if (!listing) return { error: 'missing' };
  if (user.role !== 'admin' && listing.broker_id !== user.id) return { error: 'forbidden' };
  const data = listingPayload(formData);
  if (!data.title_ar || !data.title_en || !data.price_monthly || !data.city) {
    return { error: 'fields' };
  }
  await run(
    `UPDATE listings SET category_id = ?, title_ar = ?, title_en = ?, description_ar = ?,
      description_en = ?, city = ?, district = ?, address = ?, price_monthly = ?, area_m2 = ?,
      rooms = ?, bathrooms = ?, floor = ?, total_floors = ?, furnished = ?, amenities = ?,
      cover = ?, cover_thumb = ?, video_url = ?, available_from = ?, updated_at = ? WHERE id = ?`,
    [
      data.category_id, data.title_ar, data.title_en, data.description_ar, data.description_en,
      data.city, data.district, data.address, data.price_monthly, data.area_m2, data.rooms,
      data.bathrooms, data.floor, data.total_floors, data.furnished, data.amenities,
      data.photos[0] || listing.cover, data.thumbs[0] || null, data.video_url, data.available_from, now(), id,
    ]
  );
  await savePhotos(id, data.photos, data.thumbs);
  refreshAll();
  redirect('/app/listings');
}

export async function deleteListingAction(id) {
  const user = await requireRole(['broker', 'admin']);
  const listing = await get(`SELECT broker_id FROM listings WHERE id = ?`, [id]);
  if (!listing) return;
  if (user.role !== 'admin' && listing.broker_id !== user.id) return;
  await run(`DELETE FROM listing_photos WHERE listing_id = ?`, [id]);
  await run(`DELETE FROM favourites WHERE listing_id = ?`, [id]);
  await run(`DELETE FROM listings WHERE id = ?`, [id]);
  refreshAll();
}

export async function setListingStatusAction(id, status, reason) {
  await requireRole(['admin']);
  const allowed = ['published', 'pending', 'rejected', 'rented'];
  if (!allowed.includes(status)) return;
  await run(`UPDATE listings SET status = ?, reject_reason = ?, updated_at = ? WHERE id = ?`, [
    status, reason || null, now(), id,
  ]);
  refreshAll();
}

export async function setInquiryStatusAction(id, status) {
  const user = await requireRole(['broker', 'admin']);
  const inquiry = await get(`SELECT broker_id FROM inquiries WHERE id = ?`, [id]);
  if (!inquiry) return;
  if (user.role !== 'admin' && inquiry.broker_id !== user.id) return;
  await run(`UPDATE inquiries SET status = ? WHERE id = ?`, [status, id]);
  refreshAll();
}

export async function verifyBrokerAction(id, verified) {
  await requireRole(['admin']);
  await run(`UPDATE users SET verified = ? WHERE id = ? AND role = 'broker'`, [verified ? 1 : 0, id]);
  refreshAll();
}

export async function createCategoryAction(prevState, formData) {
  await requireRole(['admin']);
  const name_ar = String(formData.get('name_ar') || '').trim();
  const name_en = String(formData.get('name_en') || '').trim();
  const slug = String(formData.get('slug') || '').trim().toLowerCase().replace(/\s+/g, '-');
  if (!name_ar || !name_en || !slug) return { error: 'fields' };
  const existing = await get(`SELECT id FROM categories WHERE slug = ?`, [slug]);
  if (existing) return { error: 'taken' };
  await run(`INSERT INTO categories (slug, name_ar, name_en) VALUES (?,?,?)`, [slug, name_ar, name_en]);
  refreshAll();
  return { ok: true };
}

export async function resolveReportAction(id) {
  await requireRole(['admin']);
  await run(`UPDATE reports SET status = 'resolved' WHERE id = ?`, [id]);
  refreshAll();
}

export async function bumpViewsAction(id) {
  await run(`UPDATE listings SET views = views + 1 WHERE id = ?`, [id]);
}

export async function updateProfileAction(prevState, formData) {
  const user = await requireRole(null);
  const name = String(formData.get('name') || '').trim();
  const phone = String(formData.get('phone') || '').trim();
  const company = String(formData.get('company') || '').trim();
  const bio = String(formData.get('bio') || '').trim();
  if (!name) return { error: 'fields' };
  await run(`UPDATE users SET name = ?, phone = ?, company = ?, bio = ? WHERE id = ?`, [
    name, phone || null, company || null, bio || null, user.id,
  ]);
  refreshAll();
  return { ok: true };
}

function roomUrl(tourId) {
  return `/live/${tourId}`;
}

export async function requestLiveTourAction(prevState, formData) {
  const listingId = Number(formData.get('listing_id'));
  const name = String(formData.get('name') || '').trim();
  const phone = String(formData.get('phone') || '').trim();
  const mode = String(formData.get('mode') || 'now') === 'scheduled' ? 'scheduled' : 'now';
  const scheduledAt = mode === 'scheduled' ? String(formData.get('scheduled_at') || '') : now();
  const note = String(formData.get('note') || '').trim();
  if (!listingId || !name || !phone) return { error: 'fields' };
  if (mode === 'scheduled' && !scheduledAt) return { error: 'time' };
  const listing = await get(`SELECT id, broker_id FROM listings WHERE id = ?`, [listingId]);
  if (!listing) return { error: 'missing' };
  const user = await currentUser();
  await run(
    `INSERT INTO live_tours (listing_id, broker_id, tenant_id, name, phone, mode, scheduled_at, status, note, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [listingId, listing.broker_id, user ? user.id : null, name, phone, mode, scheduledAt, 'pending', note || null, now(), now()]
  );
  refreshAll();
  return { ok: true, mode };
}

export async function setLiveTourStatusAction(id, status) {
  const user = await requireRole(null);
  const tour = await get(`SELECT * FROM live_tours WHERE id = ?`, [id]);
  if (!tour) return;
  const isBroker = user.id === tour.broker_id || user.role === 'admin';
  const isTenant = user.id === tour.tenant_id;
  if (status === 'cancelled') {
    if (!isTenant && !isBroker) return;
  } else if (!isBroker) {
    return;
  }
  const joinUrl = status === 'accepted' ? roomUrl(id) : tour.join_url;
  await run(`UPDATE live_tours SET status = ?, join_url = ?, updated_at = ? WHERE id = ?`, [
    status, joinUrl, now(), id,
  ]);
  refreshAll();
}

export async function markRentedAction(listingId) {
  const user = await requireRole(['broker', 'admin']);
  const listing = await get(`SELECT * FROM listings WHERE id = ?`, [listingId]);
  if (!listing) return { error: 'missing' };
  if (user.role !== 'admin' && listing.broker_id !== user.id) return { error: 'forbidden' };
  if (listing.status === 'rented') return { ok: true };

  await run(`UPDATE listings SET status = 'rented', updated_at = ? WHERE id = ?`, [now(), listingId]);
  const existing = await get(
    `SELECT id FROM commission_entries WHERE listing_id = ? AND status <> 'void'`,
    [listingId]
  );
  const billing = await getBilling();
  if (!existing) {
    await run(
      `INSERT INTO commission_entries (broker_id, listing_id, rent, amount, rule, status, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [
        listing.broker_id,
        listingId,
        listing.price_monthly,
        commissionFor(listing.price_monthly, billing.commission),
        COMMISSION.mode,
        'due',
        now(),
        now(),
      ]
    );
  }
  refreshAll();
  return { ok: true };
}

export async function requestPackageAction(prevState, formData) {
  const user = await requireRole(['broker']);
  const key = String(formData.get('package_key') || '');
  const pack = packageByKey(key);
  if (!pack) return { error: 'package' };

  const dues = await get(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM commission_entries WHERE broker_id = ? AND status = 'due'`,
    [user.id]
  );
  if (Number(dues?.total || 0) > 0) return { error: 'dues' };

  const pending = await get(
    `SELECT id FROM package_requests WHERE broker_id = ? AND status = 'requested'`,
    [user.id]
  );
  if (pending) return { error: 'pending' };

  await run(
    `INSERT INTO package_requests (broker_id, package_key, price, status, created_at, updated_at)
     VALUES (?,?,?,?,?,?)`,
    [user.id, key, pack.price, 'requested', now(), now()]
  );
  refreshAll();
  return { ok: true, key };
}

export async function setCommissionStatusAction(id, status) {
  await requireRole(['admin']);
  if (!['due', 'deducted', 'paid'].includes(status)) return;
  await run(`UPDATE commission_entries SET status = ?, updated_at = ? WHERE id = ?`, [status, now(), id]);
  refreshAll();
}

export async function setPackageStatusAction(id, status) {
  await requireRole(['admin']);
  if (!['confirmed', 'rejected', 'requested'].includes(status)) return;
  await run(`UPDATE package_requests SET status = ?, updated_at = ? WHERE id = ?`, [status, now(), id]);
  refreshAll();
}

export async function saveBillingSettingsAction(prevState, formData) {
  await requireRole(['admin']);
  const number = (key, fallback) => {
    const raw = formData.get(key);
    const value = Number(raw);
    return Number.isFinite(value) && raw !== '' ? value : fallback;
  };
  await saveBilling({
    commission: {
      mode: String(formData.get('mode') || 'percent') === 'flat' ? 'flat' : 'percent',
      percent: number('percent', COMMISSION.percent),
      min: number('min', COMMISSION.min),
      max: number('max', COMMISSION.max),
      flat: number('flat', COMMISSION.flat),
    },
    instapay: String(formData.get('instapay') || '').trim(),
    instapayName: String(formData.get('instapayName') || '').trim(),
    prices: {
      basic: number('price_basic', 299),
      plus: number('price_plus', 599),
      premium: number('price_premium', 1499),
    },
  });
  refreshAll();
  return { ok: true };
}

export async function submitReceiptAction(prevState, formData) {
  const user = await requireRole(['broker', 'admin']);
  const targetType = String(formData.get('target_type') || '');
  const targetId = Number(formData.get('target_id'));
  const mediaUrl = String(formData.get('media_url') || '').trim();
  const amount = Number(formData.get('amount') || 0);
  if (!['commission', 'package'].includes(targetType) || !targetId || !mediaUrl) {
    return { error: 'fields' };
  }
  const table = targetType === 'commission' ? 'commission_entries' : 'package_requests';
  const target = await get(`SELECT * FROM ${table} WHERE id = ?`, [targetId]);
  if (!target) return { error: 'missing' };
  if (user.role !== 'admin' && target.broker_id !== user.id) return { error: 'forbidden' };
  if (target.status === 'paid') return { error: 'paid' };

  const already = await get(
    `SELECT id FROM receipts WHERE target_type = ? AND target_id = ? AND status = 'submitted'`,
    [targetType, targetId]
  );
  if (already) return { ok: true, duplicate: true };

  await run(
    `INSERT INTO receipts (broker_id, target_type, target_id, amount, media_url, status, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?)`,
    [target.broker_id, targetType, targetId, amount || target.amount || target.price || 0, mediaUrl, 'submitted', now(), now()]
  );
  refreshAll();
  return { ok: true };
}

export async function revertRentalAction(id) {
  await requireRole(['admin']);
  const entry = await get(`SELECT * FROM commission_entries WHERE id = ?`, [id]);
  if (!entry) return;
  await run(`UPDATE commission_entries SET status = 'void', updated_at = ? WHERE id = ?`, [now(), id]);
  await run(`UPDATE listings SET status = 'published', updated_at = ? WHERE id = ?`, [now(), entry.listing_id]);
  await run(
    `UPDATE receipts SET status = 'rejected', reason = ?, updated_at = ? WHERE target_type = 'commission' AND target_id = ? AND status = 'submitted'`,
    ['reverted', now(), id]
  );
  refreshAll();
}

export async function reviewReceiptAction(id, decision, reason) {
  await requireRole(['admin']);
  const receipt = await get(`SELECT * FROM receipts WHERE id = ?`, [id]);
  if (!receipt) return;
  const status = decision === 'confirm' ? 'confirmed' : 'rejected';
  await run(`UPDATE receipts SET status = ?, reason = ?, updated_at = ? WHERE id = ?`, [
    status,
    reason || null,
    now(),
    id,
  ]);
  if (decision === 'confirm') {
    if (receipt.target_type === 'commission') {
      await run(`UPDATE commission_entries SET status = 'paid', updated_at = ? WHERE id = ?`, [
        now(),
        receipt.target_id,
      ]);
    } else {
      await run(`UPDATE package_requests SET status = 'confirmed', updated_at = ? WHERE id = ?`, [
        now(),
        receipt.target_id,
      ]);
    }
  }
  refreshAll();
}

export async function adjustCommissionAction(prevState, formData) {
  await requireRole(['admin']);
  const id = Number(formData.get('id'));
  const amount = Number(formData.get('amount'));
  const action = String(formData.get('action') || 'set');
  if (!id) return { error: 'fields' };
  if (action === 'waive') {
    await run(`UPDATE commission_entries SET status = 'paid', amount = 0, note = 'waived', updated_at = ? WHERE id = ?`, [now(), id]);
  } else if (Number.isFinite(amount)) {
    await run(`UPDATE commission_entries SET amount = ?, updated_at = ? WHERE id = ?`, [Math.max(0, amount), now(), id]);
  }
  refreshAll();
  return { ok: true };
}

export async function suspendBrokerAction(id, suspended) {
  await requireRole(['admin']);
  await run(`UPDATE users SET suspended = ? WHERE id = ? AND role = 'broker'`, [suspended ? 1 : 0, id]);
  refreshAll();
}
