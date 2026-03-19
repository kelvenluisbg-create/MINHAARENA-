import { NextResponse } from 'next/server';
import { expireHolds } from '@/lib/db';

export async function POST() {
  const changes = expireHolds();
  return NextResponse.json({ expired: changes });
}
