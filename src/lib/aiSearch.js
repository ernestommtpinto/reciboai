export function answerReceiptQuestion(question = '', items = []) {
  const q = question.toLowerCase().trim();

  if (!q) return 'Escreve uma pergunta primeiro.';

  if (!items.length) {
    return 'Ainda não tens recibos guardados. Adiciona recibos primeiro para eu conseguir responder.';
  }

  const total = sum(items, 'amount');
  const iva = sum(items, 'vat');

  if (hasAny(q, ['total', 'gastei', 'despesas', 'quanto'])) {
    const category = findCategory(q, items);
    const supplier = findSupplier(q, items);

    if (category) {
      const rows = items.filter((r) => norm(r.category) === norm(category));
      return `Gastaste ${money(sum(rows, 'amount'))} em ${category}, num total de ${rows.length} recibo(s).`;
    }

    if (supplier) {
      const rows = items.filter((r) => norm(r.supplier) === norm(supplier));
      return `Gastaste ${money(sum(rows, 'amount'))} em ${supplier}, num total de ${rows.length} recibo(s).`;
    }

    return `O total das tuas despesas registadas é ${money(total)}, com ${items.length} recibo(s).`;
  }

  if (hasAny(q, ['iva', 'dedutível', 'dedutivel'])) {
    const vat6 = sum(items, 'vat6');
    const vat13 = sum(items, 'vat13');
    const vat23 = sum(items, 'vat23');

    return `O IVA total registado é ${money(iva)}. Por taxa: IVA 6% = ${money(vat6)}, IVA 13% = ${money(vat13)}, IVA 23% = ${money(vat23)}.`;
  }

  if (hasAny(q, ['maior', 'mais cara', 'mais caro', 'maiores'])) {
    const biggest = [...items].sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))[0];
    return `A maior despesa foi ${money(biggest.amount)} em ${biggest.supplier || 'fornecedor desconhecido'}, na categoria ${biggest.category || 'sem categoria'}.`;
  }

  if (hasAny(q, ['fornecedor', 'fornecedores', 'empresa', 'empresas'])) {
    const suppliers = groupBy(items, 'supplier')
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    return `Top fornecedores: ${suppliers.map((s, i) => `${i + 1}. ${s.name} — ${money(s.total)} (${s.count} recibo(s))`).join('; ')}.`;
  }

  if (hasAny(q, ['categoria', 'categorias'])) {
    const categories = groupBy(items, 'category')
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    return `Despesas por categoria: ${categories.map((c) => `${c.name}: ${money(c.total)}`).join('; ')}.`;
  }

  if (hasAny(q, ['multibanco', 'mb way', 'cartão', 'cartao', 'dinheiro', 'pagamento'])) {
    const methods = groupBy(items, 'paymentMethod')
      .filter((m) => m.name !== 'Sem dados')
      .sort((a, b) => b.total - a.total);

    if (!methods.length) return 'Ainda não tenho métodos de pagamento suficientes nos recibos guardados.';
    return `Métodos de pagamento encontrados: ${methods.map((m) => `${m.name}: ${money(m.total)}`).join('; ')}.`;
  }

  if (hasAny(q, ['recibos', 'quantos'])) {
    return `Tens ${items.length} recibo(s) guardado(s). O valor médio por recibo é ${money(total / items.length)}.`;
  }

  return `Ainda não sei responder a essa pergunta com detalhe. Posso responder sobre total gasto, IVA, maiores despesas, fornecedores, categorias, métodos de pagamento e número de recibos.`;
}

function sum(items, key) {
  return items.reduce((acc, item) => acc + Number(item[key] || 0), 0);
}

function money(value) {
  return new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(Number(value || 0));
}

function norm(value = '') {
  return String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function hasAny(text, words) {
  const value = norm(text);
  return words.some((w) => value.includes(norm(w)));
}

function findCategory(question, items) {
  const categories = [...new Set(items.map((r) => r.category).filter(Boolean))];
  return categories.find((category) => norm(question).includes(norm(category)));
}

function findSupplier(question, items) {
  const suppliers = [...new Set(items.map((r) => r.supplier).filter(Boolean))];
  return suppliers.find((supplier) => norm(question).includes(norm(supplier)));
}

function groupBy(items, key) {
  const map = {};

  items.forEach((item) => {
    const name = item[key] || 'Sem dados';
    map[name] = map[name] || { name, total: 0, count: 0 };
    map[name].total += Number(item.amount || 0);
    map[name].count += 1;
  });

  return Object.values(map);
}
