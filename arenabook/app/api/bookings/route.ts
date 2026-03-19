import { NextResponse } from 'next/server';
import { db, expireHolds, type PaymentMethod, type BookingStatus } from '@/lib/db';
import { uid } from '@/lib/ids';
import { CreateBookingSchema } from '@/lib/validation';
import { getUserId } from '@/lib/security';

export async function GET(req: Request) {
  expireHolds();
  const url = new URL(req.url);
  const venueId = url.searchParams.get('venueId');
  const date = url.searchParams.get('date');
  const userOnly = url.searchParams.get('userOnly') === '1';

  const d = db();

  if (userOnly) {
    const userId = getUserId();
    const rows = d
      .prepare(
        `SELECT b.*, c.name as court_name, v.name as venue_name
         FROM bookings b
         JOIN courts c ON c.id = b.court_id
         JOIN venues v ON v.id = b.venue_id
         WHERE b.user_id = ?
         ORDER BY b.date DESC, b.start_minute ASC`
      )
      .all(userId) as unknown[];
    return NextResponse.json({ bookings: rows });
  }

  if (!venueId || !date) {
    return NextResponse.json({ error: 'venueId and date are required' }, { status: 400 });
  }

  const rows = d
    .prepare(
      `SELECT id, venue_id, court_id, date, start_minute, end_minute, status, payment_method, amount_cents, expires_at
       FROM bookings
       WHERE venue_id = ? AND date = ? AND status IN ('PENDING_PAYMENT','PENDING_APPROVAL','CONFIRMED')`
    )
    .all(venueId, date);

  return NextResponse.json({ bookings: rows });
}

export async function POST(req: Request) {
  expireHolds();
  const body = await req.json().catch(() => null);
  const parsed = CreateBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload', details: parsed.error.flatten() }, { status: 400 });
  }

  const {
    venueId,
    courtId,
    date,
    startMinute,
    endMinute,
    paymentMethod,
    userName,
    userPhone,
  } = parsed.data;

  const d = db();

  // Validate court belongs to venue
  const court = d
    .prepare('SELECT id, venue_id, name, price_cents FROM courts WHERE id = ? AND venue_id = ? AND active = 1')
    .get(courtId, venueId) as
    | { id: string; venue_id: string; name: string; price_cents: number }
    | undefined;
  if (!court) return NextResponse.json({ error: 'Court not found' }, { status: 404 });

  const nowIso = new Date().toISOString();
  const id = uid('bk');

  let status: BookingStatus = 'CONFIRMED';
  let expiresAt: string | null = null;
  let pixPayload: string | null = null;

  const pm = paymentMethod as PaymentMethod;

  if (pm === 'PIX') {
    status = 'PENDING_PAYMENT';
    expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    // Demo payload (não é um Pix real). Em produção, integrar PSP / QR EMV.
    pixPayload = `PIX_DEMO|booking=${id}|amount=${court.price_cents}|expires=${expiresAt}`;
  } else if (pm === 'PAY_ON_SITE') {
    status = 'PENDING_APPROVAL';
  } else {
    // CARD: demo confirms immediately.
    status = 'CONFIRMED';
  }

  try {
    d.prepare(
      `INSERT INTO bookings (
        id, venue_id, court_id, user_id, user_name, user_phone,
        date, start_minute, end_minute,
        status, payment_method, amount_cents,
        created_at, updated_at, expires_at, pix_payload
      ) VALUES (
        @id, @venue_id, @court_id, @user_id, @user_name, @user_phone,
        @date, @start_minute, @end_minute,
        @status, @payment_method, @amount_cents,
        @created_at, @updated_at, @expires_at, @pix_payload
      )`
    ).run({
      id,
      venue_id: venueId,
      court_id: courtId,
      user_id: getUserId(),
      user_name: userName || null,
      user_phone: userPhone || null,
      date,
      start_minute: startMinute,
      end_minute: endMinute,
      status,
      payment_method: pm,
      amount_cents: court.price_cents,
      created_at: nowIso,
      updated_at: nowIso,
      expires_at: expiresAt,
      pix_payload: pixPayload,
    });
  } catch (e: unknown) {
    // Unique constraint conflict (double booking)
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes('UNIQUE')) {
      return NextResponse.json({ error: 'Horário indisponível (conflito de agenda).' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Erro ao criar reserva', details: msg }, { status: 500 });
  }

  const booking = d.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as unknown;
  return NextResponse.json({ booking }, { status: 201 });
}
