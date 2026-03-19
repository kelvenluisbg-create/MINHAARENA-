import MeClient from './meClient';

export default function MePage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6">
        <h1 className="text-2xl font-semibold">Minhas reservas</h1>
        <p className="mt-2 text-sm text-slate-300">
          Aqui você consegue pagar (Pix demo), cancelar e ver o status de cada reserva.
        </p>
      </div>
      <MeClient />
    </div>
  );
}
