import { NextResponse } from 'next/server';
import { db, expireHolds } from '@/lib/db';
import { getUserId } from '@/lib/security';

export async function POST(_: Request, { params }: { params: Promise<{ bookingId: string }> }) {
  expireHolds();
  const { bookingId } = await params;
  const d = db();
  const b = d.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as
    | { id: string; user_id: string; status: string; payment_method: string; expires_at: string | null }
    | undefined;
  if (!b) return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
  if (b.user_id !== getUserId()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  if (b.status !== 'PENDING_PAYMENT') {
    return NextResponse.json({ error: `Booking not payable (status=${b.status})` }, { status: 409 });
  }
  if (b.payment_method !== 'PIX') {
    return NextResponse.json({ error: 'Only PIX demo payment supported here' }, { status: 409 });
  }

  const nowIso = new Date().toISOString();
  // Extra guard:
  if (b.expires_at && b.expires_at <= nowIso) {
    expireHolds();
    return NextResponse.json({ error: 'Hold expirado' }, { status: 410 });
  }

  d.prepare(
    `UPDATE bookings
     SET status='CONFIRMED', paid_at=@now, updated_at=@now
     WHERE id=@id`
  ).run({ id: bookingId, now: nowIso });

  const booking = d.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  return NextResponse.json({ booking });
}
