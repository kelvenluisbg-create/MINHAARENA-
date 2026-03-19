'use client';

import { useEffect, useMemo, useState } from 'react';
import type { BookingMe } from '@/lib/types';

function ensureUserId() {
  const k = 'arenabook_user_id';
  let v = localStorage.getItem(k);
  if (!v) {
    v = `u_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
    localStorage.setItem(k, v);
  }
  return v;
}

function statusBadge(status: string) {
  const base = 'inline-flex rounded-lg px-2 py-1 text-xs font-semibold';
  if (status === 'CONFIRMED') return `${base} bg-emerald-400/90 text-slate-950`;
  if (status === 'PENDING_PAYMENT') return `${base} bg-amber-300 text-slate-950`;
  if (status === 'PENDING_APPROVAL') return `${base} bg-sky-300 text-slate-950`;
  if (status === 'EXPIRED') return `${base} bg-slate-700 text-slate-100`;
  return `${base} bg-rose-400/90 text-slate-950`;
}

export default function MeClient() {
  const [rows, setRows] = useState<BookingMe[]>([]);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const userId = useMemo(() => (typeof window === 'undefined' ? 'anon' : ensureUserId()), []);

  async function load() {
    setBusy(true);
    try {
      const res = await fetch('/api/bookings?userOnly=1', { headers: { 'x-user-id': userId } });
      const data = await res.json();
      setRows(data.bookings || []);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function pay(id: string) {
    setBusy(true);
    setToast(null);
    try {
      const res = await fetch(`/api/bookings/${id}/pay`, { method: 'POST', headers: { 'x-user-id': userId } });
      const data = await res.json();
      if (!res.ok) {
        setToast(data.error || 'Falha ao pagar');
      } else {
        setToast('Pagamento (demo) confirmado!');
        await load();
      }
    } finally {
      setBusy(false);
    }
  }

  async function cancel(id: string) {
    const reason = prompt('Motivo do cancelamento (opcional):') || undefined;
    setBusy(true);
    setToast(null);
    try {
      const res = await fetch(`/api/bookings/${id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) setToast(data.error || 'Falha ao cancelar');
      else {
        setToast('Reserva cancelada.');
        await load();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {toast && <div className="rounded-2xl border border-slate-700 bg-slate-900/40 p-4 text-sm text-slate-200">{toast}</div>}

      <div className="rounded-2xl border border-slate-800 overflow-hidden">
        <table className="w-full border-collapse bg-slate-950/30">
          <thead>
            <tr className="text-left text-xs text-slate-400">
              <th className="border-b border-slate-800 px-3 py-3">Quando</th>
              <th className="border-b border-slate-800 px-3 py-3">Local</th>
              <th className="border-b border-slate-800 px-3 py-3">Quadra</th>
              <th className="border-b border-slate-800 px-3 py-3">Pagamento</th>
              <th className="border-b border-slate-800 px-3 py-3">Status</th>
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
                <td className="border-b border-slate-900 px-3 py-3 text-slate-300">{r.venue_name}</td>
                <td className="border-b border-slate-900 px-3 py-3 text-slate-300">{r.court_name}</td>
                <td className="border-b border-slate-900 px-3 py-3 text-slate-300">
                  <div className="text-xs">{r.payment_method}</div>
                  <div className="text-[11px] text-slate-500">
                    {(r.amount_cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </div>
                  {r.payment_method === 'PIX' && r.status === 'PENDING_PAYMENT' && (
                    <div className="mt-2 rounded-lg bg-slate-900/60 p-2 text-[11px] text-slate-200">
                      <div className="font-semibold">Pix (demo payload)</div>
                      <div className="break-all text-slate-400">{r.pix_payload}</div>
                      <div className="mt-1 text-slate-500">Expira: {new Date(r.expires_at).toLocaleTimeString('pt-BR')}</div>
                    </div>
                  )}
                </td>
                <td className="border-b border-slate-900 px-3 py-3">
                  <span className={statusBadge(r.status)}>{r.status}</span>
                </td>
                <td className="border-b border-slate-900 px-3 py-3">
                  <div className="flex flex-wrap gap-2">
                    {r.payment_method === 'PIX' && r.status === 'PENDING_PAYMENT' && (
                      <button
                        onClick={() => pay(r.id)}
                        className="rounded-xl bg-amber-300 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-200"
                        disabled={busy}
                      >
                        Pagar (demo)
                      </button>
                    )}
                    {!['CANCELLED', 'EXPIRED'].includes(r.status) && (
                      <button
                        onClick={() => cancel(r.id)}
                        className="rounded-xl bg-rose-400/90 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-rose-300"
                        disabled={busy}
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}

            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-10 text-center text-sm text-slate-400">
                  Nenhuma reserva ainda. Vá em “Ver agenda” e reserve um horário.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-slate-500">{busy ? 'Processando…' : ' '}</div>
    </div>
  );
}
