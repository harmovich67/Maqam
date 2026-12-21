// Portable schema. Flags are INTEGER 0/1 in both dialects; timestamps and
// JSON blobs are TEXT so the same query text works on SQLite and Postgres.
const TABLES = [
`CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL,
  phone TEXT,
  company TEXT,
  bio TEXT,
  avatar TEXT,
  verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  broker_id INTEGER NOT NULL,
  category_id INTEGER NOT NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_ar TEXT,
  description_en TEXT,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  address TEXT,
  price_monthly INTEGER NOT NULL,
  area_m2 INTEGER,
  rooms INTEGER,
  bathrooms INTEGER,
  floor INTEGER,
  total_floors INTEGER,
  furnished INTEGER NOT NULL DEFAULT 0,
  amenities TEXT NOT NULL DEFAULT '[]',
  cover TEXT,
  cover_thumb TEXT,
  video_url TEXT,
  video_poster TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  featured INTEGER NOT NULL DEFAULT 0,
  available_from TEXT,
  reject_reason TEXT,
  views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS listing_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  listing_id INTEGER NOT NULL,
  url TEXT NOT NULL,
  room TEXT,
  position INTEGER NOT NULL DEFAULT 0
)`,
`CREATE TABLE IF NOT EXISTS favourites (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  user_id INTEGER NOT NULL,
  listing_id INTEGER NOT NULL,
  created_at TEXT NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  listing_id INTEGER NOT NULL,
  broker_id INTEGER NOT NULL,
  tenant_id INTEGER,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  kind TEXT NOT NULL,
  mime TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  data TEXT NOT NULL,
  owner_id INTEGER,
  listing_id INTEGER,
  created_at TEXT NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS live_tours (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  listing_id INTEGER NOT NULL,
  broker_id INTEGER NOT NULL,
  tenant_id INTEGER,
  name TEXT NOT NULL,
  phone TEXT,
  mode TEXT NOT NULL DEFAULT 'now',
  scheduled_at TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  join_url TEXT,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS commission_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  broker_id INTEGER NOT NULL,
  listing_id INTEGER NOT NULL,
  rent INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  rule TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'due',
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS receipts (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  broker_id INTEGER NOT NULL,
  target_type TEXT NOT NULL,
  target_id INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  media_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'submitted',
  reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS package_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  broker_id INTEGER NOT NULL,
  package_key TEXT NOT NULL,
  price INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested',
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS signals (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  tour_id INTEGER NOT NULL,
  role TEXT NOT NULL,
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT_MARK,
  listing_id INTEGER NOT NULL,
  reporter_id INTEGER,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
)`,
];

function forDialect(dialect) {
  const pk = dialect === 'pg'
    ? 'SERIAL PRIMARY KEY'
    : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  return TABLES.map((s) => s.replace(/INTEGER PRIMARY KEY AUTOINCREMENT_MARK/g, pk));
}

export const MIGRATIONS = [
  `ALTER TABLE listings ADD COLUMN video_url TEXT`,
  `ALTER TABLE listings ADD COLUMN video_poster TEXT`,
  `ALTER TABLE listings ADD COLUMN cover_thumb TEXT`,
  `ALTER TABLE listing_photos ADD COLUMN thumb TEXT`,
  `ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0`,
];

export const DATA_FIXES = [
  `UPDATE live_tours SET join_url = '/live/' || id WHERE join_url LIKE 'https://meet.jit.si%'`,
];

export const SCHEMA = {
  sqlite: forDialect('sqlite'),
  pg: forDialect('pg'),
};
