import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ReceiptText } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Login() {
  const navigate = useNavigate();
  const { user, login, loginWithGoogle, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user) navigate('/app', { replace: true });
  }, [user, navigate]);

  async function handleLogin(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');

    try {
      await login(email, password);
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setBusy(true);
    setError('');

    try {
      await loginWithGoogle();
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    if (!email) {
      setError('Escreve o teu email primeiro.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      await resetPassword(email);
      setSuccess('Enviámos um email para recuperares a palavra-passe.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Bem-vindo de volta" subtitle="Entra com email ou Google para continuar.">
      <form onSubmit={handleLogin} className="space-y-4">
        <Field icon={<Mail size={18} />} label="Email" type="email" value={email} onChange={setEmail} placeholder="teu@email.com" />

        <div>
          <label className="mb-2 block text-sm font-black text-slate-900">Palavra-passe</label>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100">
            <Lock size={18} className="text-slate-400" />
            <input className="w-full outline-none" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            <button type="button" onClick={() => setShowPassword((v) => !v)} className="text-slate-400 transition hover:-translate-y-0.5 hover:text-violet-600">
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-slate-500">
            <input type="checkbox" className="accent-violet-600" /> Lembrar-me
          </label>
          <button type="button" onClick={handleReset} className="font-bold text-violet-600 transition hover:-translate-y-0.5 hover:text-violet-500">
            Esqueci-me da palavra-passe
          </button>
        </div>

        {error && <p className="rounded-2xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
        {success && <p className="rounded-2xl bg-emerald-50 p-3 text-sm font-bold text-emerald-700">{success}</p>}

        <button disabled={busy} className="w-full rounded-2xl bg-violet-600 p-4 font-black text-white shadow-xl shadow-violet-200 transition-all hover:-translate-y-1 hover:bg-violet-500 active:translate-y-0 disabled:opacity-60">
          {busy ? 'A processar...' : 'Entrar'}
        </button>
      </form>

      <Divider />

      <button type="button" onClick={handleGoogle} disabled={busy} className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 font-black text-slate-900 transition-all hover:-translate-y-1 hover:border-violet-300 hover:shadow-lg active:translate-y-0 disabled:opacity-60">
        <GoogleIcon /> Entrar com Google
      </button>

      <p className="mt-6 text-center text-sm text-slate-500">
        Ainda não tens conta? <Link className="font-black text-violet-600 transition hover:text-violet-500" to="/register">Registar</Link>
      </p>
    </AuthLayout>
  );
}

function AuthLayout({ title, subtitle, children }) {
  return (
    <main className="min-h-screen bg-[#08111f] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(124,58,237,.45),transparent_35%),radial-gradient(circle_at_90%_20%,rgba(14,165,233,.28),transparent_35%)]" />
      <div className="relative mx-auto grid min-h-screen max-w-7xl items-center gap-12 px-6 py-10 lg:grid-cols-[1fr_520px]">
        <section>
          <Link to="/" className="mb-20 inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-3 font-black text-white transition-all hover:-translate-y-1 hover:bg-white/15">
            ← Voltar ao site
          </Link>
          <div className="flex items-center gap-4">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-violet-600 shadow-lg shadow-violet-700/30"><ReceiptText size={32} /></span>
            <div>
              <h1 className="text-4xl font-black">ReciboAI</h1>
              <p className="text-slate-300">Gestão inteligente de recibos e despesas com IA</p>
            </div>
          </div>
          <h2 className="mt-20 max-w-3xl text-5xl font-black leading-tight md:text-6xl">Organiza recibos, despesas e IVA em segundos.</h2>
        </section>

        <section className="rounded-[2rem] bg-white p-8 text-slate-950 shadow-2xl shadow-black/30">
          <p className="font-black text-violet-600">Entrar</p>
          <h2 className="mt-2 text-4xl font-black">{title}</h2>
          <p className="mt-3 text-slate-500">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </section>
      </div>
    </main>
  );
}

function Field({ label, icon, value, onChange, type = 'text', placeholder }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-black text-slate-900">{label}</label>
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100">
        <span className="text-slate-400">{icon}</span>
        <input className="w-full outline-none" type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      </div>
    </div>
  );
}

function Divider() {
  return <div className="my-6 flex items-center gap-3 text-sm text-slate-400"><span className="h-px flex-1 bg-slate-200" />ou<span className="h-px flex-1 bg-slate-200" /></div>;
}

function GoogleIcon() {
  return <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-lg font-black text-blue-600">G</span>;
}
