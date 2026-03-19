'use client';

import { useEffect, useMemo, useState } from 'react';
import type { BookingPublic } from '@/lib/types';

export default function AdminClient() {
  const [token, setToken] = useState('admin123');
  const [rows, setRows] = useState<BookingPublic[]>([]);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const headers = useMemo(() => ({ 'x-admin-token': token }), [token]);

  async function load() {
    setBusy(true);
    try {
      // Quick admin list: use venue/date range? For demo, we just read userOnly list by scanning DB via a special trick:
      // We'll call /api/bookings?venueId=... date=... for today and next days.
      const dates: string[] = [];
      const d0 = new Date();
      for (let i = 0; i < 7; i++) {
        const d = new Date(d0);
        d.setDate(d.getDate() + i);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        dates.push(iso);
      }

      const all: BookingPublic[] = [];
      for (const date of dates) {
        const res = await fetch(`/api/bookings?venueId=venue_demo_1&date=${date}`, { headers });
        const data = await res.json();
        (data.bookings || []).forEach((b: unknown) => all.push(b as BookingPublic));
      }

      // sort
      all.sort((a, b) => (a.date + a.start_minute).localeCompare(b.date + b.start_minute));
      setRows(all);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function approve(id: string) {
    setBusy(true);
    setToast(null);
    try {
      const res = await fetch(`/api/bookings/${id}/approve`, { method: 'POST', headers });
      const data = await res.json();
      if (!res.ok) setToast(data.error || 'Falha ao aprovar');
      else {
        setToast('Reserva aprovada!');
        await load();
      }
    } finally {
      setBusy(false);
    }
  }

  async function expireNow() {
    setBusy(true);
    setToast(null);
    try {
      const res = await fetch('/api/maintenance/expire-holds', { method: 'POST', headers });
      const data = await res.json();
      setToast(`Holds expirados: ${data.expired}`);
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/20 p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <label className="text-sm text-slate-300">
            Admin token
            <input
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/50 px-3 py-2 text-sm text-slate-100 outline-none"
            />
          </label>
          <div className="flex gap-2">
            <button onClick={load} className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100" disabled={busy}>
              Recarregar
            </button>
            <button onClick={expireNow} className="rounded-xl bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-700" disabled={busy}>
              Expirar holds (Pix)
            </button>
          </div>
        </div>
      </div>

      {toast && <div className="rounded-2xl border border-slate-700 bg-slate-900/40 p-4 text-sm text-slate-200">{toast}</div>}

      <div className="rounded-2xl border border-slate-800 overflow-hidden">
        <table className="w-full border-collapse bg-slate-950/30">
          <thead>
            <tr className="text-left text-xs text-slate-400">
              <th className="border-b border-slate-800 px-3 py-3">Quando</th>
              <th className="border-b border-slate-800 px-3 py-3">Quadra</th>
              <th className="border-b border-slate-800 px-3 py-3">Status</th>
              <th className="border-b border-slate-800 px-3 py-3">Pagamento</th>
              <th className="border-b border-slate-800 px-3 py-3">Ações</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="text-sm">
                <td className="border-b border-slate-900 px-3 py-3 text-slate-200">
                  <div className="font-medium">{r.date}</div>
                  <div className="text-xs text-slate-400">
                    {String(Math.floor(r.start_minute / 60)).padStart(2, '0')}:{String(r.start_minute % 60).padStart(2, '0')}–
                    {String(Math.floor(r.end_minute / 60)).padStart(2, '0')}:{String(r.end_minute % 60).padStart(2, '0')}
                  </div>
                </td>
                <td className="border-b border-slate-900 px-3 py-3 text-slate-300">{r.court_id}</td>
                <td className="border-b border-slate-900 px-3 py-3 text-slate-300">{r.status}</td>
                <td className="border-b border-slate-900 px-3 py-3 text-slate-300">{r.payment_method}</td>
                <td className="border-b border-slate-900 px-3 py-3">
                  {r.status === 'PENDING_APPROVAL' ? (
                    <button
                      onClick={() => approve(r.id)}
                      className="rounded-xl bg-sky-300 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-200"
                      disabled={busy}
                    >
                      Aprovar
                    </button>
                  ) : (
                    <span className="text-xs text-slate-600">—</span>
                  )}
                </td>
              </tr>
            ))}

            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-10 text-center text-sm text-slate-400">Sem reservas (ainda).</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-slate-500">{busy ? 'Processando…' : ' '}</div>
    </div>
  );
}
