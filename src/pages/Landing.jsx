import { Link } from 'react-router-dom';
import { ReceiptText, Sparkles, ShieldCheck, Zap } from 'lucide-react';

export default function Landing() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#08111f] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(124,58,237,.45),transparent_35%),radial-gradient(circle_at_85%_25%,rgba(14,165,233,.30),transparent_32%)]" />
      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-8">
        <header className="flex items-center justify-between gap-4">
          <Link to="/" className="group flex items-center gap-3 transition-all hover:-translate-y-0.5">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-600 shadow-lg shadow-violet-700/30 transition-transform group-hover:scale-105">
              <ReceiptText size={25} />
            </span>
            <span>
              <b className="block text-2xl font-black">ReciboAI</b>
              <small className="text-slate-300">Gestão inteligente de recibos e despesas com IA</small>
            </span>
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-2xl bg-white px-6 py-3 font-black text-slate-950 shadow-lg shadow-black/20 transition-all hover:-translate-y-1 hover:shadow-xl active:translate-y-0"
            >
              Entrar
            </Link>
            <Link
              to="/register"
              className="rounded-2xl bg-violet-600 px-6 py-3 font-black text-white shadow-lg shadow-violet-700/30 transition-all hover:-translate-y-1 hover:bg-violet-500 hover:shadow-xl active:translate-y-0"
            >
              Registar
            </Link>
          </nav>
        </header>

        <section className="grid flex-1 items-center gap-12 py-16 lg:grid-cols-[1fr_0.9fr]">
          <div>
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-violet-100 backdrop-blur">
              <Sparkles size={18} /> IA para recibos, despesas e relatórios
            </div>
            <h1 className="max-w-3xl text-5xl font-black leading-tight tracking-tight md:text-7xl">
              Fotografa recibos. A IA organiza tudo.
            </h1>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-2xl bg-violet-600 px-7 py-4 font-black text-white shadow-xl shadow-violet-900/30 transition-all hover:-translate-y-1 hover:bg-violet-500 active:translate-y-0"
              >
                <Sparkles size={20} /> Entrar
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-7 py-4 font-black text-white backdrop-blur transition-all hover:-translate-y-1 hover:bg-white/15 active:translate-y-0"
              >
                Criar conta
              </Link>
            </div>
            <div className="mt-10 grid max-w-2xl gap-4 sm:grid-cols-3">
              <Stat value="10" label="recibos grátis" />
              <Stat value="PT-PT" label="produto em português" />
              <Stat value="RGPD" label="preparado" />
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-white/10 p-5 shadow-2xl shadow-black/30 backdrop-blur-xl">
            <div className="rounded-[1.5rem] bg-white p-6 text-slate-950">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-black">Dashboard</h2>
                <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-700">PT</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Card title="Total de despesas" value="€0,00" />
                <Card title="N.º de recibos" value="0" />
                <Card title="Média por recibo" value="€0,00" />
                <Card title="IVA dedutível" value="€0,00" />
              </div>
              <div className="mt-5 rounded-3xl bg-slate-50 p-5">
                <h3 className="mb-4 font-black">Começa por adicionar o teu primeiro recibo</h3>
                <div className="grid place-items-center rounded-3xl border border-dashed border-violet-300 p-10 text-center text-violet-700">
                  <ReceiptText size={42} />
                  <b className="mt-3">Carregar recibo</b>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function Stat({ value, label }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/10 p-5 backdrop-blur">
      <b className="block text-2xl font-black">{value}</b>
      <span className="text-sm text-slate-300">{label}</span>
    </div>
  );
}

function Card({ title, value }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <b className="mt-1 block text-2xl">{value}</b>
    </div>
  );
}
