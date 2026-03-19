import AdminClient from './adminClient';

export default function AdminPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6">
        <h1 className="text-2xl font-semibold">Admin (demo)</h1>
        <p className="mt-2 text-sm text-slate-300">
          Aprovar reservas “PAY_ON_SITE” e ver pendências de Pix. Token padrão: <b>admin123</b> (mude com ADMIN_TOKEN).
        </p>
      </div>
      <AdminClient />
    </div>
  );
}
