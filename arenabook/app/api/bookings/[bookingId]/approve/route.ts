import { NextResponse } from 'next/server';
import { db, expireHolds } from '@/lib/db';
import { isAdmin } from '@/lib/security';

export async function POST(_: Request, { params }: { params: Promise<{ bookingId: string }> }) {
  expireHolds();
  if (!isAdmin()) return NextResponse.json({ error: 'Unauthorized (admin token)' }, { status: 401 });

  const { bookingId } = await params;
  const d = db();
  const b = d.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as
    | { id: string; status: string }
    | undefined;
  if (!b) return NextResponse.json({ error: 'Booking not found' }, { status: 404 });

  if (b.status !== 'PENDING_APPROVAL') {
    return NextResponse.json({ error: `Booking not approvable (status=${b.status})` }, { status: 409 });
  }

  const nowIso = new Date().toISOString();
  d.prepare(
    `UPDATE bookings
     SET status='CONFIRMED', approved_at=@now, updated_at=@now
     WHERE id=@id`
  ).run({ id: bookingId, now: nowIso });

  const booking = d.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  return NextResponse.json({ booking });
}
