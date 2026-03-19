import { NextResponse } from 'next/server';
import { db, expireHolds } from '@/lib/db';

export async function GET(_: Request, { params }: { params: Promise<{ venueId: string }> }) {
  expireHolds();
  const { venueId } = await params;
  const d = db();
  const venue = d.prepare('SELECT * FROM venues WHERE id = ?').get(venueId) as unknown;
  if (!venue) return NextResponse.json({ error: 'Venue not found' }, { status: 404 });
  const courts = d
    .prepare('SELECT * FROM courts WHERE venue_id = ? AND active = 1 ORDER BY name')
    .all(venueId);

  return NextResponse.json({ venue, courts });
}
