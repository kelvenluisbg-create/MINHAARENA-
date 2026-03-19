import { NextResponse } from 'next/server';
import { db, expireHolds } from '@/lib/db';
import { CancelBookingSchema } from '@/lib/validation';
import { getUserId, isAdmin } from '@/lib/security';

export async function POST(req: Request, { params }: { params: Promise<{ bookingId: string }> }) {
  expireHolds();
  const { bookingId } = await params;
  const d = db();
  const b = d.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as
    | { id: string; status: string; user_id: string }
    | undefined;
  if (!b) return NextResponse.json({ error: 'Booking not found' }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const parsed = CancelBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const userId = getUserId();
  const can = isAdmin() || b.user_id === userId;
  if (!can) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  if (['CANCELLED', 'EXPIRED'].includes(b.status)) {
    return NextResponse.json({ error: `Already ${b.status}` }, { status: 409 });
  }

  const nowIso = new Date().toISOString();
  d.prepare(
    `UPDATE bookings
     SET status='CANCELLED', cancelled_at=@now, updated_at=@now, cancellation_reason=@reason
     WHERE id=@id`
  ).run({ id: bookingId, now: nowIso, reason: parsed.data.reason || 'Cancelado pelo usuário' });

  const booking = d.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  return NextResponse.json({ booking });
}
