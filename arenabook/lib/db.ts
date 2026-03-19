import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const DB_PATH = path.join(process.cwd(), 'data', 'arenabook.sqlite');

let _db: Database.Database | null = null;

export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'PENDING_APPROVAL'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'EXPIRED';

export type PaymentMethod = 'PIX' | 'CARD' | 'PAY_ON_SITE';

export function db() {
  if (_db) return _db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  _db = new Database(DB_PATH);
  _db.pragma('journal_mode = WAL');
  migrate(_db);
  seedIfEmpty(_db);
  return _db;
}

function migrate(db: Database.Database) {
  db.exec(`
  CREATE TABLE IF NOT EXISTS venues (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    address TEXT,
    city TEXT,
    state TEXT,
    timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
    open_hour INTEGER NOT NULL DEFAULT 8,
    close_hour INTEGER NOT NULL DEFAULT 22,
    slot_minutes INTEGER NOT NULL DEFAULT 60,
    currency TEXT NOT NULL DEFAULT 'BRL'
  );

  CREATE TABLE IF NOT EXISTS courts (
    id TEXT PRIMARY KEY,
    venue_id TEXT NOT NULL,
    name TEXT NOT NULL,
    sport TEXT NOT NULL DEFAULT 'Futebol Society',
    price_cents INTEGER NOT NULL DEFAULT 12000,
    active INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (venue_id) REFERENCES venues(id)
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    venue_id TEXT NOT NULL,
    court_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_name TEXT,
    user_phone TEXT,
    date TEXT NOT NULL,               -- YYYY-MM-DD (local to venue timezone)
    start_minute INTEGER NOT NULL,    -- minutes since 00:00
    end_minute INTEGER NOT NULL,
    status TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    expires_at TEXT,                  -- used for PIX hold
    pix_payload TEXT,
    paid_at TEXT,
    approved_at TEXT,
    cancelled_at TEXT,
    cancellation_reason TEXT,
    notes TEXT,
    UNIQUE(court_id, date, start_minute, end_minute) ON CONFLICT ABORT,
    FOREIGN KEY (venue_id) REFERENCES venues(id),
    FOREIGN KEY (court_id) REFERENCES courts(id)
  );

  CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id, date);
  CREATE INDEX IF NOT EXISTS idx_bookings_venue_date ON bookings(venue_id, date);
  CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
  `);
}

function seedIfEmpty(db: Database.Database) {
  const row = db.prepare('SELECT COUNT(1) as c FROM venues').get() as { c: number };
  if (row.c > 0) return;

  const now = new Date().toISOString();

  db.prepare(
    'INSERT INTO venues (id, name, address, city, state, timezone, open_hour, close_hour, slot_minutes) VALUES (@id,@name,@address,@city,@state,@timezone,@open_hour,@close_hour,@slot_minutes)'
  ).run({
    id: 'venue_demo_1',
    name: 'ArenaBook Demo — Arena Central',
    address: 'Av. Exemplo, 123',
    city: 'São Paulo',
    state: 'SP',
    timezone: 'America/Sao_Paulo',
    open_hour: 8,
    close_hour: 22,
    slot_minutes: 60,
  });

  const insertCourt = db.prepare(
    'INSERT INTO courts (id, venue_id, name, sport, price_cents, active) VALUES (@id,@venue_id,@name,@sport,@price_cents,@active)'
  );

  insertCourt.run({
    id: 'court_demo_1',
    venue_id: 'venue_demo_1',
    name: 'Quadra 1 (Society)',
    sport: 'Futebol Society',
    price_cents: 14000,
    active: 1,
  });

  insertCourt.run({
    id: 'court_demo_2',
    venue_id: 'venue_demo_1',
    name: 'Quadra 2 (Beach Tennis)',
    sport: 'Beach Tennis',
    price_cents: 10000,
    active: 1,
  });

  // Nothing in bookings.
  db.prepare('PRAGMA user_version = 1').run();
  void now;
}

export function expireHolds() {
  const d = db();
  const nowIso = new Date().toISOString();
  const stmt = d.prepare(
    `UPDATE bookings
     SET status='EXPIRED', updated_at=@now, cancelled_at=@now, cancellation_reason='Pagamento não realizado a tempo (hold expirado)'
     WHERE status='PENDING_PAYMENT' AND expires_at IS NOT NULL AND expires_at <= @now`
  );
  const info = stmt.run({ now: nowIso });
  return info.changes;
}

export function moneyBRL(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
