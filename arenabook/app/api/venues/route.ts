import { NextResponse } from 'next/server';
import { db, expireHolds } from '@/lib/db';

export async function GET() {
  expireHolds();
  const d = db();
  const venues = d.prepare('SELECT * FROM venues ORDER BY name').all() as Array<{
    id: string;
    name: string;
    address: string | null;
    city: string | null;
    state: string | null;
    timezone: string;
    open_hour: number;
    close_hour: number;
    slot_minutes: number;
    currency: string;
  }>;
  const courtsByVenue = d
    .prepare('SELECT * FROM courts WHERE venue_id = ? AND active = 1 ORDER BY name')
    .all('venue_demo_1') as unknown[];

  // attach courts (demo: single venue). In produção, consultar por venue.
  const result = venues.map((v) => ({
    ...v,
    courts: courtsByVenue,
  }));

  return NextResponse.json({ venues: result });
}
