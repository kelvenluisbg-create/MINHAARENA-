import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'ArenaBook (Demo)',
  description: 'MVP demo de agendamento de arenas/quadras',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>
        <div className="min-h-screen bg-slate-950 text-slate-100">
          <header className="border-b border-slate-800 bg-slate-950/70 backdrop-blur">
            <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
              <Link href="/" className="font-semibold tracking-tight">
                ArenaBook <span className="text-slate-400">(Demo)</span>
              </Link>
              <nav className="flex items-center gap-4 text-sm">
                <Link className="text-slate-300 hover:text-white" href="/me">Minhas reservas</Link>
                <Link className="text-slate-300 hover:text-white" href="/admin">Admin</Link>
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
          <footer className="border-t border-slate-800 px-4 py-6 text-center text-xs text-slate-500">
            MVP funcional (demo) — pagamentos Pix/cartão simulados. Em produção, integrar PSP/checkout.
          </footer>
        </div>
      </body>
    </html>
  );
}
