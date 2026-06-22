import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, CartesianGrid,
} from 'recharts';
import {
  LogOut, UploadCloud, Trash2, Search, Home, ReceiptText, WalletCards, Tags, Users,
  BarChart3, Download, Settings, Bell, Camera, ShieldCheck, Sparkles, FileText, Eye,
  Pencil, Menu, Inbox, Lock, CreditCard, TrendingUp, CalendarDays, Building2, Percent,
  Banknote, FileSpreadsheet, Smartphone, Printer, FileDown,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { listenReceipts, removeReceipt, saveReceipt, uploadAndAnalyse } from '../lib/receipts';
import { downloadCSV, downloadExcelCompatible, printPDFReport } from '../lib/exporters';

const colors = ['#6d28d9', '#38bdf8', '#f59e0b', '#10b981', '#94a3b8', '#ec4899', '#ef4444'];

const sections = [
  { id: 'dashboard', icon: Home, label: 'Dashboard' },
  { id: 'receipts', icon: ReceiptText, label: 'Recibos' },
  { id: 'expenses', icon: WalletCards, label: 'Despesas' },
  { id: 'categories', icon: Tags, label: 'Categorias' },
  { id: 'suppliers', icon: Users, label: 'Fornecedores' },
  { id: 'reports', icon: BarChart3, label: 'Relatórios' },
  { id: 'ai', icon: Search, label: 'Pesquisa IA' },
  { id: 'exports', icon: Download, label: 'Exportações' },
  { id: 'settings', icon: Settings, label: 'Configurações' },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const [active, setActive] = useState('dashboard');
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [file, setFile] = useState(null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    if (!user?.uid) return;
    return listenReceipts(user.uid, setItems);
  }, [user?.uid]);

  const analytics = useMemo(() => buildAnalytics(items), [items]);
  const filtered = useMemo(() => items.filter((x) => JSON.stringify(x).toLowerCase().includes(q.toLowerCase())), [items, q]);

  async function analyse(selectedFile = file) {
    if (!selectedFile) return;
    setBusy(true);
    setError('');
    try {
      const result = await uploadAndAnalyse(user.uid, selectedFile);
      setDraft(normaliseReceipt(result));
    } catch (err) {
      setError(err.message || 'Não foi possível analisar o recibo.');
    } finally {
      setBusy(false);
    }
  }

  async function handleFileChange(e, autoAnalyse = false) {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setDraft(null);
    setError('');
    if (selected && autoAnalyse) {
      await analyse(selected);
    }
  }

  async function save() {
    if (!draft) return;
    await saveReceipt(user.uid, draft);
    setDraft(null);
    setFile(null);
    setError('');
    setActive('receipts');
  }

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <div className="mx-auto grid min-h-screen max-w-[1540px] grid-cols-1 lg:grid-cols-[250px_1fr_330px]">
        <aside className="hidden border-r border-white/10 darkglass p-5 text-white lg:block">
          <Logo />
          <nav className="mt-8 space-y-1">
            {sections.map(({ id, icon: Icon, label }) => (
              <button key={id} type="button" onClick={() => setActive(id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${active === id ? 'purple shadow-lg shadow-violet-950/20' : 'hover:bg-white/10'}`}>
                <Icon size={17} /><span className="flex-1">{label}</span>
              </button>
            ))}
          </nav>
          <div className="mt-10 rounded-2xl purple p-4">
            <b>Plano gratuito</b>
            <p className="mt-1 text-xs text-violet-100">{items.length}/10 recibos usados este mês</p>
            <button onClick={() => setActive('settings')} className="mt-4 w-full rounded-xl bg-white/15 py-2 text-sm font-bold transition hover:-translate-y-1 hover:bg-white/20">Gerir plano</button>
          </div>
          <button className="mt-4 flex w-full items-center gap-2 rounded-xl border border-white/10 px-3 py-3 text-sm transition hover:-translate-y-1 hover:bg-white/10"><ShieldCheck size={16} /> Dados protegidos</button>
          <button onClick={logout} className="mt-4 flex w-full items-center gap-2 rounded-xl bg-white/10 px-3 py-3 text-sm transition hover:-translate-y-1 hover:bg-white/15"><LogOut size={16} /> Terminar sessão</button>
        </aside>

        <main className="p-4 lg:p-8">
          <header className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button className="rounded-xl border bg-white p-3 lg:hidden"><Menu size={20} /></button>
              <div><h1 className="text-2xl font-black text-slate-950">{titleFor(active)}</h1><p className="text-sm text-slate-500">{subtitleFor(active)}</p></div>
            </div>
            <div className="flex items-center gap-3">
              <Bell size={20} />
              <div className="hidden items-center gap-3 md:flex">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-violet-100 font-black text-violet-700">{(user?.displayName || user?.email || 'U')[0].toUpperCase()}</div>
                <div><b className="text-sm">{user?.displayName || 'Utilizador'}</b><p className="text-xs text-slate-500">{user?.email}</p></div>
              </div>
            </div>
          </header>

          {active === 'dashboard' && <Dashboard items={items} analytics={analytics} setActive={setActive} />}
          {active === 'receipts' && <Receipts items={items} filtered={filtered} q={q} setQ={setQ} user={user} />}
          {active === 'expenses' && <Expenses analytics={analytics} items={items} />}
          {active === 'categories' && <Categories analytics={analytics} />}
          {active === 'suppliers' && <Suppliers analytics={analytics} />}
          {active === 'reports' && <Reports analytics={analytics} />}
          {active === 'ai' && <AISearch items={items} />}
          {active === 'exports' && <Exports items={items} analytics={analytics} />}
          {active === 'settings' && <SettingsPage user={user} logout={logout} />}
        </main>

        <aside className="p-4 lg:p-8">
          <div className="sticky top-6 space-y-5">
            <div className="rounded-3xl purple p-5 text-white soft">
              <h2 className="text-xl font-black">Adicionar recibo</h2>
              <p className="mt-1 text-sm text-violet-100">No telemóvel podes abrir a câmara e analisar logo.</p>

              <label className="mt-5 grid cursor-pointer place-items-center rounded-3xl border border-dashed border-white/70 p-8 text-center transition hover:-translate-y-1 hover:bg-white/10">
                <UploadCloud size={42} />
                <p className="mt-3 font-bold">Carregar ficheiro</p>
                <span className="mt-2 text-sm text-violet-100">PDF, PNG ou JPG até 1.5MB</span>
                <input ref={fileInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => handleFileChange(e, false)} />
              </label>

              <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFileChange(e, true)} />

              <button type="button" onClick={() => cameraInputRef.current?.click()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 font-bold text-violet-700 transition hover:-translate-y-1 hover:shadow-lg">
                <Camera size={17} /> Abrir câmara e analisar
              </button>

              {file && <p className="mt-3 truncate text-sm font-bold">{file.name}</p>}
              {error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
              <button onClick={() => analyse()} disabled={!file || busy} className="mt-4 w-full rounded-2xl bg-slate-950 p-4 font-bold text-white transition hover:-translate-y-1 hover:bg-slate-800 disabled:opacity-50">
                {busy ? 'A processar...' : 'Analisar com IA'}
              </button>
            </div>

            {draft && (
              <div className="rounded-3xl bg-white p-5 soft">
                <h3 className="font-black">Dados extraídos pela IA</h3>
                <div className="mt-4 space-y-3">
                  <Input label="Fornecedor" value={draft.supplier || ''} onChange={(v) => setDraft({ ...draft, supplier: v })} />
                  <Input label="NIF" value={draft.nif || ''} onChange={(v) => setDraft({ ...draft, nif: v })} />
                  <Input label="N.º da fatura" value={draft.invoiceNumber || ''} onChange={(v) => setDraft({ ...draft, invoiceNumber: v })} />
                  <Input label="Data" value={draft.date || ''} onChange={(v) => setDraft({ ...draft, date: v })} />
                  <Input label="Valor total" value={draft.amount || ''} onChange={(v) => setDraft({ ...draft, amount: v })} />
                  <Input label="IVA total" value={draft.vat || ''} onChange={(v) => setDraft({ ...draft, vat: v })} />
                  <Input label="IVA 6%" value={draft.vat6 || ''} onChange={(v) => setDraft({ ...draft, vat6: v })} />
                  <Input label="IVA 13%" value={draft.vat13 || ''} onChange={(v) => setDraft({ ...draft, vat13: v })} />
                  <Input label="IVA 23%" value={draft.vat23 || ''} onChange={(v) => setDraft({ ...draft, vat23: v })} />
                  <Input label="Categoria" value={draft.category || ''} onChange={(v) => setDraft({ ...draft, category: v })} />
                  <Input label="Método de pagamento" value={draft.paymentMethod || ''} onChange={(v) => setDraft({ ...draft, paymentMethod: v })} />
                  <button onClick={save} className="btn btn-primary w-full">Guardar recibo</button>
                </div>
              </div>
            )}

            <MobileTips />
            <Plans />
          </div>
        </aside>
      </div>
    </div>
  );
}

function Dashboard({ items, analytics, setActive }) {
  if (items.length === 0) {
    return (<><section className="grid gap-4 md:grid-cols-4"><Kpi icon={Banknote} title="Total do mês" value="0,00 €" /><Kpi icon={ReceiptText} title="Recibos" value="0" /><Kpi icon={Percent} title="IVA dedutível" value="0,00 €" /><Kpi icon={Building2} title="Fornecedores" value="0" /></section><EmptyState title="Ainda não tens recibos" text="Carrega o primeiro recibo no painel da direita. Depois o dashboard mostra gráficos reais, IVA por taxa, fornecedores e tendências mensais." action="Adicionar primeiro recibo" onAction={() => setActive('receipts')} /></>);
  }
  return (<><section className="grid gap-4 md:grid-cols-4"><Kpi icon={Banknote} title="Total do mês" value={money(analytics.monthTotal)} detail={`${analytics.monthCount} recibos este mês`} /><Kpi icon={ReceiptText} title="Total de recibos" value={items.length} detail={`Média: ${money(analytics.average)}`} /><Kpi icon={Percent} title="IVA dedutível" value={money(analytics.totalVat)} detail={`6% ${money(analytics.vat6)} · 13% ${money(analytics.vat13)} · 23% ${money(analytics.vat23)}`} /><Kpi icon={Building2} title="Fornecedores" value={analytics.suppliers.length} detail={analytics.topSupplier?.name || 'Sem fornecedor dominante'} /></section><section className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_.9fr]"><Panel title="Despesas por categoria"><CategoryChart chart={analytics.categoryChart} /></Panel><Panel title="Evolução mensal"><LineBlock months={analytics.monthlyChart} /></Panel></section><section className="mt-5 grid gap-5 xl:grid-cols-[1fr_1fr]"><Panel title="Top fornecedores"><SuppliersList suppliers={analytics.suppliers.slice(0, 6)} /></Panel><Panel title="IVA por taxa"><VatBars data={analytics.vatChart} /></Panel></section><Panel title="Últimos recibos" className="mt-5"><div className="space-y-2">{items.slice(0, 6).map((r, i) => <Row key={r.id} r={r} icon={i} />)}</div></Panel></>);
}

function Receipts({ items, filtered, q, setQ, user }) {
  return <Panel title="Recibos"><div className="mb-4 flex flex-col gap-3 md:flex-row"><div className="flex flex-1 items-center gap-2 rounded-xl border bg-white px-3"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar recibos..." className="w-full py-3 outline-none" /></div><button className="btn btn-primary">+ Novo recibo</button></div>{items.length === 0 ? <EmptyState title="Sem recibos adicionados" text="Quando adicionares recibos, eles aparecem aqui organizados por fornecedor, categoria, data, valor e IVA." /> : <ReceiptsTable rows={filtered} user={user} />}</Panel>;
}

function Expenses({ analytics, items }) {
  if (items.length === 0) return <EmptyState title="Despesas ainda vazio" text="As despesas aparecem automaticamente quando adicionares recibos." />;
  return <div className="space-y-5"><section className="grid gap-4 md:grid-cols-3"><Kpi icon={Banknote} title="Total" value={money(analytics.total)} /><Kpi icon={TrendingUp} title="Média por recibo" value={money(analytics.average)} /><Kpi icon={CalendarDays} title="Este mês" value={money(analytics.monthTotal)} /></section><Panel title="Despesas por mês"><LineBlock months={analytics.monthlyChart} /></Panel></div>;
}

function Categories({ analytics }) { return analytics.categoryChart.length === 0 ? <EmptyState title="Sem categorias ainda" text="As categorias serão criadas automaticamente quando adicionares recibos." /> : <Panel title="Categorias"><CategoryChart chart={analytics.categoryChart} /></Panel>; }
function Suppliers({ analytics }) { return analytics.suppliers.length === 0 ? <EmptyState title="Sem fornecedores" text="Os fornecedores aparecem automaticamente quando carregares recibos." /> : <Panel title="Fornecedores"><SuppliersList suppliers={analytics.suppliers} /></Panel>; }

function Reports({ analytics }) {
  return <div className="space-y-5"><section className="grid gap-4 md:grid-cols-4"><Kpi icon={Banknote} title="Total" value={money(analytics.total)} /><Kpi icon={Percent} title="IVA total" value={money(analytics.totalVat)} /><Kpi icon={ReceiptText} title="Recibos" value={analytics.count} /><Kpi icon={Building2} title="Fornecedores" value={analytics.suppliers.length} /></section><Panel title="Resumo por categoria"><CategoryChart chart={analytics.categoryChart} /></Panel><Panel title="IVA por taxa"><VatBars data={analytics.vatChart} /></Panel></div>;
}

function AISearch({ items }) {
  return <Panel title="Perguntar à IA"><textarea className="input min-h-28" placeholder="Ex: Quanto gastei em combustível este mês?" /><button className="btn btn-primary mt-4">Fazer pergunta</button>{items.length === 0 && <p className="mt-4 text-sm text-slate-500">Adiciona recibos primeiro para a IA conseguir responder com base nos teus dados.</p>}</Panel>;
}

function Exports({ items, analytics }) {
  const disabled = items.length === 0;
  return (
    <div className="space-y-5">
      <section className="grid gap-4 md:grid-cols-3">
        <Kpi icon={FileDown} title="PDF" value="Relatório" detail="Abre janela de impressão/guardar PDF" />
        <Kpi icon={FileSpreadsheet} title="Excel" value=".xls" detail="Compatível com Excel" />
        <Kpi icon={Download} title="CSV" value=".csv" detail="Ideal para contabilista" />
      </section>

      <Panel title="Exportações">
        {disabled ? (
          <EmptyState title="Sem dados para exportar" text="Adiciona recibos para poderes exportar relatórios." />
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            <button onClick={() => printPDFReport(items, analytics)} className="btn btn-primary flex items-center justify-center gap-2"><Printer size={17} /> Exportar PDF</button>
            <button onClick={() => downloadExcelCompatible(items)} className="btn border bg-white flex items-center justify-center gap-2"><FileSpreadsheet size={17} /> Exportar Excel</button>
            <button onClick={() => downloadCSV(items)} className="btn border bg-white flex items-center justify-center gap-2"><Download size={17} /> Exportar CSV</button>
          </div>
        )}
      </Panel>
    </div>
  );
}

function SettingsPage({ user, logout }) {
  return <Panel title="Configurações"><div className="grid gap-4 md:grid-cols-2"><div className="rounded-2xl bg-slate-50 p-5"><Lock className="mb-3 text-violet-700" /><b>Conta</b><p className="mt-2 text-sm text-slate-500">{user?.email}</p></div><div className="rounded-2xl bg-slate-50 p-5"><CreditCard className="mb-3 text-violet-700" /><b>Plano</b><p className="mt-2 text-sm text-slate-500">Plano gratuito · 10 recibos/mês</p></div></div><button onClick={logout} className="btn btn-dark mt-6">Terminar sessão</button></Panel>;
}

function ReceiptsTable({ rows, user }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="text-xs text-slate-500"><tr>{['Fornecedor', 'N.º Fatura', 'Categoria', 'Data', 'Pagamento', 'Valor', 'IVA', 'Ações'].map(h => <th className="py-3" key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(r => <tr key={r.id} className="border-t"><td className="py-4 font-bold">{r.supplier}</td><td>{r.invoiceNumber || '-'}</td><td>{r.category}</td><td>{r.date}</td><td>{r.paymentMethod || '-'}</td><td>{money(r.amount)}</td><td>{money(r.vat)}</td><td><div className="flex gap-2"><Eye size={16} /><Pencil size={16} /><Trash2 onClick={() => removeReceipt(user.uid, r.id)} size={16} className="cursor-pointer text-red-500" /></div></td></tr>)}</tbody></table></div>;
}

function SuppliersList({ suppliers }) { return <div className="space-y-3">{suppliers.map((s) => <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-4" key={s.name}><div><b>{s.name}</b><p className="text-xs text-slate-500">{s.count} recibos</p></div><b>{money(s.total)}</b></div>)}</div>; }
function VatBars({ data }) { return <div className="h-56"><ResponsiveContainer><BarChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip formatter={(v) => money(v)} /><Bar dataKey="value" fill="#6d28d9" radius={[12, 12, 0, 0]} /></BarChart></ResponsiveContainer></div>; }

function EmptyState({ title, text, action, onAction }) {
  return <div className="mt-5 grid place-items-center rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center soft"><div className="grid h-16 w-16 place-items-center rounded-3xl bg-violet-50 text-violet-700"><Inbox size={30} /></div><h2 className="mt-5 text-2xl font-black text-slate-950">{title}</h2><p className="mt-2 max-w-xl text-slate-500">{text}</p>{action && <button onClick={onAction} className="btn btn-primary mt-6">{action}</button>}</div>;
}

function MobileTips() {
  return <div className="rounded-3xl bg-white p-5 soft"><div className="flex items-start gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-50 text-violet-700"><Smartphone size={20} /></span><div><h3 className="font-black">Modo móvel</h3><p className="mt-1 text-sm text-slate-500">No telemóvel, “Abrir câmara e analisar” tira foto e começa a análise automaticamente.</p></div></div></div>;
}

function Logo() { return <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl purple"><ReceiptText size={22} /></div><b className="text-xl">ReciboAI</b></div>; }
function Kpi({ icon: Icon = Sparkles, title, value, detail }) { return <div className="rounded-2xl bg-white p-5 soft"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{title}</p><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-700"><Icon size={18} /></span></div><b className="mt-2 block text-2xl text-slate-950">{value}</b><p className="mt-2 text-xs font-bold text-slate-400">{detail || 'dados reais da conta'}</p></div>; }
function Panel({ title, children, className = '' }) { return <div className={`rounded-3xl bg-white p-5 soft ${className}`}><h2 className="mb-4 font-black text-slate-950">{title}</h2>{children}</div>; }
function Input({ label, value, onChange }) { return <input className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} />; }

function CategoryChart({ chart }) { return <div className="grid gap-3 md:grid-cols-[210px_1fr]"><div className="h-56"><ResponsiveContainer><PieChart><Pie data={chart} dataKey="total" innerRadius={58} outerRadius={92} paddingAngle={2}>{chart.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}</Pie></PieChart></ResponsiveContainer></div><div className="space-y-3 self-center">{chart.map((c, i) => <div key={c.name} className="flex items-center justify-between text-sm"><span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full" style={{ background: colors[i % colors.length] }} />{c.name}</span><b>{money(c.total)}</b></div>)}</div></div>; }
function LineBlock({ months }) { return <div className="h-56"><ResponsiveContainer><LineChart data={months}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="m" /><YAxis /><Tooltip formatter={(v) => money(v)} /><Line type="monotone" dataKey="total" stroke="#6d28d9" strokeWidth={3} dot={{ r: 4 }} /></LineChart></ResponsiveContainer></div>; }
function Row({ r, icon }) { const icons = [Sparkles, FileText, ReceiptText, WalletCards, ShieldCheck]; const Icon = icons[icon % icons.length]; return <div className="flex items-center justify-between rounded-2xl p-2 hover:bg-slate-50"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-50 text-violet-700"><Icon size={17} /></span><div><b className="text-sm">{r.supplier}</b><p className="text-xs text-slate-500">{r.category} · {r.paymentMethod || 'sem método'}</p></div></div><div className="text-right"><b className="text-sm">{money(r.amount)}</b><p className="text-xs text-slate-500">{r.date}</p></div></div>; }

function normaliseReceipt(result) { return { supplier: result?.supplier || result?.fornecedor || '', nif: result?.nif || '', invoiceNumber: result?.invoiceNumber || result?.numeroFatura || result?.invoice_number || '', date: result?.date || result?.data || new Date().toLocaleDateString('pt-PT'), amount: result?.amount || result?.valor || result?.valorTotal || '', vat: result?.vat || result?.iva || '', vat6: result?.vat6 || 0, vat13: result?.vat13 || 0, vat23: result?.vat23 || 0, category: result?.category || result?.categoria || 'Por classificar', paymentMethod: result?.paymentMethod || result?.metodoPagamento || '', notes: result?.notes || '', fileName: result?.fileName || '', fileType: result?.fileType || '', fileDataUrl: result?.fileDataUrl || '' }; }

function buildAnalytics(items) {
  const now = new Date();
  const monthKey = `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  const total = items.reduce((s, x) => s + Number(x.amount || 0), 0);
  const totalVat = items.reduce((s, x) => s + Number(x.vat || 0), 0);
  const vat6 = items.reduce((s, x) => s + Number(x.vat6 || 0), 0);
  const vat13 = items.reduce((s, x) => s + Number(x.vat13 || 0), 0);
  const vat23 = items.reduce((s, x) => s + Number(x.vat23 || 0), 0);
  const count = items.length;
  const average = total / (count || 1);
  const categoryChart = Object.values(items.reduce((acc, x) => { const k = x.category || 'Outros'; acc[k] = acc[k] || { name: k, total: 0 }; acc[k].total += Number(x.amount || 0); return acc; }, {})).sort((a, b) => b.total - a.total);
  const suppliers = Object.values(items.reduce((acc, x) => { const k = x.supplier || 'Sem fornecedor'; acc[k] = acc[k] || { name: k, total: 0, count: 0 }; acc[k].total += Number(x.amount || 0); acc[k].count += 1; return acc; }, {})).sort((a, b) => b.total - a.total);
  const monthlyBuckets = lastSixMonths();
  items.forEach((item) => { const key = dateToMonthKey(item.date); if (monthlyBuckets[key]) monthlyBuckets[key].total += Number(item.amount || 0); });
  const monthlyChart = Object.values(monthlyBuckets);
  const monthItems = items.filter((item) => dateToMonthKey(item.date) === monthKey);
  const monthTotal = monthItems.reduce((s, x) => s + Number(x.amount || 0), 0);
  return { count, total, totalVat, vat6, vat13, vat23, average, categoryChart, suppliers, topSupplier: suppliers[0], monthlyChart, monthTotal, monthCount: monthItems.length, vatChart: [{ name: 'IVA 6%', value: vat6 }, { name: 'IVA 13%', value: vat13 }, { name: 'IVA 23%', value: vat23 }] };
}

function lastSixMonths() { const result = {}; const now = new Date(); for (let i = 5; i >= 0; i -= 1) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); const key = `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; result[key] = { key, m: d.toLocaleDateString('pt-PT', { month: 'short' }), total: 0 }; } return result; }
function dateToMonthKey(value = '') { const parts = String(value).match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/); if (!parts) return ''; return `${String(parts[2]).padStart(2, '0')}/${parts[3]}`; }
function money(v) { return new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(Number(v || 0)); }
function Plans() { return <div className="rounded-3xl bg-white p-5 soft"><h3 className="font-black">Planos</h3><div className="mt-4 grid gap-3"><Plan name="Gratuito" price="€0" lines={['Até 10 recibos/mês', 'Exportação PDF']} /><Plan name="Pro" price="€9,99" hot lines={['Recibos ilimitados', 'IA avançada', 'Exportação Excel']} /><Plan name="Business" price="€29,99" lines={['Tudo do Pro', 'Integração com contabilista', 'Suporte prioritário']} /></div></div>; }
function Plan({ name, price, lines, hot }) { return <div className={`rounded-2xl border p-4 ${hot ? 'border-violet-500 bg-violet-50' : ''}`}><div className="flex items-center justify-between"><b>{name}</b>{hot && <span className="rounded-full bg-violet-600 px-2 py-1 text-[10px] font-bold text-white">Popular</span>}</div><p className="mt-2 text-2xl font-black">{price}<span className="text-xs font-medium">/mês</span></p><ul className="mt-3 space-y-1 text-xs text-slate-600">{lines.map(x => <li key={x}>✓ {x}</li>)}</ul><button onClick={() => alert('Stripe fica para a próxima fase.')} className={`mt-3 w-full rounded-xl py-2 text-sm font-bold ${hot ? 'btn-primary' : 'border bg-white'}`}>Escolher plano</button></div>; }
function titleFor(id) { return sections.find(s => s.id === id)?.label || 'Dashboard'; }
function subtitleFor(id) { const map = { dashboard: 'Resumo profissional da tua conta', receipts: 'Lista de recibos adicionados', expenses: 'Controlo das despesas', categories: 'Organização automática', suppliers: 'Fornecedores detetados', reports: 'Relatórios e métricas', ai: 'Pesquisa inteligente', exports: 'PDF, Excel e CSV', settings: 'Conta e preferências' }; return map[id] || ''; }
