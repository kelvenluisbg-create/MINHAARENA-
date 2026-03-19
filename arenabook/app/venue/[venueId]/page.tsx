import Link from 'next/link';
import { todayISODate, addDaysISO, minutesToHHMM, hhToMinutes } from '@/lib/time';
import VenueClient from './venueClient';

async function getVenue(venueId: string) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || ''}/api/venues/${venueId}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Venue not found');
  return res.json();
}

export default async function VenuePage({ params }: { params: Promise<{ venueId: string }> }) {
  const { venueId } = await params;
  const { venue, courts } = await getVenue(venueId);

  const date = todayISODate();
  const dates = Array.from({ length: 5 }).map((_, i) => addDaysISO(date, i));

  const start = hhToMinutes(venue.open_hour, 0);
  const end = hhToMinutes(venue.close_hour, 0);
  const slots: { start: number; end: number; label: string }[] = [];
  for (let m = start; m < end; m += venue.slot_minutes) {
    slots.push({ start: m, end: m + venue.slot_minutes, label: minutesToHHMM(m) });
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">{venue.name}</h1>
            <p className="mt-1 text-sm text-slate-400">{venue.address} — {venue.city}/{venue.state}</p>
          </div>
          <Link href="/" className="text-sm text-slate-300 hover:text-white">← voltar</Link>
        </div>
        <p className="mt-3 text-sm text-slate-300">
          Se escolher <b>Pix</b>, a reserva fica em <b>hold</b> e expira em ~5 min se não pagar. Se escolher <b>pagar no local</b>,
          o gestor precisa aprovar.
        </p>
      </div>

      <VenueClient venue={venue} courts={courts} dates={dates} slots={slots} />
    </div>
  );
}
