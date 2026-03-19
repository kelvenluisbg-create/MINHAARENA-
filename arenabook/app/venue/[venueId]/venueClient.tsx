'use client';

import { useEffect, useMemo, useState } from 'react';
import { minutesToHHMM } from '@/lib/time';
import type { BookingPublic, Court, Venue } from '@/lib/types';

function ensureUserId() {
  const k = 'arenabook_user_id';
  let v = localStorage.getItem(k);
  if (!v) {
    v = `u_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
    localStorage.setItem(k, v);
  }
  return v;
}

export default function VenueClient({
  venue,
  courts,
  dates,
  slots,
}: {
  venue: Venue;
  courts: Court[];
  dates: string[];
  slots: Array<{ start: number; end: number; label: string }>;
}) {
  const [selectedDate, setSelectedDate] = useState(dates[0]);
  const [bookings, setBookings] = useState<BookingPublic[]>([]);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const userId = useMemo(() => {
    if (typeof window === 'undefined') return 'anon';
    return ensureUserId();
  }, []);

  async function load() {
    setBusy(true);
    try {
      const res = await fetch(`/api/bookings?venueId=${encodeURIComponent(venue.id)}&date=${encodeURIComponent(selectedDate)}`, {
        headers: { 'x-user-id': userId },
      });
      const data = await res.json();
      setBookings(data.bookings || []);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  function isTaken(courtId: string, startMinute: number, endMinute: number) {
    return bookings.some(
      (b) => b.court_id === courtId && b.start_minute === startMinute && b.end_minute === endMinute
    );
  }

  async function createBooking(court: Court, slot: { start: number; end: number }) {
    const paymentMethod = prompt(
      'Pagamento? Digite: PIX, CARD ou PAY_ON_SITE\n\nPIX = hold 5 min (pagar depois)\nCARD = confirmado (demo)\nPAY_ON_SITE = gestor aprova'
    );
    if (!paymentMethod) return;

    const pm = paymentMethod.trim().toUpperCase();
    if (!['PIX', 'CARD', 'PAY_ON_SITE'].includes(pm)) {
      setToast('Método inválido. Use PIX, CARD ou PAY_ON_SITE.');
      return;
    }

    const userName = prompt('Seu nome (opcional):') || undefined;
    const userPhone = prompt('Seu telefone (opcional):') || undefined;

    setBusy(true);
    setToast(null);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
        body: JSON.stringify({
          venueId: venue.id,
          courtId: court.id,
          date: selectedDate,
          startMinute: slot.start,
          endMinute: slot.end,
          paymentMethod: pm,
          userName,
          userPhone,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setToast(data.error || 'Erro ao reservar');
        return;
      }

      const b = data.booking;
      if (b.payment_method === 'PIX' && b.status === 'PENDING_PAYMENT') {
        setToast(
          `Reserva criada em HOLD até ${new Date(b.expires_at).toLocaleTimeString('pt-BR')} — vá em “Minhas reservas” para pagar (demo).`
        );
      } else if (b.payment_method === 'PAY_ON_SITE') {
        setToast('Reserva enviada para aprovação do gestor.');
      } else {
        setToast('Reserva confirmada!');
      }

      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {dates.map((d: string) => (
          <button
            key={d}
            onClick={() => setSelectedDate(d)}
            className={`rounded-xl border px-3 py-2 text-sm ${
              selectedDate === d
                ? 'border-white bg-white text-slate-900'
                : 'border-slate-800 bg-slate-900/20 text-slate-200 hover:border-slate-600'
            }`}
          >
            {d}
          </button>
        ))}
        <div className="ml-auto text-xs text-slate-400">{busy ? 'Atualizando…' : ' '}</div>
      </div>

      {toast && (
        <div className="rounded-2xl border border-slate-700 bg-slate-900/40 p-4 text-sm text-slate-200">
          {toast}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-800">
        <table className="min-w-[900px] w-full border-collapse bg-slate-950/30">
          <thead>
            <tr className="text-left text-xs text-slate-400">
              <th className="border-b border-slate-800 px-3 py-3">Horário</th>
              {courts.map((c: Court) => (
                <th key={c.id} className="border-b border-slate-800 px-3 py-3">
                  <div className="text-slate-200">{c.name}</div>
                  <div className="text-[11px] text-slate-500">{c.sport} • {(c.price_cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slots.map((s: { start: number; end: number; label: string }) => (
              <tr key={s.start} className="text-sm">
                <td className="border-b border-slate-900 px-3 py-3 text-slate-300">
                  {s.label}–{minutesToHHMM(s.end)}
                </td>
                {courts.map((c: Court) => {
                  const taken = isTaken(c.id, s.start, s.end);
                  return (
                    <td key={c.id} className="border-b border-slate-900 px-3 py-3">
                      {taken ? (
                        <span className="inline-flex rounded-lg bg-slate-800 px-2 py-1 text-xs text-slate-200">Indisponível</span>
                      ) : (
                        <button
                          onClick={() => createBooking(c, { start: s.start, end: s.end })}
                          className="rounded-xl bg-emerald-400/90 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-300"
                        >
                          Reservar
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/20 p-5 text-sm text-slate-300">
        <div className="font-semibold text-white">Dica</div>
        <p className="mt-1">
          Se você abrir duas abas e tentar reservar o mesmo horário, a segunda deve falhar com “conflito de agenda”.
        </p>
      </div>
    </div>
  );
}
