import Link from 'next/link';

import type { Court, Venue } from '@/lib/types';

type VenuesResponse = { venues: Array<Venue & { courts: Court[] }> };

async function getVenues(): Promise<VenuesResponse> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || ''}/api/venues`, {
    cache: 'no-store',
  });
  return res.json();
}

export default async function Home() {
  const data = await getVenues();
  const venues = data.venues || [];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6">
        <h1 className="text-2xl font-semibold">Agende sua quadra</h1>
        <p className="mt-2 text-sm text-slate-300">
          Escolha uma arena, selecione o horário e confirme com Pix (hold de 5 min), cartão (demo) ou pagar no local.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {venues.map((v) => (
          <div key={v.id} className="rounded-2xl border border-slate-800 bg-slate-900/20 p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">{v.name}</h2>
                <p className="mt-1 text-sm text-slate-400">
                  {v.address} — {v.city}/{v.state}
                </p>
                <p className="mt-3 text-xs text-slate-400">
                  Horário: {v.open_hour}:00–{v.close_hour}:00 • Slots: {v.slot_minutes} min
                </p>
              </div>
              <Link
                href={`/venue/${v.id}`}
                className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100"
              >
                Ver agenda
              </Link>
            </div>

            <div className="mt-4 grid gap-2">
              {(v.courts || []).map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl bg-slate-950/40 px-3 py-2">
                  <div>
                    <div className="text-sm font-medium">{c.name}</div>
                    <div className="text-xs text-slate-400">{c.sport}</div>
                  </div>
                  <div className="text-xs text-slate-300">
                    {(c.price_cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    <span className="text-slate-500"> /slot</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/20 p-5 text-sm text-slate-300">
        <h3 className="font-semibold text-white">Como testar (rápido)</h3>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Entre em uma arena e clique em um horário livre.</li>
          <li>Escolha o método: Pix (gera payload e expira), Cartão (confirma) ou Pagar no local (vai para aprovação).</li>
          <li>Veja em “Minhas reservas”. Se escolher “Pagar no local”, aprove no menu Admin.</li>
        </ol>
      </section>
    </div>
  );
}
